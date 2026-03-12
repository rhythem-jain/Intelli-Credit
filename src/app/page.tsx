'use client'

import { Badge } from '@/components/ui/badge'
import {
  Building2, CheckCircle2, XCircle, Clock,
  AlertTriangle, IndianRupee, ArrowUpRight, Sparkles, Zap
} from 'lucide-react'
import Link from 'next/link'
import { DEMO_COMPANIES, DASHBOARD_STATS, SECTOR_RISK_MAP, DEMO_CROSS_VALIDATIONS } from '@/lib/data/demo'
import { formatINRCompact, getStatusBadge } from '@/lib/utils/formatters'
import { useCompanyStore } from '@/lib/store'
import { useMemo } from 'react'

export default function DashboardPage() {
  const storeCompanies = useCompanyStore((s) => s.companies)
  const stats = DASHBOARD_STATS

  // Merge demo + store companies for the recent list
  const allCompanies = useMemo(() => {
    const ids = new Set(storeCompanies.map(c => c.id))
    const demos = DEMO_COMPANIES.filter(c => !ids.has(c.id))
    return [...demos, ...storeCompanies].slice(0, 5)
  }, [storeCompanies])

  const statCards = [
    { label: 'Total Applications', value: stats.total_applications + storeCompanies.length, icon: Building2, color: 'text-[#0A84FF]' },
    { label: 'Under Review', value: stats.pending_review, icon: Clock, color: 'text-[#FF9F0A]' },
    { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: 'text-[#32D74B]' },
    { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-[#FF453A]' },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Sparkles className="w-7 h-7 text-[#0A84FF]" />
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Credit Intelligence Dashboard</h1>
        </div>
        <p className="text-white/40 text-base ml-10">AI-powered credit appraisal overview</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat) => (
          <div key={stat.label} className="glass-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">{stat.label}</p>
                <p className={`text-4xl font-extrabold mt-2 ${stat.color}`}>{stat.value}</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center">
                <stat.icon className={`w-7 h-7 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Sanctioned Amount Banner */}
      <div className="glass-card-elevated p-7 flex items-center justify-between">
        <div>
          <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">Total Sanctioned Amount</p>
          <p className="text-3xl font-extrabold text-white mt-2 flex items-center gap-2">
            <IndianRupee className="w-7 h-7 text-[#0A84FF]" />
            {formatINRCompact(stats.total_sanctioned_amount)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-white/40 font-semibold">Avg Score</p>
          <p className="text-4xl font-extrabold text-[#FF9F0A]">{stats.avg_score}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <div className="glass-card p-6">
          <h3 className="text-base font-bold text-white/80 flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-[#0A84FF]" />
            Recent Applications
          </h3>
          <div className="space-y-3">
            {allCompanies.map((company) => {
              const statusBadge = getStatusBadge(company.status)
              return (
                <Link
                  key={company.id}
                  href={`/companies/${company.id}`}
                  className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-[#0A84FF]/30 transition-all duration-300 group"
                >
                  <div>
                    <p className="text-sm font-bold text-white group-hover:text-[#0A84FF] transition-colors">{company.company_name}</p>
                    <p className="text-xs text-white/30 mt-1 font-medium">
                      {formatINRCompact(company.requested_amount || 0)} {company.loan_type} · {company.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={`text-[10px] font-semibold ${statusBadge.className}`}>
                      {statusBadge.label}
                    </Badge>
                    <ArrowUpRight className="w-4 h-4 text-white/20 group-hover:text-[#0A84FF] transition-all duration-300" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Risk Alerts */}
        <div className="glass-card p-6">
          <h3 className="text-base font-bold text-white/80 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-[#FF9F0A]" />
            Risk Alerts
          </h3>
          <div className="space-y-3">
            {DEMO_CROSS_VALIDATIONS.map((cv) => (
              <div key={cv.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="flex items-start gap-3">
                  <div className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${cv.risk_level === 'critical' ? 'bg-[#FF453A]' :
                      cv.risk_level === 'high' ? 'bg-[#FF9F0A]' :
                        cv.risk_level === 'medium' ? 'bg-[#FFD60A]' : 'bg-[#32D74B]'
                    }`} />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-white/70">
                      Bharat Mfg: {cv.validation_type === 'gst_vs_bank' ? 'GST-Bank Mismatch' : 'ITC Mismatch'}
                    </p>
                    <p className="text-[11px] text-white/30 mt-1 leading-relaxed">{cv.explanation}</p>
                  </div>
                  <span className={`glass-badge text-[10px] ${cv.risk_level === 'medium' ? 'glass-badge-orange' : 'glass-badge-red'}`}>
                    {cv.mismatch_pct}%
                  </span>
                </div>
              </div>
            ))}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <div className="flex items-start gap-3">
                <div className="mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 bg-[#FF453A]" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-white/70">Skyline NBFC: 3 NCLT cases found</p>
                  <p className="text-[11px] text-white/30 mt-1 leading-relaxed">Multiple insolvency proceedings detected against promoter entities</p>
                </div>
                <span className="glass-badge glass-badge-red text-[10px]">High</span>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <div className="flex items-start gap-3">
                <div className="mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 bg-[#FF9F0A]" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-white/70">Indo Steel: Negative news — promoter lawsuit</p>
                  <p className="text-[11px] text-white/30 mt-1 leading-relaxed">Promoter involved in personal dispute, minor credit risk impact</p>
                </div>
                <span className="glass-badge glass-badge-orange text-[10px]">Med</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sector Risk Heatmap */}
      <div className="glass-card p-6">
        <h3 className="text-base font-bold text-white/80 mb-4">Sector Risk Heatmap</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
          {Object.entries(SECTOR_RISK_MAP).map(([sector, info]) => (
            <div
              key={sector}
              className={`p-4 rounded-xl text-center bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] cursor-pointer transition-all duration-300`}
            >
              <p className="text-2xl">{info.color}</p>
              <p className="text-[11px] text-white/40 mt-2 capitalize font-medium">{sector.replace('_', ' ')}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
