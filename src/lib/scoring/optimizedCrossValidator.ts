// src/lib/scoring/optimizedCrossValidator.ts
// Pure TypeScript — no external dependencies, maximum performance

export interface ValidationResult {
    id: string
    type: ValidationRuleType
    sourceA: { label: string; value: number }
    sourceB: { label: string; value: number }
    mismatchPct: number
    riskFlag: boolean
    riskLevel: RiskLevel
    explanation: string
    evidence: string[]
    suggestedAction: string
}

type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
type ValidationRuleType = 'gst_vs_bank' | 'gst_vs_itr' | 'bank_vs_itr' | 'itc_mismatch' | 'circular_trading' | 'revenue_inflation' | 'cash_flow_anomaly'

interface ThresholdConfig { low: number; medium: number; high: number; critical: number }

const THRESHOLDS: Record<string, ThresholdConfig> = {
    gst_bank_mismatch: { low: 5, medium: 10, high: 15, critical: 25 },
    itc_mismatch: { low: 3, medium: 5, high: 10, critical: 20 },
    revenue_mismatch: { low: 5, medium: 10, high: 20, critical: 35 },
    cash_flow_deviation: { low: 10, medium: 20, high: 30, critical: 50 },
}

function classifyRisk(pct: number, config: ThresholdConfig): { level: RiskLevel; flag: boolean } {
    if (pct >= config.critical) return { level: 'critical', flag: true }
    if (pct >= config.high) return { level: 'high', flag: true }
    if (pct >= config.medium) return { level: 'medium', flag: true }
    if (pct >= config.low) return { level: 'low', flag: false }
    return { level: 'low', flag: false }
}

function pctDiff(a: number, b: number): number {
    const max = Math.max(Math.abs(a), Math.abs(b))
    if (max === 0) return 0
    return (Math.abs(a - b) / max) * 100
}

function formatINR(n: number): string {
    if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`
    if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`
    return `₹${n.toLocaleString('en-IN')}`
}

function round2(n: number): number {
    return Math.round(n * 100) / 100
}

export interface CompanyFinancialData {
    gstFilings: Array<{ period: string; turnover: number; itcClaimed: number; itcAvailable2A: number }>
    bankStatements: Array<{
        period: string; totalCredits: number; totalDebits: number; avgBalance: number; chequeBounces: number
        transactions?: Array<{ date: string; description: string; credit: number; debit: number }>
    }>
    itrFilings: Array<{ assessmentYear: string; totalRevenue: number; ebitda: number; pat: number; interestExpense: number }>
}

