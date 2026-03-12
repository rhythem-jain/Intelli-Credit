'use client'

import { use, useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
    FileText, BarChart3, Search, StickyNote, Star, FileCheck,
    ArrowLeft, Upload, AlertTriangle,
    CheckCircle2, XCircle, Clock, Building2,
    ChevronRight, Sparkles, MessageSquare, Loader2, Send, Download
} from 'lucide-react'
import Link from 'next/link'
import {
    DEMO_COMPANIES, DEMO_ITR_FILINGS, DEMO_PROMOTERS,
    DEMO_RESEARCH_FINDINGS, DEMO_QUALITATIVE_NOTES,
} from '@/lib/data/demo'
import { useCompanyStore } from '@/lib/store'
import { formatINR, formatINRCompact, getStatusBadge, getDecisionColor } from '@/lib/utils/formatters'
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    LineChart, Line, Legend, Cell
} from 'recharts'
import { getDemoCompanyAnalytics } from '@/lib/scoring/demoPipeline'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

// Simple markdown to HTML renderer for CAM reports
function renderMarkdown(md: string): string {
    return md
        .replace(/^### (.+)$/gm, '<h3 class="text-sm font-bold text-zinc-200 mt-4 mb-2">$1</h3>')
        .replace(/^## (.+)$/gm, '<h2 class="text-base font-bold text-zinc-100 mt-5 mb-2 border-b border-zinc-700 pb-1">$1</h2>')
        .replace(/^# (.+)$/gm, '<h1 class="text-lg font-extrabold text-white mt-4 mb-3">$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong class="text-zinc-200 font-semibold">$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^\|(.+)$/gm, (match) => {
            const cells = match.split('|').filter(c => c.trim())
            if (cells.every(c => /^[\s-:]+$/.test(c))) return ''
            const tag = match.includes('---') ? 'th' : 'td'
            const row = cells.map(c => `<${tag} class="border border-zinc-700 px-2 py-1 text-xs">${c.trim()}</${tag}>`).join('')
            return `<tr>${row}</tr>`
        })
        .replace(/(<tr>.*<\/tr>\n?)+/g, (match) => `<table class="w-full border-collapse my-3 text-xs">${match}</table>`)
        .replace(/^- (.+)$/gm, '<li class="ml-4 text-xs text-zinc-300 mb-1">$1</li>')
        .replace(/(<li.*<\/li>\n?)+/g, (match) => `<ul class="list-disc my-2">${match}</ul>`)
        .replace(/^(?!<[hultrd])(.*\S.*)$/gm, '<p class="text-xs text-zinc-400 mb-2">$1</p>')
        .replace(/---/g, '<hr class="border-zinc-700 my-4" />')
}

interface ChatMessage {
    role: 'user' | 'assistant'
    content: string
}

interface UploadedDoc {
    docId: string
    fileName: string
    docType: string
    confidence: number
    parsed: Record<string, unknown>
}

// Framer Motion variants
const easeOut = [0.16, 1, 0.3, 1] as [number, number, number, number]
const fadeInUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: easeOut } }
const fadeInUpDelay = (delay: number) => ({ ...fadeInUp, transition: { ...fadeInUp.transition, delay } })
const scaleIn = { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.35, ease: easeOut } }
const stagger = { animate: { transition: { staggerChildren: 0.06 } } }
const staggerChild = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

