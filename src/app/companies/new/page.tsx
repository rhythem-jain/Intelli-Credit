'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Building2, CheckCircle2, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { useCompanyStore } from '@/lib/store'

export default function NewCompanyPage() {
    const router = useRouter()
    const addCompany = useCompanyStore((s) => s.addCompany)
    const [step, setStep] = useState<1 | 2 | 3>(1)
    const [submitting, setSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        company_name: '',
        cin_number: '',
        pan: '',
        gstin: '',
        sector: '',
        city: '',
        state: '',
        turnover: '',
        loan_type: '',
        requested_amount: '',
        tenure_months: '',
        interest_rate: '',
        purpose_of_loan: '',
    })

    function updateField<K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) {
        setFormData((prev) => ({ ...prev, [key]: value }))
    }

    function handleNext() {
        // Validate current step
        if (step === 1) {
            if (!formData.company_name.trim()) {
                toast.error('Company name is required')
                return
            }
            if (!formData.sector) {
                toast.error('Please select a sector')
                return
            }
        }
        if (step === 2) {
            if (!formData.loan_type) {
                toast.error('Please select a facility type')
                return
            }
            if (!formData.requested_amount) {
                toast.error('Requested amount is required')
                return
            }
        }
        setStep((prev) => (prev === 3 ? 3 : ((prev + 1) as 1 | 2 | 3)))
    }

    function handleBack() {
        setStep((prev) => (prev === 1 ? 1 : ((prev - 1) as 1 | 2 | 3)))
    }

    async function handleSubmit() {
        setSubmitting(true)
        await new Promise(r => setTimeout(r, 800))

        const newCompany = {
            id: `new_${Date.now()}`,
            company_name: formData.company_name,
            cin_number: formData.cin_number,
            pan: formData.pan,
            gstin: formData.gstin,
            sector: formData.sector as import('@/lib/types/company').CompanySector || 'other',
            city: formData.city,
            state: formData.state,
            loan_type: formData.loan_type,
            requested_amount: Number(formData.requested_amount) || 0,
            purpose_of_loan: formData.purpose_of_loan,
            status: 'pending' as const,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        }
        addCompany(newCompany)

        toast.success('Credit application created successfully', {
            description: `${formData.company_name} — ${formData.loan_type}`,
        })

        setSubmitting(false)
        router.push('/companies')
    }

    return (
        <div className="space-y-6 max-w-2xl">
            <div className="flex items-center gap-2 text-sm text-zinc-500">
                <Link href="/companies" className="hover:text-white transition-colors flex items-center gap-1">
                    <ArrowLeft className="w-3 h-3" /> Companies
                </Link>
                <span className="text-zinc-600">/</span>
                <span className="text-zinc-300">New Application</span>
            </div>

            <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Building2 className="w-6 h-6 text-blue-400" />
                    New Credit Application
                </h1>
                <p className="text-zinc-400 text-sm mt-1">
                    3-step onboarding: Entity details &rarr; Loan details &rarr; Review & create case
                </p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-3 text-xs text-zinc-500">
                {['Entity Details', 'Loan Details', 'Review'].map((label, index) => {
                    const current = index + 1
                    const active = current === step
                    const completed = current < step
                    return (
                        <div key={label} className="flex items-center gap-2">
                            <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                                    active
                                        ? 'bg-blue-600 text-white'
                                        : completed
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-zinc-800 text-zinc-400'
                                }`}
                            >
                                {completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : current}
                            </div>
                            <span className={active ? 'text-zinc-200 font-medium' : 'text-zinc-500'}>{label}</span>
                            {current < 3 && <span className="text-zinc-700">/</span>}
                        </div>
                    )
                })}
            </div>

            {step === 1 && (
                <Card className="bg-zinc-900/50 border-white/5">
                    <CardHeader>
                        <CardTitle className="text-sm text-zinc-300">Entity Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Company Name *</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="Bharat Manufacturing Pvt Ltd"
                                    value={formData.company_name}
                                    onChange={(e) => updateField('company_name', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">CIN</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="U24100MH2015PTC123456"
                                    value={formData.cin_number}
                                    onChange={(e) => updateField('cin_number', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">PAN</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="AABCB1234F"
                                    value={formData.pan}
                                    onChange={(e) => updateField('pan', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Sector *</label>
                                <Select
                                    value={formData.sector}
                                    onValueChange={(value) => updateField('sector', value ?? '')}
                                >
                                    <SelectTrigger className="bg-zinc-800 border-white/10 text-sm">
                                        <SelectValue placeholder="Select sector" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {[
                                            'Manufacturing',
                                            'Services',
                                            'Trading',
                                            'NBFC',
                                            'Real Estate',
                                            'IT/ITES',
                                            'Pharma',
                                            'Metals',
                                            'Textiles',
                                            'Auto',
                                            'Other',
                                        ].map((s) => (
                                            <SelectItem key={s} value={s.toLowerCase().replace(/\//g, '_')}>
                                                {s}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">GSTIN</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="27AABCB1234F1Z5"
                                    value={formData.gstin}
                                    onChange={(e) => updateField('gstin', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Latest Turnover (INR)</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="e.g. 250000000"
                                    type="number"
                                    value={formData.turnover}
                                    onChange={(e) => updateField('turnover', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">City</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="Pune"
                                    value={formData.city}
                                    onChange={(e) => updateField('city', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">State</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="Maharashtra"
                                    value={formData.state}
                                    onChange={(e) => updateField('state', e.target.value)}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {step === 2 && (
                <Card className="bg-zinc-900/50 border-white/5">
                    <CardHeader>
                        <CardTitle className="text-sm text-zinc-300">Loan Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Facility Type *</label>
                                <Select
                                    value={formData.loan_type}
                                    onValueChange={(value) => updateField('loan_type', value ?? '')}
                                >
                                    <SelectTrigger className="bg-zinc-800 border-white/10 text-sm">
                                        <SelectValue placeholder="Working Capital, Term Loan, CC/OD..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {[
                                            'Working Capital',
                                            'Term Loan',
                                            'CC/OD',
                                            'Letter of Credit',
                                            'Bank Guarantee',
                                        ].map((t) => (
                                            <SelectItem key={t} value={t}>
                                                {t}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Requested Amount (INR) *</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="50000000"
                                    type="number"
                                    value={formData.requested_amount}
                                    onChange={(e) => updateField('requested_amount', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Tenure (months)</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="e.g. 60"
                                    type="number"
                                    value={formData.tenure_months}
                                    onChange={(e) => updateField('tenure_months', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 mb-1 block">Proposed Interest (%)</label>
                                <Input
                                    className="bg-zinc-800 border-white/10 text-sm"
                                    placeholder="e.g. 11.5"
                                    type="number"
                                    step="0.01"
                                    value={formData.interest_rate}
                                    onChange={(e) => updateField('interest_rate', e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-zinc-500 mb-1 block">Purpose of Loan</label>
                            <Textarea
                                className="bg-zinc-800 border-white/10 text-sm"
                                placeholder="Working capital for inventory, capex for new plant, refinancing existing facilities..."
                                value={formData.purpose_of_loan}
                                onChange={(e) => updateField('purpose_of_loan', e.target.value)}
                            />
                        </div>
                    </CardContent>
                </Card>
            )}

            {step === 3 && (
                <Card className="bg-zinc-900/50 border-white/5">
                    <CardHeader>
                        <CardTitle className="text-sm text-zinc-300">Review & Create Case</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm text-zinc-300">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-zinc-500 mb-1">Company</p>
                                <p className="font-medium">{formData.company_name || '-'}</p>
                                <p className="text-xs text-zinc-500 mt-1">
                                    CIN: <span className="text-zinc-300">{formData.cin_number || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    PAN: <span className="text-zinc-300">{formData.pan || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    GSTIN: <span className="text-zinc-300">{formData.gstin || '-'}</span>
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-zinc-500 mb-1">Profile</p>
                                <p className="text-xs text-zinc-500">
                                    Sector: <span className="text-zinc-300 capitalize">{formData.sector || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    Location:{' '}
                                    <span className="text-zinc-300">
                                        {formData.city || '-'}, {formData.state || '-'}
                                    </span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    Turnover: <span className="text-zinc-300">{formData.turnover || '-'}</span>
                                </p>
                            </div>
                        </div>

                        <div className="border-t border-white/5 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-zinc-500 mb-1">Facility</p>
                                <p className="text-xs text-zinc-500">
                                    Type: <span className="text-zinc-300">{formData.loan_type || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    Amount (INR): <span className="text-zinc-300">{formData.requested_amount || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    Tenure (months):{' '}
                                    <span className="text-zinc-300">{formData.tenure_months || '-'}</span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                    Proposed Rate: <span className="text-zinc-300">{formData.interest_rate || '-'}</span>
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-zinc-500 mb-1">Use of Funds</p>
                                <p className="text-xs text-zinc-300 whitespace-pre-line">
                                    {formData.purpose_of_loan || 'No description provided yet.'}
                                </p>
                            </div>
                        </div>

                        <p className="text-[11px] text-zinc-500 mt-2">
                            This information will flow into the automated ingestion, research and scoring pipeline for the
                            selected entity.
                        </p>
                    </CardContent>
                </Card>
            )}

            <div className="flex gap-3 justify-between">
                <Link href="/companies">
                    <Button variant="outline" className="border-white/10 text-xs">
                        Cancel
                    </Button>
                </Link>
                <div className="flex gap-2">
                    {step > 1 && (
                        <Button variant="outline" className="border-white/10 text-xs" onClick={handleBack}>
                            Back
                        </Button>
                    )}
                    {step < 3 && (
                        <Button className="bg-blue-600 hover:bg-blue-700 text-xs" onClick={handleNext}>
                            Next
                        </Button>
                    )}
                    {step === 3 && (
                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-xs"
                            onClick={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <CheckCircle2 className="w-3 h-3 mr-1" />}
                            {submitting ? 'Creating...' : 'Create Case'}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
