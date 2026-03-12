import { NextRequest, NextResponse } from 'next/server'
import { DEMO_COMPANIES, DEMO_ITR_FILINGS, DEMO_PROMOTERS } from '@/lib/data/demo'
import { getDemoCompanyAnalytics } from '@/lib/scoring/demoPipeline'
import { formatINR } from '@/lib/utils/formatters'

function buildCAMPrompt(companyId: string): string {
    const company = DEMO_COMPANIES.find(c => c.id === companyId) || DEMO_COMPANIES[0]
    const itr = DEMO_ITR_FILINGS.filter(f => f.company_id === company.id)
    const promoters = DEMO_PROMOTERS.filter(p => p.company_id === company.id)
    const { score, crossValidations } = getDemoCompanyAnalytics(company.id)
    const latest = itr[itr.length - 1]

    return `Generate a professional Credit Appraisal Memorandum (CAM) in markdown for:
Company: ${company.company_name}
CIN: ${company.cin_number}
Sector: ${company.sub_sector || company.sector}, ${company.city}
Loan Request: ${formatINR(company.requested_amount || 0)} ${company.loan_type}

Promoters: ${promoters.map(p => `${p.name} (${p.designation}, ${p.shareholding_pct}%, CIBIL: ${p.cibil_score})`).join('; ') || 'N/A'}

Financial Highlights:${itr.map(f => `
- ${f.assessment_year}: Revenue ${formatINR(f.total_revenue)}, EBITDA ${formatINR(f.ebitda)}, PAT ${formatINR(f.profit_after_tax)}, Net Worth ${formatINR(f.net_worth)}`).join('') || '\n- No financial data'}
${latest ? `- D/E Ratio: ${(latest.total_debt / latest.net_worth).toFixed(2)}
- Current Ratio: ${((latest.current_assets || 0) / (latest.current_liabilities || 1)).toFixed(2)}
- EBITDA Margin: ${((latest.ebitda / latest.total_revenue) * 100).toFixed(1)}%` : ''}

AI Score: ${score.finalScore}/100 → ${score.decision.toUpperCase()}
Suggested: ${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}%

Cross-Validation:${crossValidations.filter(cv => cv.riskFlag).map(cv => `\n- ${cv.explanation}`).join('') || '\n- Clean'}

Generate 10 sections: Executive Summary, Company Profile, Financial Analysis, Five Cs Assessment, Cross-Validation, External Intelligence, Due Diligence, Risk Matrix, Recommendation, Explainability Trail.`
}

