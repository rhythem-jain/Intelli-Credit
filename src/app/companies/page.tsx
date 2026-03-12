'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Plus, ArrowUpRight, Building2 } from 'lucide-react'
import Link from 'next/link'
import { DEMO_COMPANIES } from '@/lib/data/demo'
import { formatINRCompact, getStatusBadge } from '@/lib/utils/formatters'
import { useCompanyStore } from '@/lib/store'
import { useMemo } from 'react'

export default function CompaniesPage() {
    const storeCompanies = useCompanyStore((s) => s.companies)

    // Merge demo + user-added companies, deduplicate by id
    const allCompanies = useMemo(() => {
        const ids = new Set(storeCompanies.map(c => c.id))
        const demos = DEMO_COMPANIES.filter(c => !ids.has(c.id))
        return [...demos, ...storeCompanies]
    }, [storeCompanies])

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between animate-fade-in-down">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <Building2 className="w-7 h-7 text-blue-400 animate-float" />
                        <h1 className="text-3xl font-extrabold text-white tracking-tight">Companies</h1>
                    </div>
                    <p className="text-zinc-400 text-base ml-10 font-medium">Manage loan applications and credit assessments</p>
                </div>
                <Link href="/companies/new">
                    <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 transition-all duration-300 text-sm font-semibold px-5 py-2.5 rounded-xl">
                        <Plus className="w-4 h-4 mr-2" /> Add Company
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
                {allCompanies.map((company) => {
                    const statusBadge = getStatusBadge(company.status)
                    return (
                        <Link key={company.id} href={`/companies/${company.id}`}>
                            <Card className="glass-card hover-lift rounded-2xl transition-all duration-300 group cursor-pointer h-full glow-on-hover">
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform duration-300">
                                                <Building2 className="w-6 h-6 text-blue-400" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-white group-hover:text-blue-400 transition-colors text-base">{company.company_name}</p>
                                                <p className="text-[11px] text-zinc-500 font-mono mt-0.5">{company.cin_number}</p>
                                            </div>
                                        </div>
                                        <ArrowUpRight className="w-5 h-5 text-zinc-600 group-hover:text-blue-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300" />
                                    </div>

                                    <div className="mt-5 space-y-3">
                                        {[
                                            { label: 'Loan Type', value: company.loan_type },
                                            { label: 'Amount', value: formatINRCompact(company.requested_amount || 0), highlight: true },
                                            { label: 'Sector', value: company.sector.replace('_', ' ') },
                                            { label: 'Location', value: `${company.city}, ${company.state}` },
                                        ].map(row => (
                                            <div key={row.label} className="flex justify-between text-sm">
                                                <span className="text-zinc-500 font-medium">{row.label}</span>
                                                <span className={`${row.highlight ? 'font-bold text-white' : 'text-zinc-300'} capitalize`}>{row.value}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
                                        <Badge variant="outline" className={`text-[10px] font-semibold ${statusBadge.className}`}>
                                            {statusBadge.label}
                                        </Badge>
                                        <p className="text-[10px] text-zinc-600 font-medium">
                                            Updated {new Date(company.updated_at).toLocaleDateString('en-IN')}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}
