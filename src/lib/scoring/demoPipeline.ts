import {
  DEMO_COMPANIES,
  DEMO_ITR_FILINGS,
  DEMO_GST_FILINGS,
  DEMO_BANK_STATEMENTS,
  DEMO_RESEARCH_FINDINGS,
  DEMO_PROMOTERS,
} from '@/lib/data/demo'
import { runAllValidations, CompanyFinancialData } from '@/lib/scoring/optimizedCrossValidator'
import { calculateCreditScore, ScoreInput, ScoreOutput } from '@/lib/scoring/optimizedFiveCEngine'

export interface DemoCompanyAnalytics {
  score: ScoreOutput
  crossValidations: ReturnType<typeof runAllValidations>
}

// Cache — scoring engine is deterministic for same demo data, no need to recompute
const cache = new Map<string, DemoCompanyAnalytics>()

export function getDemoCompanyAnalytics(companyId: string): DemoCompanyAnalytics {
  const cached = cache.get(companyId)
  if (cached) return cached

  const company = DEMO_COMPANIES.find((c) => c.id === companyId) ?? DEMO_COMPANIES[0]

  const gstFilings = DEMO_GST_FILINGS.filter((g) => g.company_id === company.id)
  const bankStatements = DEMO_BANK_STATEMENTS.filter((b) => b.company_id === company.id)
  const itrFilings = DEMO_ITR_FILINGS.filter((f) => f.company_id === company.id)
  const research = DEMO_RESEARCH_FINDINGS.filter((r) => r.company_id === company.id)
  const promoters = DEMO_PROMOTERS.filter((p) => p.company_id === company.id)

  const financialData: CompanyFinancialData = {
    gstFilings: gstFilings.map((g) => ({
      period: `${g.period_year}-${String(g.period_month).padStart(2, '0')}`,
      turnover: g.total_turnover,
      itcClaimed: g.itc_claimed_3b ?? g.itc_claimed ?? 0,
      itcAvailable2A: g.itc_available_2a ?? 0,
    })),
    bankStatements: bankStatements.map((b) => ({
      period: `${new Date(b.period_from ?? '2024-04-01').getFullYear()}-${new Date(b.period_to ?? '2025-03-31').getFullYear()}`,
      totalCredits: b.total_credits,
      totalDebits: b.total_debits,
      avgBalance: b.avg_monthly_balance ?? 0,
      chequeBounces: b.cheque_bounces ?? 0,
      transactions: [],
    })),
    itrFilings: itrFilings.map((f) => ({
      assessmentYear: f.assessment_year,
      totalRevenue: f.total_revenue,
      ebitda: f.ebitda,
      pat: f.profit_after_tax,
      interestExpense: f.interest_expense ?? (f.total_debt ?? 0) * 0.1,
    })),
  }

  const crossValidations = runAllValidations(financialData)

  const latestItr = itrFilings[itrFilings.length - 1] ?? itrFilings[0]
  const promoterCibil = promoters.reduce(
    (max, p) => (p.cibil_score && p.cibil_score > max ? p.cibil_score : max),
    0,
  )
  const totalLitigation = research.filter((r) => r.risk_category === 'high' || r.risk_category === 'critical').length
  const chequeBounces =
    bankStatements.reduce((sum, b) => sum + (b.cheque_bounces ?? 0), 0)

  const avgDscr = (() => {
    if (!itrFilings.length) return 1
    const total = itrFilings.reduce((sum, f) => {
      const interest = f.interest_expense ?? (f.total_debt ?? 0) * 0.1
      return sum + (interest > 0 ? f.ebitda / interest : 1)
    }, 0)
    return total / itrFilings.length
  })()

  const revenueCagr = (() => {
    if (itrFilings.length < 2) return 0
    const first = itrFilings[0].total_revenue
    const last = itrFilings[itrFilings.length - 1].total_revenue
    const years = itrFilings.length - 1
    if (first <= 0 || years <= 0) return 0
    return (Math.pow(last / first, 1 / years) - 1) * 100
  })()

  const avgNewsSentiment =
    research.length > 0
      ? research.reduce((sum, r) => sum + (r.sentiment_score ?? 0), 0) / research.length
      : 0

  const avgGstBankMismatch =
    crossValidations.length > 0
      ? crossValidations
          .filter((cv) => cv.type === 'gst_vs_bank')
          .reduce((sum, cv, _, arr) => sum + cv.mismatchPct / (arr.length || 1), 0)
      : 0

  const scoreInput: ScoreInput = {
    cibilScore: promoterCibil || null,
    promoterLitigationCount: totalLitigation,
    chequeBouncesInYear: chequeBounces,
    mcaComplianceScore: 70,
    newsSentimentScore: avgNewsSentiment,
    wilfulDefaulter: false,
    revenueCAGR3Y: revenueCagr,
    dscr: avgDscr,
    interestCoverageRatio: avgDscr * 1.5,
    currentRatio:
      latestItr && latestItr.current_assets && latestItr.current_liabilities
        ? latestItr.current_assets / latestItr.current_liabilities
        : 1.4,
    gstBankMismatchPct: avgGstBankMismatch,
    debtToEquity:
      latestItr && latestItr.total_debt && latestItr.net_worth
        ? latestItr.total_debt / latestItr.net_worth
        : 1,
    netWorthTrend: revenueCagr,
    promoterHolding: promoters.reduce((sum, p) => sum + (p.shareholding_pct ?? 0), 0),
    tangibleNetWorth: latestItr?.net_worth ?? 0,
    returnOnCapitalEmployed:
      latestItr && latestItr.ebitda && latestItr.net_worth && latestItr.total_debt
        ? (latestItr.ebitda / (latestItr.net_worth + latestItr.total_debt)) * 100
        : 10,
    collateralCoverageRatio: 1.3,
    assetQualityScore: 70,
    existingCharges: 1,
    collateralType: 'property',
    sectorOutlookScore: 0.2,
    regulatoryRiskScore: 40,
    capacityUtilization: 0.75,
    managementQualityScore: 70,
    gdpGrowthRate: 6.5,
    requestedAmount: company.requested_amount ?? 0,
    loanType: company.loan_type ?? '',
  }

  const score = calculateCreditScore(scoreInput)

  const result = { score, crossValidations }
  cache.set(companyId, result)
  return result
}