export default function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const searchParams = useSearchParams()
    const tabFromUrl = searchParams.get('tab')

    // Merge Zustand store companies with demo companies
    const storeCompanies = useCompanyStore((s) => s.companies)
    const company = useMemo(() => {
        const all = [...DEMO_COMPANIES, ...storeCompanies.filter(sc => !DEMO_COMPANIES.some(dc => dc.id === sc.id))]
        return all.find(c => c.id === id) || DEMO_COMPANIES[0]
    }, [id, storeCompanies])

    const itrData = DEMO_ITR_FILINGS.filter(f => f.company_id === company.id)
    const research = DEMO_RESEARCH_FINDINGS.filter(r => r.company_id === company.id)
    const notes = DEMO_QUALITATIVE_NOTES.filter(n => n.company_id === company.id)
    const { score, crossValidations } = getDemoCompanyAnalytics(company.id)

    // Prevent hydration mismatch from Recharts
    const [mounted, setMounted] = useState(false)
    useEffect(() => { setMounted(true) }, [])

    // Document upload state
    const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([])
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // CAM report state
    const [camMarkdown, setCamMarkdown] = useState<string | null>(null)
    const [generatingCam, setGeneratingCam] = useState(false)

    // Chat state
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
    const [chatInput, setChatInput] = useState('')
    const [chatLoading, setChatLoading] = useState(false)
    const chatEndRef = useRef<HTMLDivElement>(null)

    // Research state
    const [researchResults, setResearchResults] = useState<typeof research>(research)
    const [researchLoading, setResearchLoading] = useState(false)

    // Notes state
    const [noteType, setNoteType] = useState<'site_visit' | 'management_interview' | 'stock_audit' | 'market_feedback'>('site_visit')
    const [noteContent, setNoteContent] = useState('')
    const [noteSubmitting, setNoteSubmitting] = useState(false)
    const [addedNotes, setAddedNotes] = useState<typeof notes>([])

    // Active tab state (controlled by URL param or default)
    const [activeTab, setActiveTab] = useState(tabFromUrl || 'scoring')

    // Sync tab when URL changes
    useEffect(() => {
        if (tabFromUrl) setActiveTab(tabFromUrl)
    }, [tabFromUrl])

    const statusBadge = getStatusBadge(company.status)

    // Radar chart data (memoized)
    const radarData = useMemo(() => [
        { subject: 'Character', score: score.character.score, fullMark: 100 },
        { subject: 'Capacity', score: score.capacity.score, fullMark: 100 },
        { subject: 'Capital', score: score.capital.score, fullMark: 100 },
        { subject: 'Collateral', score: score.collateral.score, fullMark: 100 },
        { subject: 'Conditions', score: score.conditions.score, fullMark: 100 },
    ], [score])

    // Revenue trend data (memoized)
    const trendData = useMemo(() => itrData.map(f => ({
        year: f.assessment_year,
        revenue: f.total_revenue / 10000000,
        ebitda: f.ebitda / 10000000,
        pat: f.profit_after_tax / 10000000,
    })), [itrData])

    // SHAP waterfall data (memoized) — top 15 by abs contribution
    const shapData = useMemo(() => score.shapValues
        .map(sv => ({ feature: sv.feature, value: sv.value, fill: sv.value >= 0 ? '#10b981' : '#ef4444' }))
        .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
        .slice(0, 15)
    , [score.shapValues])

    // Document upload handler
    const handleFileUpload = useCallback(async (files: FileList | null) => {
        if (!files || files.length === 0) return
        setUploading(true)
        const newDocs: UploadedDoc[] = []

        for (const file of Array.from(files)) {
            try {
                const formData = new FormData()
                formData.append('file', file)
                formData.append('companyId', company.id)

                // Auto-classify by filename
                const name = file.name.toLowerCase()
                let docType = 'annual_report'
                if (name.includes('alm') || name.includes('asset') || name.includes('liability')) docType = 'alm'
                else if (name.includes('share') || name.includes('holding')) docType = 'shareholding'
                else if (name.includes('borrow') || name.includes('debt')) docType = 'borrowing_profile'
                else if (name.includes('portfolio') || name.includes('performance')) docType = 'portfolio_performance'
                else if (name.includes('bank') || name.includes('statement')) docType = 'bank_statement'
                else if (name.includes('gst') || name.includes('gstr')) docType = 'gst_return'
                else if (name.includes('itr') || name.includes('tax')) docType = 'itr'
                formData.append('docType', docType)

                const res = await fetch('/api/documents', { method: 'POST', body: formData })
                const json = await res.json()

                if (json.success) {
                    newDocs.push(json.data)
                    toast.success(`Parsed: ${file.name}`, {
                        description: `Type: ${docType.replace(/_/g, ' ')} | Confidence: ${json.data.confidence}%`,
                    })
                } else {
                    toast.error(`Failed to parse ${file.name}`)
                }
            } catch {
                toast.error(`Error processing ${file.name}`)
            }
        }

        setUploadedDocs(prev => [...prev, ...newDocs])
        setUploading(false)
    }, [company.id])

    // CAM report generation
    const handleGenerateCam = useCallback(async () => {
        setGeneratingCam(true)
        toast.info('Generating CAM Report...', { description: 'Using AI to create comprehensive credit memorandum' })
        try {
            const res = await fetch('/api/cam', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ companyId: company.id }),
            })
            const json = await res.json()
            if (json.success) {
                setCamMarkdown(json.data.markdown)
                toast.success('CAM Report generated successfully')
            } else {
                toast.error('Failed to generate CAM report')
            }
        } catch {
            toast.error('Error generating CAM report')
        }
        setGeneratingCam(false)
    }, [company.id])

    // Chat handler
    const handleSendChat = useCallback(async () => {
        if (!chatInput.trim() || chatLoading) return
        const question = chatInput.trim()
        setChatInput('')
        setChatMessages(prev => [...prev, { role: 'user', content: question }])
        setChatLoading(true)

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, companyId: company.id }),
            })
            const json = await res.json()
            if (json.success) {
                setChatMessages(prev => [...prev, { role: 'assistant', content: json.data.answer }])
            } else {
                setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process your question.' }])
            }
        } catch {
            setChatMessages(prev => [...prev, { role: 'assistant', content: 'Network error. Please try again.' }])
        }
        setChatLoading(false)
    }, [chatInput, chatLoading, company.id])

    // Research handler
    const handleRunResearch = useCallback(async () => {
        setResearchLoading(true)
        toast.info('Running research...', { description: 'Scraping news, legal, and regulatory sources' })
        try {
            const res = await fetch('/api/research', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ companyName: company.company_name, sector: company.sector, cin: company.cin_number }),
            })
            const json = await res.json()
            if (json.success && json.data.findings) {
                const mapped = json.data.findings.map((f: Record<string, unknown>, i: number) => ({
                    id: `res_${i}`,
                    company_id: company.id,
                    source_type: f.source as string || 'news',
                    headline: f.headline as string || '',
                    summary: f.summary as string || '',
                    url: f.url as string || '',
                    published_date: '',
                    sentiment_score: (f.sentiment as number) || 0,
                    risk_category: (f.riskLevel as string) || 'low',
                    relevance_score: (f.relevance as number) || 0.5,
                    tags: (f.tags as string[]) || [],
                }))
                setResearchResults(mapped)
                toast.success(`Found ${mapped.length} research findings`)
            }
        } catch {
            toast.error('Error running research')
        }
        setResearchLoading(false)
    }, [company])

    // Note submission handler
    const handleSubmitNote = useCallback(async () => {
        if (!noteContent.trim()) {
            toast.error('Please enter your observation')
            return
        }
        setNoteSubmitting(true)
        toast.info('Analyzing observation with AI...')

        // Simulate AI analysis
        await new Promise(r => setTimeout(r, 1500))

        const newNote = {
            id: `note_${Date.now()}`,
            company_id: company.id,
            note_type: noteType,
            content: noteContent.trim(),
            ai_interpretation: {
                capacity_utilization: Math.random() * 0.3 + 0.6,
                inventory_risk: 'low' as const,
                mgmt_quality: 'good' as const,
                risk_adjustments: [{ factor: noteType, adjustment: Math.random() * 0.1 }],
            },
            risk_adjustment_score: Math.random() * 0.2,
            visit_date: new Date().toISOString().slice(0, 10),
            location: company.city || 'On-site',
            created_at: new Date().toISOString(),
        }

        setAddedNotes(prev => [newNote, ...prev])
        setNoteContent('')
        setNoteSubmitting(false)
        toast.success('Observation analyzed and saved', { description: `Risk adjustment: +${newNote.risk_adjustment_score.toFixed(2)}` })
    }, [noteContent, noteType, company.id, company.city])

    // Scroll chat to bottom
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [chatMessages])

    // Download CAM as a formatted PDF
    const handleDownloadCam = useCallback(async () => {
        const { default: jsPDF } = await import('jspdf')
        const { default: autoTable } = await import('jspdf-autotable')

        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        const PW = doc.internal.pageSize.width   // 210mm
        const PH = doc.internal.pageSize.height  // 297mm
        const ML = 15, MR = 15
        const CW = PW - ML - MR   // 180mm
        let y = 0

        const promoters = DEMO_PROMOTERS.filter(p => p.company_id === company.id)
        const latest = itrData[itrData.length - 1]

        // Strip characters unsupported by jsPDF's built-in Helvetica (Latin-1 only)
        // ₹ (U+20B9) → Rs.   ⚠ (U+26A0) → (!)   — (em dash U+2014) → -
        const safe = (s: string) => String(s)
            .replace(/₹/g, 'Rs.')
            .replace(/⚠/g, '(!)')
            .replace(/\u2014/g, '-')
            .replace(/[^\x00-\xFF]/g, '?')   // replace any remaining non-Latin1 chars

        // ─── helpers ───────────────────────────────────────────────
        const checkPage = (needed = 12) => {
            if (y + needed > PH - 18) { doc.addPage(); y = 20 }
        }
        const h1 = (text: string) => {
            checkPage(14)
            doc.setFont('helvetica', 'bold'); doc.setFontSize(13)
            doc.setTextColor(15, 40, 80)
            doc.text(safe(text), ML, y); y += 7
        }
        const h2 = (text: string) => {
            checkPage(12)
            doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
            doc.setTextColor(30, 60, 120)
            doc.text(safe(text), ML, y)
            doc.setDrawColor(30, 60, 120); doc.setLineWidth(0.4)
            doc.line(ML, y + 1.5, ML + CW, y + 1.5)
            y += 7
        }
        const row = (label: string, value: string, indent = 0) => {
            checkPage(6)
            doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(40, 40, 40)
            doc.text(safe(label) + ':', ML + indent, y)
            doc.setFont('helvetica', 'normal'); doc.setTextColor(60, 60, 60)
            const labelW = doc.getTextWidth(safe(label) + ':') + 2
            doc.text(safe(value), ML + indent + labelW, y)
            y += 5.5
        }
        const bullet = (text: string, indent = 4) => {
            checkPage(6)
            doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(50, 50, 50)
            const lines = doc.splitTextToSize(`- ${safe(text)}`, CW - indent)
            doc.text(lines, ML + indent, y)
            y += lines.length * 5
        }
        const gap = (n = 3) => { y += n }

        // ─── COVER HEADER ──────────────────────────────────────────
        doc.setFillColor(15, 40, 80)
        doc.rect(0, 0, PW, 28, 'F')
        doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(255, 255, 255)
        doc.text('CREDIT APPRAISAL MEMORANDUM', PW / 2, 13, { align: 'center' })
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(200, 210, 230)
        doc.text('CONFIDENTIAL - For Internal Use Only', PW / 2, 20, { align: 'center' })
        doc.text(safe(`Generated by Intelli-Credit AI Engine  |  ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`), PW / 2, 25, { align: 'center' })
        y = 36

        // Decision badge strip
        const decisionColor: Record<string, [number, number, number]> = { approve: [22, 163, 74], refer: [234, 179, 8], reject: [220, 38, 38] }
        const dc = decisionColor[score.decision] || [100, 100, 100]
        doc.setFillColor(...dc); doc.setTextColor(255, 255, 255)
        doc.roundedRect(ML, y, CW, 10, 2, 2, 'F')
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
        doc.text(safe(`AI RECOMMENDATION: ${score.decision.toUpperCase()}   |   Credit Score: ${score.finalScore}/100   |   Suggested: ${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}% p.a.`), PW / 2, y + 6.5, { align: 'center' })
        y += 16

        // ─── 1. EXECUTIVE SUMMARY ──────────────────────────────────
        h1('1. EXECUTIVE SUMMARY')
        row('Borrower', company.company_name)
        row('CIN', company.cin_number || '—')
        row('PAN', (company as { pan?: string }).pan || '—')
        row('GSTIN', company.gstin || '—')
        row('Facility', `${company.loan_type || '—'} — ${formatINR(company.requested_amount || 0)}`)
        row('Purpose', company.purpose_of_loan || '—')
        row('AI Recommendation', score.decision.toUpperCase())
        row('Credit Score', `${score.finalScore} / 100`)
        row('Suggested Limit', `${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}% p.a. (Risk Premium: +${score.riskPremium}%)`)
        gap()

        // ─── 2. COMPANY PROFILE ────────────────────────────────────
        h1('2. COMPANY PROFILE')
        h2('Company Details')
        row('Sector', `${company.sector.charAt(0).toUpperCase() + company.sector.slice(1)}${company.sub_sector ? ' — ' + company.sub_sector : ''}`)
        row('Location', `${company.city || '—'}, ${company.state || '—'} ${company.pin_code ? '— ' + company.pin_code : ''}`)
        row('Incorporated', company.incorporation_date ? new Date(company.incorporation_date).toLocaleDateString('en-IN') : '—')
        if (company.existing_banking_arrangements) row('Existing Banks', company.existing_banking_arrangements)
        gap(2)

        if (promoters.length > 0) {
            h2('Promoter Profile')
            for (const p of promoters) {
                const flags = [p.litigation_flag && 'Litigation', p.wilful_defaulter && 'Wilful Defaulter', p.regulatory_action && 'Regulatory Action'].filter(Boolean).join(', ')
                bullet(`${p.name} — ${p.designation || 'Director'}, ${p.shareholding_pct || 0}% holding, CIBIL: ${p.cibil_score || '—'}${flags ? ' ⚠ ' + flags : ''}`)
            }
            gap()
        }

        // ─── 3. FINANCIAL ANALYSIS ─────────────────────────────────
        checkPage(50)
        h1('3. FINANCIAL ANALYSIS')
        if (itrData.length > 0) {
            const fyHeaders = itrData.map(f => f.assessment_year)
            autoTable(doc, {
                startY: y,
                head: [['Metric (Rs. Cr)', ...fyHeaders]],
                body: [
                    ['Revenue', ...itrData.map(f => (f.total_revenue / 1e7).toFixed(2))],
                    ['EBITDA', ...itrData.map(f => (f.ebitda / 1e7).toFixed(2))],
                    ['PAT', ...itrData.map(f => (f.profit_after_tax / 1e7).toFixed(2))],
                    ['Net Worth', ...itrData.map(f => (f.net_worth / 1e7).toFixed(2))],
                    ['Total Debt', ...itrData.map(f => (f.total_debt / 1e7).toFixed(2))],
                ],
                headStyles: { fillColor: [15, 40, 80], textColor: 255, fontStyle: 'bold', fontSize: 9 },
                bodyStyles: { fontSize: 9, textColor: [40, 40, 40] },
                alternateRowStyles: { fillColor: [240, 245, 255] },
                columnStyles: { 0: { fontStyle: 'bold', cellWidth: 45 } },
                margin: { left: ML, right: MR },
                theme: 'grid',
            })
            y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
        }

        if (latest) {
            h2('Key Ratios (Latest Year)')
            const dscr = latest.ebitda / Math.max(latest.total_debt * 0.12, 1)
            const de = latest.total_debt / Math.max(latest.net_worth, 1)
            const ebitdaMargin = (latest.ebitda / latest.total_revenue) * 100
            const patMargin = (latest.profit_after_tax / latest.total_revenue) * 100
            bullet(`D/E Ratio: ${de.toFixed(2)}x`)
            bullet(`DSCR (est.): ${dscr.toFixed(2)}x`)
            bullet(`EBITDA Margin: ${ebitdaMargin.toFixed(1)}%`)
            bullet(`PAT Margin: ${patMargin.toFixed(1)}%`)
            gap()
        }

        // ─── 4. FIVE Cs ASSESSMENT ─────────────────────────────────
        checkPage(60)
        h1('4. FIVE Cs ASSESSMENT')
        const fiveCRows = [
            ['Character', score.character.score.toFixed(2), `${(score.character.weight * 100).toFixed(0)}%`, score.character.score >= 65 ? 'Strong' : score.character.score >= 45 ? 'Adequate' : 'Weak'],
            ['Capacity', score.capacity.score.toFixed(2), `${(score.capacity.weight * 100).toFixed(0)}%`, score.capacity.score >= 65 ? 'Strong' : score.capacity.score >= 45 ? 'Adequate' : 'Weak'],
            ['Capital', score.capital.score.toFixed(2), `${(score.capital.weight * 100).toFixed(0)}%`, score.capital.score >= 65 ? 'Strong' : score.capital.score >= 45 ? 'Adequate' : 'Weak'],
            ['Collateral', score.collateral.score.toFixed(2), `${(score.collateral.weight * 100).toFixed(0)}%`, score.collateral.score >= 65 ? 'Strong' : score.collateral.score >= 45 ? 'Adequate' : 'Weak'],
            ['Conditions', score.conditions.score.toFixed(2), `${(score.conditions.weight * 100).toFixed(0)}%`, score.conditions.score >= 65 ? 'Strong' : score.conditions.score >= 45 ? 'Adequate' : 'Weak'],
        ]
        autoTable(doc, {
            startY: y,
            head: [['Parameter', 'Score (/100)', 'Weight', 'Assessment']],
            body: fiveCRows,
            headStyles: { fillColor: [15, 40, 80], textColor: 255, fontStyle: 'bold', fontSize: 9 },
            bodyStyles: { fontSize: 9, textColor: [40, 40, 40] },
            alternateRowStyles: { fillColor: [240, 245, 255] },
            columnStyles: { 0: { fontStyle: 'bold' }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' } },
            margin: { left: ML, right: MR },
            theme: 'grid',
        })
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6

        // ─── Key Strengths & Risks ──────────────────────────────────
        if (score.topStrengths.length > 0 || score.topRisks.length > 0) {
            h2('Key Strengths & Risk Factors')
            if (score.topStrengths.length > 0) {
                checkPage(6); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(22, 101, 52); doc.text('Strengths:', ML, y); y += 5
                for (const s of score.topStrengths) bullet(`${s.displayName} — Score: ${s.normalizedScore.toFixed(0)}/100 (${s.rawValue})`)
            }
            if (score.topRisks.length > 0) {
                checkPage(6); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(180, 60, 20); doc.text('Concerns:', ML, y); y += 5
                for (const r of score.topRisks) bullet(`${r.displayName} — Score: ${r.normalizedScore.toFixed(0)}/100 (${r.rawValue})`)
            }
            gap()
        }

        // ─── 5. CROSS-VALIDATION ───────────────────────────────────
        if (crossValidations.length > 0) {
            checkPage(50)
            h1('5. CROSS-VALIDATION FINDINGS')
            const cvRows = crossValidations.map(cv => [
                safe((cv.type as string).replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())),
                safe(cv.explanation),
                `${cv.mismatchPct.toFixed(1)}%`,
                cv.riskLevel.toUpperCase(),
            ])
            autoTable(doc, {
                startY: y,
                head: [['Type', 'Finding', 'Mismatch %', 'Risk']],
                body: cvRows,
                headStyles: { fillColor: [15, 40, 80], textColor: 255, fontStyle: 'bold', fontSize: 8 },
                bodyStyles: { fontSize: 8, textColor: [40, 40, 40] },
                alternateRowStyles: { fillColor: [240, 245, 255] },
                columnStyles: { 0: { cellWidth: 38 }, 2: { halign: 'center', cellWidth: 22 }, 3: { halign: 'center', cellWidth: 20 } },
                margin: { left: ML, right: MR },
                theme: 'grid',
                didParseCell: (data) => {
                    if (data.column.index === 3 && data.section === 'body') {
                        const v = String(data.cell.text)
                        if (v.includes('CRITICAL')) data.cell.styles.textColor = [180, 0, 0]
                        else if (v.includes('HIGH')) data.cell.styles.textColor = [200, 80, 0]
                        else if (v.includes('MEDIUM')) data.cell.styles.textColor = [160, 120, 0]
                        else data.cell.styles.textColor = [22, 101, 52]
                    }
                },
            })
            y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
        }

        // ─── 6. RECOMMENDATION ─────────────────────────────────────
        checkPage(60)
        h1('6. RECOMMENDATION')

        // Render the AI decision text line-by-line with consistent 4mm spacing
        const LH = 4.2   // actual jsPDF line height at fontSize 9
        const recLines = doc.splitTextToSize(safe(score.explanation), CW - 10) as string[]
        const boxH = recLines.length * LH + 10
        doc.setFillColor(245, 248, 255)
        doc.setDrawColor(180, 195, 230)
        doc.setLineWidth(0.3)
        doc.roundedRect(ML, y, CW, boxH, 2, 2, 'FD')
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30, 30, 60)
        recLines.forEach((line: string, i: number) => {
            doc.text(line, ML + 5, y + 6 + i * LH)
        })
        y += boxH + 5

        checkPage(40)
        h2('Suggested Covenants')
        const covenants = [
            'Quarterly GST-Bank reconciliation statement to be submitted to the bank.',
            'DSCR to be maintained above 1.3x throughout the facility tenor.',
            'Promoter shareholding to be maintained at current levels; no pledging without prior written approval.',
            'Audited financials to be submitted within 180 days of the financial year end.',
        ]
        covenants.forEach((text, i) => {
            checkPage(8)
            doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(15, 40, 80)
            doc.text(`${i + 1}.`, ML + 2, y)
            doc.setFont('helvetica', 'normal'); doc.setTextColor(40, 40, 60)
            const lines = doc.splitTextToSize(safe(text), CW - 12) as string[]
            lines.forEach((line: string, j: number) => {
                doc.text(line, ML + 8, y + j * LH)
            })
            y += lines.length * LH + 3
        })
        gap(4)

        // ─── FOOTER on every page ──────────────────────────────────
        const totalPages = doc.getNumberOfPages()
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i)
            doc.setFillColor(15, 40, 80)
            doc.rect(0, PH - 10, PW, 10, 'F')
            doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(200, 210, 230)
            doc.text(`Intelli-Credit AI Engine  -  CONFIDENTIAL`, ML, PH - 4)
            doc.text(`Page ${i} of ${totalPages}`, PW - MR, PH - 4, { align: 'right' })
        }

        doc.save(`CAM_${company.company_name.replace(/\s+/g, '_')}.pdf`)
        toast.success('CAM PDF downloaded')
    }, [company, score, itrData, crossValidations])

    return (
        <div className="space-y-8">
            {/* Breadcrumb */}
            <motion.div {...fadeInUp} className="flex items-center gap-2 text-sm text-zinc-500 font-medium">
                <Link href="/companies" className="hover:text-white transition-colors flex items-center gap-1">
                    <ArrowLeft className="w-3 h-3" /> Companies
                </Link>
                <ChevronRight className="w-3 h-3" />
                <span className="text-zinc-300">{company.company_name}</span>
            </motion.div>

            {/* Company Header */}
            <motion.div {...fadeInUpDelay(0.05)} className="glass-card rounded-2xl p-7">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-white/10">
                            <Building2 className="w-7 h-7 text-blue-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-white tracking-tight">{company.company_name}</h1>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-zinc-500 font-medium">
                                <span className="font-mono">CIN: {company.cin_number || '—'}</span>
                                <span className="h-3 w-px bg-zinc-700" />
                                <span className="font-mono">GSTIN: {company.gstin || '—'}</span>
                                <span className="h-3 w-px bg-zinc-700" />
                                <span>{company.city || '—'}, {company.state || '—'}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Loan Request</p>
                            <p className="text-2xl font-extrabold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mt-1">{formatINRCompact(company.requested_amount || 0)}</p>
                            <p className="text-xs text-zinc-500 font-medium">{company.loan_type}</p>
                        </div>
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${statusBadge.className}`}>
                            {statusBadge.label}
                        </span>
                    </div>
                </div>
            </motion.div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <motion.div {...fadeInUpDelay(0.1)}>
                    <TabsList className="glass-card rounded-2xl p-1.5 h-auto flex flex-wrap gap-1.5">
                        {[
                            { value: 'documents', label: 'Documents', icon: FileText },
                            { value: 'financials', label: 'Financials', icon: BarChart3 },
                            { value: 'research', label: 'Research', icon: Search },
                            { value: 'notes', label: 'Notes', icon: StickyNote },
                            { value: 'scoring', label: 'Score', icon: Star },
                            { value: 'cam', label: 'CAM', icon: FileCheck },
                            { value: 'chat', label: 'Chat', icon: MessageSquare },
                        ].map(tab => (
                            <TabsTrigger key={tab.value} value={tab.value} className="text-sm font-medium rounded-xl px-4 py-2.5 data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-400 data-[state=active]:shadow-lg data-[state=active]:shadow-blue-500/10 gap-2 transition-all duration-300">
                                <tab.icon className="w-4 h-4" /> {tab.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </motion.div>

                {/* ═══ DOCUMENTS TAB ═══ */}
                <TabsContent value="documents">
                    <motion.div {...fadeInUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass-card rounded-2xl p-6 space-y-4">
                            <h3 className="text-base font-bold text-zinc-200">
                                Intelligent Ingestion & Classification
                            </h3>
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg"
                                className="hidden"
                                onChange={(e) => handleFileUpload(e.target.files)}
                            />
                            <div
                                className="glass-dropzone p-8 text-center cursor-pointer group"
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleFileUpload(e.dataTransfer.files) }}
                            >
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300">
                                    {uploading ? <Loader2 className="w-7 h-7 text-blue-400 animate-spin" /> : <Upload className="w-7 h-7 text-blue-400" />}
                                </div>
                                <p className="text-sm font-semibold text-zinc-300">
                                    {uploading ? 'Processing documents...' : 'Drop ALM, Shareholding, Borrowing Profile, Annuals, Portfolio files here'}
                                </p>
                                <p className="text-xs text-zinc-500 mt-2">
                                    PDFs / Excels / Images are auto-classified with AI; you can override the type before extraction.
                                </p>
                                <button className="glass-btn glass-btn-primary glass-btn-sm mt-4" disabled={uploading}>
                                    <Sparkles className="w-3 h-3" /> {uploading ? 'Processing...' : 'Upload for this entity'}
                                </button>
                            </div>

                            {/* Uploaded docs results */}
                            <AnimatePresence>
                                {uploadedDocs.length > 0 && (
                                    <motion.div {...stagger} className="space-y-3">
                                        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Extracted Documents</h4>
                                        {uploadedDocs.map(doc => (
                                            <motion.div key={doc.docId} {...staggerChild} className="p-4 glass-card rounded-xl">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-sm text-zinc-300 font-medium">{doc.fileName}</span>
                                                    <span className="glass-badge glass-badge-green text-[10px]">{doc.confidence}% conf</span>
                                                </div>
                                                <p className="text-[11px] text-zinc-500 mb-2">Type: <span className="text-zinc-300 capitalize">{doc.docType.replace(/_/g, ' ')}</span></p>
                                                <div className="bg-zinc-800/50 rounded-lg p-3 text-xs text-zinc-400 font-mono max-h-32 overflow-auto">
                                                    {JSON.stringify(doc.parsed, null, 2)}
                                                </div>
                                            </motion.div>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="text-base font-bold text-zinc-200 mb-4">
                                Document Types & Human-in-the-Loop
                            </h3>
                            <motion.div {...stagger} className="space-y-3">
                                {[
                                    { name: 'ALM (Asset-Liability Management)', type: 'alm', confidence: 92 },
                                    { name: 'Shareholding Pattern', type: 'shareholding', confidence: 88 },
                                    { name: 'Borrowing Profile', type: 'borrowing_profile', confidence: 90 },
                                    { name: 'Annual Report (P&L / CF / BS)', type: 'annual_report', confidence: 94 },
                                    { name: 'Portfolio Performance / Cuts', type: 'portfolio_performance', confidence: 89 },
                                ].map((doc) => (
                                    <motion.div
                                        key={doc.type}
                                        {...staggerChild}
                                        className="flex items-center justify-between p-4 glass-card rounded-xl"
                                    >
                                        <div className="flex flex-col gap-1">
                                            <span className="text-sm text-zinc-300 font-medium">{doc.name}</span>
                                            <span className="text-[11px] text-zinc-500">
                                                Auto-classified as:{' '}
                                                <span className="text-zinc-300 font-semibold capitalize">
                                                    {doc.type.replace(/_/g, ' ')}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="glass-badge glass-badge-green text-[10px]">{doc.confidence}% conf</span>
                                            <button className="glass-btn glass-btn-sm text-[10px]">Adjust type</button>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </div>
                    </motion.div>
                </TabsContent>

                {/* ═══ FINANCIALS TAB ═══ */}
                <TabsContent value="financials">
                    <motion.div {...fadeInUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="text-sm font-bold text-zinc-300 mb-4">Revenue Trend (3 Years)</h3>
                            {mounted ? (
                                <ResponsiveContainer width="100%" height={250}>
                                    <LineChart data={trendData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                            <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#71717a' }} />
                                            <YAxis tick={{ fontSize: 10, fill: '#71717a' }} />
                                            <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }} />
                                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                                            <Line type="monotone" dataKey="revenue" stroke="#3b82f6" name="Revenue (Cr)" strokeWidth={2} />
                                            <Line type="monotone" dataKey="ebitda" stroke="#10b981" name="EBITDA (Cr)" strokeWidth={2} />
                                            <Line type="monotone" dataKey="pat" stroke="#a855f7" name="PAT (Cr)" strokeWidth={2} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                ) : <div className="h-[250px] bg-zinc-800/30 rounded-xl glass-skeleton" />}
                        </div>
                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="text-sm font-bold text-zinc-300 mb-4">Key Ratios (Latest Year)</h3>
                            <div className="space-y-3">
                                {(() => {
                                    const latest = itrData[itrData.length - 1]
                                    if (!latest) return null
                                    const ratios = [
                                        { label: 'Current Ratio', value: ((latest.current_assets || 0) / (latest.current_liabilities || 1)).toFixed(2), benchmark: '1.50' },
                                        { label: 'D/E Ratio', value: (latest.total_debt / latest.net_worth).toFixed(2), benchmark: '< 2.00' },
                                        { label: 'EBITDA Margin', value: ((latest.ebitda / latest.total_revenue) * 100).toFixed(1) + '%', benchmark: '15%+' },
                                        { label: 'PAT Margin', value: ((latest.profit_after_tax / latest.total_revenue) * 100).toFixed(1) + '%', benchmark: '8%+' },
                                        { label: 'DSCR', value: (latest.ebitda / (latest.interest_expense || latest.total_debt * 0.1)).toFixed(2), benchmark: '1.50+' },
                                        { label: 'ROCE', value: ((latest.ebitda / (latest.net_worth + latest.total_debt)) * 100).toFixed(1) + '%', benchmark: '12%+' },
                                    ]
                                    return ratios.map((r, i) => (
                                        <div key={i} className="flex items-center justify-between p-2 bg-zinc-800/30 rounded-lg">
                                            <span className="text-xs text-zinc-400">{r.label}</span>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs text-zinc-500">Benchmark: {r.benchmark}</span>
                                                <span className="text-sm font-medium text-white">{r.value}</span>
                                            </div>
                                        </div>
                                    ))
                                })()}
                            </div>
                        </div>
                    </motion.div>
                </TabsContent>

                {/* ═══ RESEARCH TAB ═══ */}
                <TabsContent value="research">
                    <motion.div {...fadeInUp} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-medium text-zinc-300">Research Findings</h3>
                                <button
                                    className="glass-btn glass-btn-primary glass-btn-sm"
                                    onClick={handleRunResearch}
                                    disabled={researchLoading}
                                >
                                    {researchLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                                    {researchLoading ? 'Researching...' : 'Run Research'}
                                </button>
                            </div>
                            <motion.div {...stagger} className="space-y-3">
                                {researchResults.map(r => (
                                    <motion.div key={r.id} {...staggerChild} className="glass-card rounded-2xl p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="glass-badge glass-badge-blue text-[10px] capitalize">{r.source_type}</span>
                                                    <span className={`glass-badge text-[10px] ${r.risk_category === 'high' || r.risk_category === 'critical' ? 'glass-badge-red' : r.risk_category === 'medium' ? 'glass-badge-orange' : 'glass-badge-green'}`}>{r.risk_category}</span>
                                                </div>
                                                <p className="text-sm font-medium text-white">{r.headline}</p>
                                                <p className="text-xs text-zinc-500 mt-1">{r.summary}</p>
                                                {r.published_date && <p className="text-[10px] text-zinc-600 mt-2">{r.published_date}</p>}
                                            </div>
                                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${r.sentiment_score > 0.3 ? 'bg-emerald-500/10 text-emerald-400' :
                                                r.sentiment_score < -0.3 ? 'bg-red-500/10 text-red-400' :
                                                    'bg-zinc-800 text-zinc-400'
                                                }`}>
                                                {r.sentiment_score > 0 ? '+' : ''}{r.sentiment_score.toFixed(1)}
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </div>
                        <div className="glass-card rounded-2xl p-6 h-fit">
                            <h3 className="text-sm font-bold text-zinc-300 mb-4">Sentiment Overview</h3>
                            <div className="text-center mb-4">
                                <p className="text-3xl font-bold text-amber-400">
                                    {researchResults.length > 0 ? (researchResults.reduce((s, r) => s + r.sentiment_score, 0) / researchResults.length).toFixed(2) : '0.00'}
                                </p>
                                <p className="text-xs text-zinc-500">Aggregate Sentiment</p>
                            </div>
                            <div className="space-y-2">
                                {[
                                    { label: 'Positive', count: researchResults.filter(r => r.sentiment_score > 0.3).length, color: 'bg-emerald-500' },
                                    { label: 'Neutral', count: researchResults.filter(r => r.sentiment_score >= -0.3 && r.sentiment_score <= 0.3).length, color: 'bg-zinc-500' },
                                    { label: 'Negative', count: researchResults.filter(r => r.sentiment_score < -0.3).length, color: 'bg-red-500' },
                                ].map(s => (
                                    <div key={s.label} className="flex items-center gap-2 text-xs">
                                        <div className={`w-2 h-2 rounded-full ${s.color}`} />
                                        <span className="text-zinc-400 flex-1">{s.label}</span>
                                        <span className="text-white font-medium">{s.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </TabsContent>

                {/* ═══ NOTES TAB ═══ */}
                <TabsContent value="notes">
                    <motion.div {...fadeInUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass-card rounded-2xl p-6 space-y-3">
                            <h3 className="text-sm font-bold text-zinc-300">Add New Observation</h3>
                            <select
                                className="glass-select"
                                value={noteType}
                                onChange={(e) => setNoteType(e.target.value as typeof noteType)}
                            >
                                <option value="site_visit">Site Visit</option>
                                <option value="management_interview">Management Interview</option>
                                <option value="stock_audit">Stock Audit</option>
                                <option value="market_feedback">Market Feedback</option>
                            </select>
                            <textarea
                                className="glass-textarea"
                                placeholder="Describe your observations from the field visit..."
                                value={noteContent}
                                onChange={(e) => setNoteContent(e.target.value)}
                            />
                            <button
                                className="glass-btn glass-btn-primary w-full"
                                onClick={handleSubmitNote}
                                disabled={noteSubmitting || !noteContent.trim()}
                            >
                                {noteSubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                {noteSubmitting ? 'Analyzing...' : 'Submit & Analyze with AI'}
                            </button>
                        </div>
                        <motion.div {...stagger} className="space-y-3">
                            {[...addedNotes, ...notes].map(note => (
                                <motion.div key={note.id} {...staggerChild} className="glass-card rounded-2xl p-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="glass-badge glass-badge-blue text-[10px] capitalize">{note.note_type.replace('_', ' ')}</span>
                                        <span className="text-[10px] text-zinc-500">{note.visit_date} · {note.location}</span>
                                    </div>
                                    <p className="text-xs text-zinc-300">{note.content}</p>
                                    <div className="h-px bg-zinc-800 my-3" />
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-medium text-blue-400">AI Interpretation</p>
                                        <p className="text-[10px] text-zinc-500">Capacity Utilization: 75% · Inventory Risk: Low · Management Quality: Good</p>
                                        <p className="text-[10px] text-zinc-500">Risk Adjustment: <span className="text-emerald-400">+{note.risk_adjustment_score.toFixed(2)}</span> (Positive)</p>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    </motion.div>
                </TabsContent>

                {/* ═══ SCORING TAB ═══ */}
                <TabsContent value="scoring">
                    <motion.div {...fadeInUp} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <motion.div {...scaleIn} className="glass-card rounded-2xl p-6">
                            <h3 className="text-base font-bold text-zinc-200 mb-4">5C Credit Assessment</h3>
                            {mounted ? (
                                <ResponsiveContainer width="100%" height={320}>
                                    <RadarChart data={radarData}>
                                        <PolarGrid stroke="#27272a" />
                                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13, fill: '#a1a1aa', fontWeight: 600 }} />
                                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#52525b' }} />
                                        <Radar name="Score" dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2.5} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            ) : <div className="h-[320px] bg-zinc-800/30 rounded-xl glass-skeleton" />}
                        </motion.div>

                        <div className="space-y-5">
                            <motion.div {...scaleIn} className={`glass-card rounded-2xl border-2 p-6 ${getDecisionColor(score.decision)}`}>
                                <div className="flex items-center gap-4">
                                    {score.decision === 'approve' ? <CheckCircle2 className="w-10 h-10 text-emerald-400" /> :
                                        score.decision === 'reject' ? <XCircle className="w-10 h-10 text-red-400" /> :
                                            <Clock className="w-10 h-10 text-amber-400" />}
                                    <div>
                                        <p className="text-xl font-extrabold uppercase text-white tracking-tight">{score.decision === 'refer' ? 'REFER TO COMMITTEE' : score.decision}</p>
                                        <p className="text-base text-zinc-400 font-medium">Score: <span className="bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent font-extrabold text-lg">{score.finalScore}</span> / 100</p>
                                    </div>
                                </div>
                                {score.decision !== 'reject' && (
                                    <div className="mt-4 flex gap-6 text-sm">
                                        <div><span className="text-zinc-500">Suggested:</span> <span className="text-white font-bold">{formatINR(score.suggestedAmount)}</span></div>
                                        <div><span className="text-zinc-500">Rate:</span> <span className="text-white font-bold">{score.suggestedRate}%</span></div>
                                    </div>
                                )}
                            </motion.div>

                            <div className="glass-card rounded-2xl p-5 space-y-3">
                                    {[
                                        { label: 'Character', score: score.character.score },
                                        { label: 'Capacity', score: score.capacity.score },
                                        { label: 'Capital', score: score.capital.score },
                                        { label: 'Collateral', score: score.collateral.score },
                                        { label: 'Conditions', score: score.conditions.score },
                                    ].map(item => (
                                        <div key={item.label} className="flex items-center gap-4">
                                            <span className="text-sm text-zinc-400 w-24 font-medium">{item.label}</span>
                                            <Progress value={item.score} className="flex-1 h-2.5" />
                                            <span className="text-sm font-bold text-white w-10 text-right">{item.score}</span>
                                        </div>
                                    ))}
                                    <div className="h-px bg-zinc-800 my-3" />
                                    <div className="flex justify-between text-sm font-medium">
                                        <span className="text-zinc-500">Research Adj</span>
                                        <span className="text-red-400 font-bold">{score.researchAdjustment}</span>
                                    </div>
                                    <div className="flex justify-between text-sm font-medium">
                                        <span className="text-zinc-500">Qualitative Adj</span>
                                        <span className="text-emerald-400 font-bold">+{score.qualitativeAdjustment}</span>
                                    </div>
                                    <div className="flex justify-between text-base font-extrabold pt-1">
                                        <span className="text-zinc-300">Final Score</span>
                                        <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent text-lg">{score.finalScore}</span>
                                    </div>
                            </div>
                        </div>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                        <motion.div {...fadeInUpDelay(0.1)} className="glass-card rounded-2xl p-6">
                            <h3 className="text-base font-bold text-emerald-400 mb-4">Key Strengths</h3>
                            <motion.div {...stagger} className="space-y-2.5">
                                {score.topStrengths.map((s: { displayName: string }, i: number) => (
                                    <motion.p key={i} {...staggerChild} className="text-sm text-zinc-300 flex items-start gap-3 font-medium">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" /> {s.displayName}
                                    </motion.p>
                                ))}
                            </motion.div>
                        </motion.div>
                        <motion.div {...fadeInUpDelay(0.15)} className="glass-card rounded-2xl p-6">
                            <h3 className="text-base font-bold text-amber-400 mb-4">Key Risks</h3>
                            <motion.div {...stagger} className="space-y-2.5">
                                {score.topRisks.map((r: { displayName: string }, i: number) => (
                                    <motion.p key={i} {...staggerChild} className="text-sm text-zinc-300 flex items-start gap-3 font-medium">
                                        <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" /> {r.displayName}
                                    </motion.p>
                                ))}
                            </motion.div>
                        </motion.div>
                    </div>

                    <motion.div {...fadeInUpDelay(0.2)} className="glass-card rounded-2xl p-6 mt-6">
                        <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2 mb-4"><Sparkles className="w-4 h-4 text-purple-400" /> SHAP Waterfall — Factor Contributions</h3>
                            {mounted ? (
                                <ResponsiveContainer width="100%" height={shapData.length * 36 + 40}>
                                    <BarChart data={shapData} layout="vertical" barCategoryGap="30%" barGap={6} margin={{ top: 4, right: 24, bottom: 4, left: 8 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                                        <YAxis type="category" dataKey="feature" tick={{ fontSize: 11, fill: '#a1a1aa', fontWeight: 500 }} width={180} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px', backdropFilter: 'blur(20px)' }} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                                        <Bar dataKey="value" name="Contribution" radius={[0, 6, 6, 0]} maxBarSize={22}>
                                            {shapData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.fill} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <div className="h-[540px] bg-zinc-800/30 rounded-xl glass-skeleton" />}
                    </motion.div>

                    <motion.div {...fadeInUpDelay(0.25)} className="glass-card rounded-2xl p-5 mt-5">
                        <p className="text-sm text-zinc-400 leading-relaxed font-medium">{score.explanation}</p>
                    </motion.div>
                </TabsContent>

                {/* ═══ CAM TAB ═══ */}
                <TabsContent value="cam">
                    <motion.div {...fadeInUp} className="glass-card rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-sm font-bold text-zinc-300">Credit Appraisal Memorandum</h3>
                            <div className="flex gap-2">
                                <button className="glass-btn glass-btn-sm" onClick={handleDownloadCam}>
                                    <Download className="w-3 h-3" /> Download
                                </button>
                                <button
                                    className="glass-btn glass-btn-primary glass-btn-sm"
                                    onClick={handleGenerateCam}
                                    disabled={generatingCam}
                                >
                                    {generatingCam ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                    {generatingCam ? 'Generating...' : 'Generate CAM Report'}
                                </button>
                            </div>
                        </div>
                            {camMarkdown ? (
                                <div
                                    className="text-xs text-zinc-300 leading-relaxed bg-zinc-800/30 rounded-xl p-6 max-h-[600px] overflow-y-auto cam-markdown"
                                    dangerouslySetInnerHTML={{ __html: renderMarkdown(camMarkdown) }}
                                />
                            ) : (
                                <>
                                    <h2 className="text-base">1. EXECUTIVE SUMMARY</h2>
                                    <p className="text-xs text-zinc-400">
                                        <strong>Borrower:</strong> {company.company_name}<br />
                                        <strong>CIN:</strong> {company.cin_number}<br />
                                        <strong>Facility Requested:</strong> {company.loan_type} — {formatINR(company.requested_amount || 0)}<br />
                                        <strong>AI Recommendation:</strong> <span className="text-amber-400 uppercase font-bold">{score.decision}</span> at {formatINR(score.suggestedAmount)} @ {score.suggestedRate}%<br />
                                        <strong>Credit Score:</strong> {score.finalScore}/100
                                    </p>

                                    <h2 className="text-base mt-4">2. FINANCIAL ANALYSIS</h2>
                                    <div className="overflow-x-auto">
                                        <table className="text-xs">
                                            <thead>
                                                <tr className="border-b border-zinc-800">
                                                    <th className="text-left p-2 text-zinc-500">Metric</th>
                                                    {itrData.map(f => <th key={f.id} className="text-right p-2 text-zinc-500">{f.assessment_year}</th>)}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {[
                                                    { label: 'Revenue', key: 'total_revenue' as const },
                                                    { label: 'EBITDA', key: 'ebitda' as const },
                                                    { label: 'PAT', key: 'profit_after_tax' as const },
                                                    { label: 'Net Worth', key: 'net_worth' as const },
                                                    { label: 'Total Debt', key: 'total_debt' as const },
                                                ].map(row => (
                                                    <tr key={row.label} className="border-b border-zinc-800/50">
                                                        <td className="p-2 text-zinc-400">{row.label}</td>
                                                        {itrData.map(f => (
                                                            <td key={f.id} className="text-right p-2 text-zinc-300">{formatINRCompact(f[row.key])}</td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <h2 className="text-base mt-4">3. FIVE Cs ASSESSMENT</h2>
                                    <p className="text-xs text-zinc-400">{score.explanation}</p>

                                    <h2 className="text-base mt-4">4. CROSS-VALIDATION FINDINGS</h2>
                                    {crossValidations.map(cv => (
                                        <div key={cv.id} className="p-3 bg-zinc-800/30 rounded-lg mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className={`glass-badge text-[10px] ${cv.riskLevel === 'high' || cv.riskLevel === 'critical' ? 'glass-badge-red' : cv.riskLevel === 'medium' ? 'glass-badge-orange' : 'glass-badge-green'}`}>{cv.riskLevel}</span>
                                                <span className="text-xs text-zinc-300">{cv.explanation}</span>
                                            </div>
                                        </div>
                                    ))}

                                    <h2 className="text-base mt-4">5. RECOMMENDATION</h2>
                                    <p className="text-xs text-zinc-400">
                                        Based on comprehensive AI-driven analysis, the credit committee is advised to <strong className="text-amber-400 uppercase">{score.decision}</strong> the
                                        facility at {formatINR(score.suggestedAmount)} with an interest rate of {score.suggestedRate}% (Base Rate + {score.riskPremium}% risk premium).
                                        Key monitoring conditions: (1) Quarterly GST-Bank reconciliation, (2) DSCR maintenance above 1.3x, (3) Promoter net worth to be maintained.
                                    </p>
                                </>
                            )}
                    </motion.div>
                </TabsContent>

                {/* ═══ CHAT TAB ═══ */}
                <TabsContent value="chat">
                    <motion.div {...fadeInUp} className="glass-card rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-1">
                            <MessageSquare className="w-5 h-5 text-blue-400" />
                            <h3 className="text-base font-bold text-zinc-200">AI Credit Analyst Chat</h3>
                        </div>
                        <p className="text-xs text-zinc-500 mb-6">Ask questions about {company.company_name}&apos;s financials, risks, and credit-worthiness</p>

                        {/* Suggested questions */}
                        {chatMessages.length === 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                                {[
                                    'What are the key risks for this company?',
                                    'Explain the credit score and recommendation',
                                    'Analyze the revenue growth trend',
                                    'What is the promoter profile?',
                                ].map(q => (
                                    <button
                                        key={q}
                                        onClick={() => {
                                            setChatInput(q)
                                            setChatMessages(prev => [...prev, { role: 'user', content: q }])
                                            setChatLoading(true)
                                            fetch('/api/chat', {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ question: q, companyId: company.id }),
                                            })
                                                .then(res => res.json())
                                                .then(json => {
                                                    setChatMessages(prev => [...prev, { role: 'assistant', content: json.success ? json.data.answer : 'Sorry, could not process.' }])
                                                })
                                                .catch(() => {
                                                    setChatMessages(prev => [...prev, { role: 'assistant', content: 'Network error. Please try again.' }])
                                                })
                                                .finally(() => { setChatLoading(false); setChatInput('') })
                                        }}
                                        className="p-3 glass-card rounded-xl text-left text-xs text-zinc-400 hover:text-zinc-200 hover:bg-blue-500/5 transition-all duration-300"
                                    >
                                        {q}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Chat messages */}
                        <div className="space-y-4 max-h-[400px] overflow-y-auto mb-4 pr-2">
                            <AnimatePresence>
                                {chatMessages.map((msg, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'user'
                                            ? 'bg-blue-600 text-white rounded-br-md'
                                            : 'glass-card text-zinc-300 rounded-bl-md'
                                            }`}>
                                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            {chatLoading && (
                                <div className="flex justify-start">
                                    <div className="glass-card rounded-2xl rounded-bl-md px-4 py-3">
                                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Analyzing...
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Chat input */}
                        <div className="flex gap-3">
                            <input
                                className="glass-input flex-1"
                                placeholder="Ask about financials, risks, credit score..."
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat() } }}
                                disabled={chatLoading}
                            />
                            <button
                                className="glass-btn glass-btn-primary"
                                onClick={handleSendChat}
                                disabled={chatLoading || !chatInput.trim()}
                            >
                                {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </div>
                    </motion.div>
                </TabsContent>
            </Tabs>
        </div>
    )
}
