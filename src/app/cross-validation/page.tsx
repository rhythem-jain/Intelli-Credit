'use client'

import { useState, useCallback, useMemo } from 'react'
import { Shield, AlertTriangle, CheckCircle2, ArrowRight, Sparkles, Loader2, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react'
import { DEMO_COMPANIES } from '@/lib/data/demo'
import { formatINR } from '@/lib/utils/formatters'
import { getDemoCompanyAnalytics } from '@/lib/scoring/demoPipeline'
import { getDemoReconciliation } from '@/lib/india/gstReconciliation'
import { toast } from 'sonner'

export default function CrossValidationPage() {
    const company = DEMO_COMPANIES[0]
    const { crossValidations: defaultValidations } = getDemoCompanyAnalytics(company.id)
    const gstRecon = useMemo(() => getDemoReconciliation(), [])
    const {
      itcMatch,
      revenueMatch,
      circularTradingIndicators,
      monthlyAnalysis: gstMonthly,
      overallScore: integrityScore,
    } = gstRecon

    const [allValidations, setAllValidations] = useState(defaultValidations)
    const [validating, setValidating] = useState(false)

    const handleRunValidation = useCallback(async () => {
        setValidating(true)
        toast.info('Running cross-validation...', { description: 'Triangulating GST, Bank, and ITR data' })
        try {
            const res = await fetch('/api/cross-validate')
            const json = await res.json()
            if (json.success && json.data) {
                const mapped = json.data.map((v: Record<string, unknown>, i: number) => ({
                    id: `cv_live_${i}`,
                    type: (v.type as string) || 'gst_vs_bank',
                    sourceA: (v.sourceA as { label: string; value: number }) || { label: 'GST', value: 0 },
                    sourceB: (v.sourceB as { label: string; value: number }) || { label: 'Bank', value: 0 },
                    mismatchPct: (v.mismatchPct as number) || 0,
                    riskFlag: (v.riskFlag as boolean) || false,
                    riskLevel: (v.riskLevel as string) || 'low',
                    explanation: (v.explanation as string) || '',
                }))
                setAllValidations(mapped)
                toast.success(`Cross-validation complete: ${mapped.length} checks run`)
            } else {
                const fresh = getDemoCompanyAnalytics(company.id)
                setAllValidations(fresh.crossValidations)
                toast.success('Cross-validation complete', { description: `${fresh.crossValidations.length} checks performed` })
            }
        } catch {
            const fresh = getDemoCompanyAnalytics(company.id)
            setAllValidations(fresh.crossValidations)
            toast.success('Cross-validation complete (demo mode)', { description: `${fresh.crossValidations.length} checks performed` })
        }
        setValidating(false)
    }, [company.id])

    // integrityScore is destructured above

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <Shield className="w-7 h-7 text-[#0A84FF]" />
                        <h1 className="text-3xl font-extrabold text-white tracking-tight">Cross-Validation Engine</h1>
                    </div>
                    <p className="text-white/40 text-base ml-10 font-medium">GST ↔ Bank ↔ ITR triangulation and fraud detection</p>
                </div>
                <button
                    className="glass-btn glass-btn-primary"
                    onClick={handleRunValidation}
                    disabled={validating}
                >
                    {validating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {validating ? 'Validating...' : 'Run Validation'}
                </button>
            </div>

            {/* Data Integrity Score Ring */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="glass-card p-6 flex flex-col items-center justify-center">
                    <div className="relative w-32 h-32 mb-4">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                            <circle cx="50" cy="50" r="42" fill="none"
                                stroke={integrityScore >= 80 ? '#32D74B' : integrityScore >= 60 ? '#FF9F0A' : '#FF453A'}
                                strokeWidth="6" strokeLinecap="round"
                                strokeDasharray={`${integrityScore * 2.64} ${264 - integrityScore * 2.64}`}
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-3xl font-bold text-white">{integrityScore}</span>
                            <span className="text-xs text-white/40">/ 100</span>
                        </div>
                    </div>
                    <h3 className="text-sm font-semibold text-white">Data Integrity Score</h3>
                    <p className="text-xs text-white/40 text-center mt-1">
                        {integrityScore >= 80 ? 'Strong consistency across data sources' :
                         integrityScore >= 60 ? 'Moderate discrepancies detected' :
                         'Significant data integrity concerns'}
                    </p>
                </div>

                {/* ITC Reconciliation */}
                <div className="glass-card p-6">
                    <h3 className="text-sm font-semibold text-white/60 mb-4 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#0A84FF]" />
                        ITC Reconciliation
                    </h3>
                    <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">ITC Available (2A)</span>
                            <span className="text-white">{formatINR(itcMatch.gstr2aTotal)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">ITC Claimed (3B)</span>
                            <span className="text-white">{formatINR(itcMatch.gstr3bClaimed)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">Mismatch</span>
                            <span className={itcMatch.flag === 'green' ? 'text-[#32D74B]' : itcMatch.flag === 'amber' ? 'text-[#FF9F0A]' : 'text-[#FF453A]'}>
                                {itcMatch.variancePct.toFixed(1)}%
                            </span>
                        </div>
                        <span className={`glass-badge ${itcMatch.flag === 'green' ? 'glass-badge-green' : itcMatch.flag === 'amber' ? 'glass-badge-orange' : 'glass-badge-red'}`}>
                            {itcMatch.flag === 'green' ? 'Within Limits' : itcMatch.flag === 'amber' ? 'Review Required' : 'Excess Claim'}
                        </span>
                    </div>
                </div>

                {/* Revenue Cross-Check */}
                <div className="glass-card p-6">
                    <h3 className="text-sm font-semibold text-white/60 mb-4 flex items-center gap-2">
                        {revenueMatch.variancePct > 10
                            ? <TrendingDown className="w-4 h-4 text-[#FF453A]" />
                            : <TrendingUp className="w-4 h-4 text-[#32D74B]" />}
                        Revenue Cross-Check
                    </h3>
                    <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">GST Turnover (Annual)</span>
                            <span className="text-white">{formatINR(revenueMatch.gstr3bOutward)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">Bank Credits</span>
                            <span className="text-white">{formatINR(revenueMatch.bankCredits)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-white/40">Variance</span>
                            <span className={revenueMatch.flag === 'green' ? 'text-[#32D74B]' : revenueMatch.flag === 'amber' ? 'text-[#FF9F0A]' : 'text-[#FF453A]'}>
                                {revenueMatch.variancePct.toFixed(1)}%
                            </span>
                        </div>
                        <span className={`glass-badge ${revenueMatch.flag === 'green' ? 'glass-badge-green' : revenueMatch.flag === 'amber' ? 'glass-badge-orange' : 'glass-badge-red'}`}>
                            {revenueMatch.flag === 'green' ? 'Consistent' : revenueMatch.flag === 'amber' ? 'Minor Variance' : 'Significant Gap'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Circular Trading Analysis */}
            <div className="glass-card p-6">
                <h3 className="text-sm font-semibold text-white/60 mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FF9F0A]" />
                    Circular Trading Analysis
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <p className="text-xs text-white/40">Suspicious GSTINs</p>
                        <p className="text-lg font-bold text-white">{circularTradingIndicators.suspiciousGstins.length}</p>
                        <p className="text-xs text-white/30">Entities flagged</p>
                    </div>
                    <div>
                        <p className="text-xs text-white/40">Detection Status</p>
                        <p className="text-lg font-bold text-white">{circularTradingIndicators.detected ? 'Detected' : 'None'}</p>
                    </div>
                    <div>
                        <p className="text-xs text-white/40">Risk Assessment</p>
                        <span className={`glass-badge ${circularTradingIndicators.detected ? 'glass-badge-red' : 'glass-badge-green'}`}>
                            {circularTradingIndicators.detected ? 'Alert' : 'No Concerns'}
                        </span>
                    </div>
                </div>
                <p className="text-xs text-white/30 mt-3">{circularTradingIndicators.reasoning}</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total Checks', value: allValidations.length, color: 'text-[#0A84FF]' },
                    { label: 'Flags Raised', value: allValidations.filter(v => v.riskFlag).length, color: 'text-[#FF9F0A]' },
                    { label: 'Critical', value: allValidations.filter(v => v.riskLevel === 'critical').length, color: 'text-[#FF453A]' },
                    { label: 'Clean', value: allValidations.filter(v => !v.riskFlag).length, color: 'text-[#32D74B]' },
                ].map(stat => (
                    <div key={stat.label} className="glass-card p-5 text-center">
                        <p className={`text-3xl font-extrabold ${stat.color}`}>{stat.value}</p>
                        <p className="text-xs text-white/40 mt-2 font-semibold uppercase tracking-wider">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Detailed Findings */}
            <div className="space-y-4">
                <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wide">Detailed Findings</h3>
                {allValidations.map(cv => {
                    const delta = Math.abs(cv.sourceA.value - cv.sourceB.value)
                    return (
                    <div key={cv.id} className={`glass-card p-5 ${cv.riskFlag ? 'border-l-3 border-l-[#FF9F0A]' : 'border-l-3 border-l-[#32D74B]'}`}>
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-4 flex-1">
                                {cv.riskFlag ? (
                                    <div className="w-10 h-10 rounded-xl bg-[#FF9F0A]/10 flex items-center justify-center flex-shrink-0">
                                        <AlertTriangle className="w-5 h-5 text-[#FF9F0A]" />
                                    </div>
                                ) : (
                                    <div className="w-10 h-10 rounded-xl bg-[#32D74B]/10 flex items-center justify-center flex-shrink-0">
                                        <CheckCircle2 className="w-5 h-5 text-[#32D74B]" />
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="glass-badge glass-badge-blue text-[10px] capitalize">
                                            {cv.type.replace(/_/g, ' ')}
                                        </span>
                                        <span className={`glass-badge text-[10px] ${
                                            cv.riskLevel === 'critical' ? 'glass-badge-red' :
                                            cv.riskLevel === 'high' ? 'glass-badge-orange' :
                                            cv.riskLevel === 'medium' ? 'glass-badge-orange' : 'glass-badge-green'
                                        }`}>
                                            {cv.riskLevel}
                                        </span>
                                    </div>
                                    <p className="text-sm text-white/70 leading-relaxed font-medium">{cv.explanation}</p>
                                    <div className="flex items-center gap-4 mt-3 text-xs text-white/40 font-medium">
                                        <span>Source A: <span className="text-white/70">{formatINR(cv.sourceA.value)}</span></span>
                                        <ArrowRight className="w-3 h-3" />
                                        <span>Source B: <span className="text-white/70">{formatINR(cv.sourceB.value)}</span></span>
                                        <span>Δ: <span className="text-white/70">{formatINR(delta)}</span></span>
                                    </div>
                                </div>
                            </div>
                            <div className={`text-2xl font-extrabold ${cv.riskFlag ? 'text-[#FF9F0A]' : 'text-[#32D74B]'}`}>
                                {cv.mismatchPct}%
                            </div>
                        </div>
                    </div>
                )})}
            </div>

            {/* GST Monthly Anomalies */}
            {gstMonthly.length > 0 && (
                <div className="glass-card p-6">
                    <h3 className="text-sm font-semibold text-white/60 mb-4">Monthly GST Analysis</h3>
                    <table className="glass-table">
                        <thead>
                            <tr>
                                <th>Month</th>
                                <th>ITC (2A)</th>
                                <th>ITC (3B)</th>
                                <th>Variance</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {gstMonthly.map((m, i) => (
                                <tr key={i}>
                                    <td>{m.month}</td>
                                    <td>{formatINR(m.gstr2aItc)}</td>
                                    <td>{formatINR(m.gstr3bItc)}</td>
                                    <td>{formatINR(m.variance)}</td>
                                    <td>
                                        <span className={`glass-badge text-[10px] ${m.flag === 'green' ? 'glass-badge-green' : m.flag === 'amber' ? 'glass-badge-orange' : 'glass-badge-red'}`}>
                                            {m.flag === 'green' ? 'Normal' : m.flag === 'amber' ? 'Caution' : 'Alert'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