export function runAllValidations(data: CompanyFinancialData): ValidationResult[] {
    const results: ValidationResult[] = []
    let idCounter = 0
    const nextId = () => `cv_${++idCounter}`

    // Rule 1: GST Turnover vs Bank Credits
    for (const gst of data.gstFilings) {
        const matchingBank = data.bankStatements.find(b => b.period === gst.period)
        if (!matchingBank) continue
        const mismatch = pctDiff(gst.turnover, matchingBank.totalCredits)
        const { level, flag } = classifyRisk(mismatch, THRESHOLDS.gst_bank_mismatch)
        results.push({
            id: nextId(), type: 'gst_vs_bank',
            sourceA: { label: `GST Turnover (${gst.period})`, value: gst.turnover },
            sourceB: { label: `Bank Credits (${gst.period})`, value: matchingBank.totalCredits },
            mismatchPct: round2(mismatch), riskFlag: flag, riskLevel: level,
            explanation: flag
                ? `GST ${formatINR(gst.turnover)} vs Bank ${formatINR(matchingBank.totalCredits)} — ${mismatch.toFixed(1)}% variance.`
                : `GST and bank data consistent (${mismatch.toFixed(1)}% variance).`,
            evidence: [`GST: ${formatINR(gst.turnover)}`, `Bank: ${formatINR(matchingBank.totalCredits)}`],
            suggestedAction: flag ? 'Request reconciliation statement.' : 'No action required.',
        })
    }

    // Rule 2: ITC Mismatch (Circular Trading Detection)
    for (const gst of data.gstFilings) {
        if (gst.itcAvailable2A <= 0 || gst.itcClaimed <= 0) continue
        const excessClaim = gst.itcClaimed - gst.itcAvailable2A
        const mismatch = (excessClaim / gst.itcAvailable2A) * 100
        const { level, flag } = classifyRisk(Math.max(0, mismatch), THRESHOLDS.itc_mismatch)
        if (excessClaim > 0) {
            results.push({
                id: nextId(), type: 'itc_mismatch',
                sourceA: { label: `ITC GSTR-2A (${gst.period})`, value: gst.itcAvailable2A },
                sourceB: { label: `ITC Claimed 3B (${gst.period})`, value: gst.itcClaimed },
                mismatchPct: round2(mismatch), riskFlag: flag, riskLevel: level,
                explanation: `Excess ITC claim of ${formatINR(excessClaim)} (${mismatch.toFixed(1)}%). ${mismatch > 15 ? 'Potential circular trading.' : 'May be timing difference.'}`,
                evidence: [`2A: ${formatINR(gst.itcAvailable2A)}`, `3B: ${formatINR(gst.itcClaimed)}`, `Excess: ${formatINR(excessClaim)}`],
                suggestedAction: mismatch > 15 ? 'CRITICAL: Verify top suppliers.' : 'Request reconciliation.',
            })
        }
    }

    // Rule 3: Revenue Consistency (GST vs ITR)
    const annualGSTTurnover = data.gstFilings.reduce((sum, g) => sum + g.turnover, 0)
    for (const itr of data.itrFilings) {
        if (annualGSTTurnover <= 0) continue
        const mismatch = pctDiff(annualGSTTurnover, itr.totalRevenue)
        const { level, flag } = classifyRisk(mismatch, THRESHOLDS.revenue_mismatch)
        results.push({
            id: nextId(), type: 'gst_vs_itr',
            sourceA: { label: `Annual GST Turnover`, value: annualGSTTurnover },
            sourceB: { label: `ITR Revenue (${itr.assessmentYear})`, value: itr.totalRevenue },
            mismatchPct: round2(mismatch), riskFlag: flag, riskLevel: level,
            explanation: flag ? `GST ${formatINR(annualGSTTurnover)} vs ITR ${formatINR(itr.totalRevenue)} — ${mismatch.toFixed(1)}% discrepancy.` : `Revenue consistent across GST and ITR.`,
            evidence: [`GST: ${formatINR(annualGSTTurnover)}`, `ITR: ${formatINR(itr.totalRevenue)}`],
            suggestedAction: flag ? 'Request CA-certified reconciliation.' : 'No action required.',
        })
    }

    // Rule 4: Cash Flow Anomaly
    for (const bank of data.bankStatements) {
        if (bank.totalCredits <= 0) continue
        const netFlow = bank.totalCredits - bank.totalDebits
        const flowRatio = (netFlow / bank.totalCredits) * 100
        if (bank.totalDebits > bank.totalCredits * 1.1) {
            results.push({
                id: nextId(), type: 'cash_flow_anomaly',
                sourceA: { label: `Bank Credits (${bank.period})`, value: bank.totalCredits },
                sourceB: { label: `Bank Debits (${bank.period})`, value: bank.totalDebits },
                mismatchPct: round2(Math.abs(flowRatio)), riskFlag: true, riskLevel: Math.abs(flowRatio) > 30 ? 'critical' : 'high',
                explanation: `Outflows exceed inflows by ${formatINR(Math.abs(netFlow))}. Company drawing down reserves.`,
                evidence: [`Credits: ${formatINR(bank.totalCredits)}`, `Debits: ${formatINR(bank.totalDebits)}`, `Bounces: ${bank.chequeBounces}`],
                suggestedAction: 'Request explanation for negative cash flow.',
            })
        }
    }

    // Rule 5: Circular Trading Detection (large matching transactions)
    if (data.bankStatements.length > 0 && data.bankStatements[0].transactions) {
        const txns = data.bankStatements[0].transactions
        const debits = txns.filter(t => t.debit > 500000).map(t => ({ ...t, dateObj: new Date(t.date) })).sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
        const credits = txns.filter(t => t.credit > 500000).map(t => ({ ...t, dateObj: new Date(t.date) })).sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
        const matches: Array<{ outDate: string; outAmount: number; inDate: string; inAmount: number; daysBetween: number }> = []
        const usedCredits = new Set<number>()

        for (const debit of debits) {
            for (let i = 0; i < credits.length; i++) {
                if (usedCredits.has(i)) continue
                const credit = credits[i]
                const daysDiff = (credit.dateObj.getTime() - debit.dateObj.getTime()) / 86_400_000
                if (daysDiff >= 3 && daysDiff <= 7) {
                    const amtDiff = Math.abs(credit.credit - debit.debit) / debit.debit * 100
                    if (amtDiff <= 5) {
                        usedCredits.add(i)
                        matches.push({ outDate: debit.date, outAmount: debit.debit, inDate: credit.date, inAmount: credit.credit, daysBetween: Math.round(daysDiff) })
                        break
                    }
                }
            }
        }

        if (matches.length >= 2) {
            const totalOutflow = matches.reduce((s, m) => s + m.outAmount, 0)
            const totalInflow = matches.reduce((s, m) => s + m.inAmount, 0)
            results.push({
                id: nextId(), type: 'circular_trading',
                sourceA: { label: 'Suspicious outflows', value: totalOutflow },
                sourceB: { label: 'Matching inflows', value: totalInflow },
                mismatchPct: round2((totalInflow / totalOutflow) * 100), riskFlag: true, riskLevel: 'critical',
                explanation: `Detected ${matches.length} transaction pairs where outflows returned within 3-7 days. Potential round-tripping.`,
                evidence: matches.slice(0, 3).map(e => `${e.outDate}: ₹${e.outAmount} → ${e.inDate}: ₹${e.inAmount} (${e.daysBetween}d gap)`),
                suggestedAction: 'HIGH PRIORITY: Investigate counterparties for shell company network.',
            })
        }
    }

    return results
}