function getDemoCAMReport(companyId: string): string {
    const company = DEMO_COMPANIES.find(c => c.id === companyId) || DEMO_COMPANIES[0]
    const itr = DEMO_ITR_FILINGS.filter(f => f.company_id === company.id)
    const promoters = DEMO_PROMOTERS.filter(p => p.company_id === company.id)
    const { score, crossValidations } = getDemoCompanyAnalytics(company.id)
    const latest = itr[itr.length - 1]

    const financialTable = itr.length > 0 ? `| Metric | ${itr.map(f => f.assessment_year).join(' | ')} |
|--------|${itr.map(() => '-----------').join('|')}|
| Revenue | ${itr.map(f => formatINR(f.total_revenue)).join(' | ')} |
| EBITDA | ${itr.map(f => formatINR(f.ebitda)).join(' | ')} |
| PAT | ${itr.map(f => formatINR(f.profit_after_tax)).join(' | ')} |
| Net Worth | ${itr.map(f => formatINR(f.net_worth)).join(' | ')} |` : 'No financial data available. Upload ITR filings to populate this section.'

    const promoterInfo = promoters.length > 0
        ? promoters.map(p => `- ${p.name} (${p.designation}, ${p.shareholding_pct}% holding, CIBIL: ${p.cibil_score})`).join('\n')
        : '- Promoter data not available'

    const cvFindings = crossValidations.filter(cv => cv.riskFlag).length > 0
        ? crossValidations.filter(cv => cv.riskFlag).map(cv => `- ${cv.explanation} (${cv.mismatchPct}% mismatch, **${cv.riskLevel}** risk)`).join('\n')
        : '- No significant mismatches detected. All data sources are consistent.'

    return `# CREDIT APPRAISAL MEMORANDUM

## 1. EXECUTIVE SUMMARY
**Borrower:** ${company.company_name}
**CIN:** ${company.cin_number}
**Facility:** ${company.loan_type} — ${formatINR(company.requested_amount || 0)}
**AI Recommendation:** ${score.decision.toUpperCase()}
**Credit Score:** ${score.finalScore}/100
**Suggested Limit:** ${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}% p.a.

## 2. COMPANY PROFILE
- Sector: ${company.sub_sector || company.sector}
- Location: ${company.city}, ${company.state}
- GSTIN: ${company.gstin}
- Promoters:
${promoterInfo}

## 3. FINANCIAL ANALYSIS
${financialTable}
${latest ? `
**Key Ratios (Latest):**
- D/E Ratio: ${(latest.total_debt / latest.net_worth).toFixed(2)}
- Current Ratio: ${((latest.current_assets || 0) / (latest.current_liabilities || 1)).toFixed(2)}
- EBITDA Margin: ${((latest.ebitda / latest.total_revenue) * 100).toFixed(1)}%
- PAT Margin: ${((latest.profit_after_tax / latest.total_revenue) * 100).toFixed(1)}%` : ''}

## 4. FIVE Cs ASSESSMENT
- **Character (${score.character.score}/100):** ${score.character.score >= 70 ? 'Adequate' : 'Below threshold'} promoter credibility
- **Capacity (${score.capacity.score}/100):** ${score.capacity.score >= 70 ? 'Strong' : 'Moderate'} repayment ability
- **Capital (${score.capital.score}/100):** ${score.capital.score >= 70 ? 'Healthy' : 'Stretched'} balance sheet
- **Collateral (${score.collateral.score}/100):** ${score.collateral.score >= 70 ? 'Adequate' : 'Insufficient'} security coverage
- **Conditions (${score.conditions.score}/100):** ${score.conditions.score >= 70 ? 'Favorable' : 'Challenging'} market environment

## 5. CROSS-VALIDATION FINDINGS
${cvFindings}

## 6. RECOMMENDATION
${score.decision === 'approve' ? 'APPROVED' : score.decision === 'reject' ? 'REJECTED' : 'REFERRED TO CREDIT COMMITTEE'} with suggested sanction of ${formatINR(score.suggestedAmount)} at ${score.suggestedRate}% (Base Rate + ${score.riskPremium}% risk premium).

**Key Covenants:** Quarterly GST-Bank reconciliation, DSCR maintenance above 1.3x, promoter stake to be maintained.

---
*Generated by Intelli-Credit AI Engine | ${new Date().toLocaleDateString('en-IN')}*`
}

export async function POST(request: NextRequest) {
    try {
        const { companyId } = await request.json()
        const cid = companyId || '1'

        // Try real Gemini CAM generation
        try {
            const { generateText } = await import('@/lib/ai/gemini')
            const prompt = buildCAMPrompt(cid)
            const systemInstruction = 'You are a senior credit manager at a top Indian bank. Write audit-ready, data-driven CAM reports using Indian financial context (₹, Crores, FY notation).'
            const markdown = await generateText(prompt, systemInstruction)
            return NextResponse.json({ success: true, data: { markdown, generatedAt: new Date().toISOString() } })
        } catch {
            return NextResponse.json({
                success: true,
                data: { markdown: getDemoCAMReport(cid), generatedAt: new Date().toISOString(), note: 'Using demo CAM — configure GEMINI_API_KEY for AI-generated reports' },
            })
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: message }, { status: 500 })
    }
}

export async function GET() {
    return NextResponse.json({
        success: true,
        data: { markdown: getDemoCAMReport('1'), generatedAt: new Date().toISOString() },
    })
}
