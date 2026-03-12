import { NextRequest, NextResponse } from 'next/server'
import { DEMO_COMPANIES, DEMO_ITR_FILINGS, DEMO_RESEARCH_FINDINGS, DEMO_PROMOTERS } from '@/lib/data/demo'
import { getDemoCompanyAnalytics } from '@/lib/scoring/demoPipeline'
import { formatINR } from '@/lib/utils/formatters'

function buildCompanyContext(companyId: string): string {
    const company = DEMO_COMPANIES.find(c => c.id === companyId) || DEMO_COMPANIES[0]
    const itr = DEMO_ITR_FILINGS.filter(f => f.company_id === company.id)
    const research = DEMO_RESEARCH_FINDINGS.filter(r => r.company_id === company.id)
    const promoters = DEMO_PROMOTERS.filter(p => p.company_id === company.id)
    const { score, crossValidations } = getDemoCompanyAnalytics(company.id)

    const latest = itr[itr.length - 1]
    const prev = itr[itr.length - 2]
    const yoyGrowth = latest && prev ? (((latest.total_revenue - prev.total_revenue) / prev.total_revenue) * 100).toFixed(1) : 'N/A'

    return `Company: ${company.company_name} (${company.sub_sector || company.sector}, ${company.city})
CIN: ${company.cin_number} | GSTIN: ${company.gstin}
Loan Request: ${company.loan_type} — ${formatINR(company.requested_amount || 0)}
Status: ${company.status}

Financial Summary:${latest ? `
- Revenue (Latest): ${formatINR(latest.total_revenue)} (${yoyGrowth}% YoY)
- EBITDA: ${formatINR(latest.ebitda)} (Margin: ${((latest.ebitda / latest.total_revenue) * 100).toFixed(1)}%)
- PAT: ${formatINR(latest.profit_after_tax)}
- Net Worth: ${formatINR(latest.net_worth)}, Total Debt: ${formatINR(latest.total_debt)} (D/E: ${(latest.total_debt / latest.net_worth).toFixed(2)})
- Current Ratio: ${((latest.current_assets || 0) / (latest.current_liabilities || 1)).toFixed(2)}` : '\n- No ITR data available'}

Promoters:${promoters.length > 0 ? promoters.map(p => `\n- ${p.name} (${p.designation}, ${p.shareholding_pct}% holding, CIBIL: ${p.cibil_score})`).join('') : '\n- No promoter data available'}

AI Credit Score: ${score.finalScore}/100 → ${score.decision.toUpperCase()}
Suggested: ${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}%

5C Scores: Character ${score.character.score}, Capacity ${score.capacity.score}, Capital ${score.capital.score}, Collateral ${score.collateral.score}, Conditions ${score.conditions.score}

Cross-Validation Flags:${crossValidations.filter(cv => cv.riskFlag).map(cv => `\n- ${cv.explanation} (${cv.mismatchPct}% mismatch, ${cv.riskLevel} risk)`).join('') || '\n- No flags raised'}

Research Findings:${research.map(r => `\n- [${r.source_type}] ${r.headline} (sentiment: ${r.sentiment_score})`).join('') || '\n- No research findings'}`
}

// Chat/RAG endpoint — answers questions about uploaded company documents
export async function POST(request: NextRequest) {
    try {
        const { question, companyId } = await request.json()

        if (!question) {
            return NextResponse.json({ success: false, error: 'question is required' }, { status: 400 })
        }

        const companyContext = buildCompanyContext(companyId || '1')

        // Try real Gemini-powered RAG
        try {
            const { generateText } = await import('@/lib/ai/gemini')

            const systemPrompt = `You are an expert Indian credit analyst. You help loan officers understand company financials, risks, and credit-worthiness.
Rules:
- Use Indian financial terminology (₹, Crores, Lakhs, FY notation)
- Be specific and data-driven, referencing exact numbers from the context
- Highlight credit risk implications
- If you don't know something, say so
- Keep answers concise but thorough (3-5 paragraphs max)`

            const contextualPrompt = `${companyContext}

USER QUESTION: ${question}`

            const answer = await generateText(contextualPrompt, systemPrompt)
            return NextResponse.json({
                success: true,
                data: { answer, sources: [], confidence: 0.85 },
            })
        } catch {
            // Fallback: context-aware rule-based answers
            return NextResponse.json({
                success: true,
                data: {
                    answer: getSmartFallbackAnswer(question, companyId || '1'),
                    sources: [],
                    confidence: 0.7,
                    note: 'Using local response — configure GEMINI_API_KEY for AI-powered Q&A',
                },
            })
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: message }, { status: 500 })
    }
}

function getSmartFallbackAnswer(question: string, companyId: string): string {
    const company = DEMO_COMPANIES.find(c => c.id === companyId) || DEMO_COMPANIES[0]
    const itr = DEMO_ITR_FILINGS.filter(f => f.company_id === company.id)
    const { score } = getDemoCompanyAnalytics(company.id)
    const latest = itr[itr.length - 1]
    const q = question.toLowerCase()

    if (q.includes('revenue') || q.includes('sales') || q.includes('turnover') || q.includes('growth')) {
        if (!latest) return `No ITR financial data is currently available for ${company.company_name}. Please upload ITR filings to enable financial analysis.`
        const prev = itr[itr.length - 2]
        const growth = prev ? `${(((latest.total_revenue - prev.total_revenue) / prev.total_revenue) * 100).toFixed(1)}% YoY` : 'N/A'
        return `${company.company_name} reported revenue of ${formatINR(latest.total_revenue)} in the latest assessment year, showing ${growth} growth. EBITDA stands at ${formatINR(latest.ebitda)} with a margin of ${((latest.ebitda / latest.total_revenue) * 100).toFixed(1)}%. PAT is ${formatINR(latest.profit_after_tax)}.`
    }
    if (q.includes('risk') || q.includes('concern') || q.includes('issue') || q.includes('flag')) {
        const risks = score.topRisks.map((r: { displayName: string }) => r.displayName).join(', ')
        return `Key risk factors for ${company.company_name}: ${risks || 'No major risks identified'}. The overall credit score is ${score.finalScore}/100 with a ${score.decision.toUpperCase()} recommendation.`
    }
    if (q.includes('score') || q.includes('decision') || q.includes('recommend')) {
        return `The AI Credit Score for ${company.company_name} is ${score.finalScore}/100, resulting in a ${score.decision.toUpperCase()} recommendation. Suggested sanction: ${formatINR(score.suggestedAmount)} @ ${score.suggestedRate}% interest rate. 5C breakdown: Character ${score.character.score}, Capacity ${score.capacity.score}, Capital ${score.capital.score}, Collateral ${score.collateral.score}, Conditions ${score.conditions.score}.`
    }
    if (q.includes('promoter') || q.includes('director') || q.includes('management')) {
        const promoters = DEMO_PROMOTERS.filter(p => p.company_id === company.id)
        if (promoters.length === 0) return `No promoter data available for ${company.company_name}. Please upload relevant documents.`
        const info = promoters.map(p => `${p.name} (${p.designation}, ${p.shareholding_pct}% holding, CIBIL: ${p.cibil_score})`).join('; ')
        return `Promoter Profile for ${company.company_name}: ${info}.`
    }

    return `${company.company_name} is a ${company.sub_sector || company.sector} company based in ${company.city}, ${company.state}. Loan request: ${company.loan_type} of ${formatINR(company.requested_amount || 0)}. AI credit score: ${score.finalScore}/100 (${score.decision.toUpperCase()}). For detailed analysis, check the Scoring tab for the complete 5C assessment with SHAP explainability.`
}
