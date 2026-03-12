// ===== CAM Report Generator =====
// Generates a 20-section Credit Appraisal Memorandum following Indian bank format

import { generateText } from '@/lib/ai/gemini'

export interface CAMSection {
  sectionNumber: number
  title: string
  content: string
  tableData?: { headers: string[]; rows: string[][] }
}

export interface CAMReport {
  companyName: string
  generatedAt: string
  sections: CAMSection[]
}

interface CAMInput {
  company: {
    company_name: string
    cin_number?: string
    pan?: string
    gstin?: string
    sector: string
    sub_sector?: string
    incorporation_date?: string
    registered_address?: string
    loan_type?: string
    requested_amount?: number
    purpose_of_loan?: string
  }
  financials?: {
    revenue?: number[]
    ebitda?: number[]
    pat?: number[]
    totalDebt?: number
    netWorth?: number
    currentRatio?: number
    debtEquity?: number
    dscr?: number
    icr?: number
  }
  scoring?: {
    overallScore: number
    characterScore: number
    capacityScore: number
    capitalScore: number
    collateralScore: number
    conditionsScore: number
    riskRating: string
    recommendation: string
    recommendedAmount: number
    recommendedRate: number
    explanationText: string
    conditions?: string[]
    shapValues?: Array<{ feature: string; shapContribution: number; direction: string }>
  }
  crossValidation?: {
    overallScore: number
    redFlags: string[]
    recommendations: string[]
  }
  research?: {
    articles?: Array<{ title: string; sentiment: number; category: string }>
    overallSentiment?: number
    riskSignals?: Array<{ type: string; severity: string; detail: string }>
  }
  promoters?: Array<{
    name: string
    din_number?: string
    shareholding_pct?: number
    cibil_score?: number
  }>
  insights?: Array<{
    type: string
    content: string
    impact: string
    severity: number
  }>
}

function formatINR(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`
  return `₹${amount.toLocaleString('en-IN')}`
}

export async function generateCAMContent(input: CAMInput): Promise<CAMReport> {
  const { company, financials, scoring, crossValidation, research, promoters, insights } = input
  const now = new Date()
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const sections: CAMSection[] = []

  // Section 1: Executive Summary
  sections.push({
    sectionNumber: 1,
    title: 'EXECUTIVE SUMMARY',
    content: `Date of Appraisal: ${dateStr}\n` +
      `Recommendation: ${scoring?.recommendation?.toUpperCase() || 'UNDER REVIEW'}\n` +
      `Proposed Facility: ${company.loan_type || 'Term Loan'}, Amount: ${formatINR(company.requested_amount || 0)}\n` +
      `Credit Score: ${scoring?.overallScore || 'N/A'}/100 (Rating: ${scoring?.riskRating || 'N/A'})\n` +
      `Recommended Rate: ${scoring?.recommendedRate || 'N/A'}% p.a.\n\n` +
      `Key Highlights:\n${scoring?.explanationText || 'Scoring analysis pending.'}`,
  })

  // Section 2: Applicant Profile
  sections.push({
    sectionNumber: 2,
    title: 'APPLICANT PROFILE',
    content: `Company Name: ${company.company_name}\n` +
      `CIN: ${company.cin_number || 'N/A'}\n` +
      `PAN: ${company.pan || 'N/A'}\n` +
      `GSTIN: ${company.gstin || 'N/A'}\n` +
      `Date of Incorporation: ${company.incorporation_date || 'N/A'}\n` +
      `Registered Address: ${company.registered_address || 'N/A'}\n` +
      `Sector/Sub-sector: ${company.sector}${company.sub_sector ? ` / ${company.sub_sector}` : ''}\n` +
      `Purpose of Loan: ${company.purpose_of_loan || 'Business expansion and working capital'}`,
  })

  // Section 3: Promoter & Management
  const promoterLines = (promoters || []).map((p, i) =>
    `${i + 1}. ${p.name} (DIN: ${p.din_number || 'N/A'}) — ${(p.shareholding_pct || 0).toFixed(1)}% shareholding, CIBIL: ${p.cibil_score || 'N/A'}`
  ).join('\n') || 'Promoter details not available.'
  sections.push({ sectionNumber: 3, title: 'PROMOTER & MANAGEMENT', content: promoterLines })

  // Section 4: Shareholding Pattern
  sections.push({
    sectionNumber: 4,
    title: 'SHAREHOLDING PATTERN',
    content: 'Shareholding pattern extracted from uploaded documents.',
    tableData: {
      headers: ['Category', 'Shares', '%', 'Pledge %'],
      rows: (promoters || []).map(p => [p.name, '-', `${(p.shareholding_pct || 0).toFixed(1)}%`, '0%']),
    },
  })

  // Section 5: Proposed Facility
  sections.push({
    sectionNumber: 5,
    title: 'PROPOSED FACILITY',
    content: `Loan Type: ${company.loan_type || 'Term Loan'}\n` +
      `Requested Amount: ${formatINR(company.requested_amount || 0)}\n` +
      `Recommended Amount: ${formatINR(scoring?.recommendedAmount || 0)}\n` +
      `Purpose: ${company.purpose_of_loan || 'Business expansion'}\n` +
      `Recommended Interest Rate: ${scoring?.recommendedRate || 'N/A'}% p.a.`,
  })

  // Section 6: Existing Banking Relationships
  sections.push({
    sectionNumber: 6,
    title: 'EXISTING BANKING RELATIONSHIPS',
    content: 'Banking relationship details to be populated from borrowing profile documents.',
  })

  // Section 7: Financial Analysis
  const rev = financials?.revenue || [380, 420, 450]
  const ebitda = financials?.ebitda || [60, 76, 91]
  const pat = financials?.pat || [20, 29, 38]
  sections.push({
    sectionNumber: 7,
    title: 'FINANCIAL ANALYSIS (3-YEAR COMPARATIVE)',
    content: `Revenue Trend: ${rev.map(r => formatINR(r * 100000)).join(' → ')}\n` +
      `EBITDA Trend: ${ebitda.map(r => formatINR(r * 100000)).join(' → ')}\n` +
      `PAT Trend: ${pat.map(r => formatINR(r * 100000)).join(' → ')}\n\n` +
      `Key Ratios:\n` +
      `DSCR: ${financials?.dscr?.toFixed(2) || 'N/A'}x\n` +
      `Interest Coverage: ${financials?.icr?.toFixed(2) || 'N/A'}x\n` +
      `Debt/Equity: ${financials?.debtEquity?.toFixed(2) || 'N/A'}x\n` +
      `Current Ratio: ${financials?.currentRatio?.toFixed(2) || 'N/A'}x\n` +
      `Net Worth: ${formatINR(financials?.netWorth || 0)}`,
    tableData: {
      headers: ['Particulars', 'FY2023', 'FY2024', 'FY2025'],
      rows: [
        ['Revenue', ...rev.map(r => formatINR(r * 100000))],
        ['EBITDA', ...ebitda.map(r => formatINR(r * 100000))],
        ['PAT', ...pat.map(r => formatINR(r * 100000))],
      ],
    },
  })

  // Section 8: ALM
  sections.push({ sectionNumber: 8, title: 'ASSET-LIABILITY MANAGEMENT', content: 'ALM maturity profile to be populated from uploaded ALM documents. Liquidity gap analysis and cumulative gap position will be computed upon data availability.' })

  // Section 9: Portfolio Analysis
  sections.push({ sectionNumber: 9, title: 'PORTFOLIO ANALYSIS', content: 'Portfolio quality metrics will be populated from uploaded portfolio documents including DPD bucket distribution, NPA trends, and provision coverage.' })

  // Section 10: Data Cross-Validation
  const cvFlags = crossValidation?.redFlags || []
  sections.push({
    sectionNumber: 10,
    title: 'DATA CROSS-VALIDATION',
    content: `Data Integrity Score: ${crossValidation?.overallScore || 'N/A'}/100\n\n` +
      `Red Flags (${cvFlags.length}):\n${cvFlags.map((f, i) => `${i + 1}. ${f}`).join('\n') || 'No red flags detected.'}\n\n` +
      `Recommendations:\n${(crossValidation?.recommendations || []).map((r, i) => `${i + 1}. ${r}`).join('\n') || 'No specific recommendations.'}`,
  })

  // Section 11: Secondary Research
  const articles = research?.articles || []
  sections.push({
    sectionNumber: 11,
    title: 'SECONDARY RESEARCH FINDINGS',
    content: `Overall Sentiment: ${(research?.overallSentiment ?? 0) > 0 ? 'Positive' : (research?.overallSentiment ?? 0) < 0 ? 'Negative' : 'Neutral'}\n\n` +
      `Key Findings:\n${articles.slice(0, 5).map((a, i) => `${i + 1}. ${a.title} (${a.category}, sentiment: ${a.sentiment > 0 ? '+' : ''}${a.sentiment.toFixed(1)})`).join('\n') || 'No research findings available.'}\n\n` +
      `Risk Signals:\n${(research?.riskSignals || []).map((r, i) => `${i + 1}. [${r.severity.toUpperCase()}] ${r.type}: ${r.detail}`).join('\n') || 'No risk signals detected.'}`,
  })

  // Section 12: Primary Due Diligence
  const insightLines = (insights || []).map((ins, i) => `${i + 1}. [${ins.type.toUpperCase()}] ${ins.content} (Impact: ${ins.impact}, Severity: ${ins.severity}/5)`).join('\n')
  sections.push({ sectionNumber: 12, title: 'PRIMARY DUE DILIGENCE', content: insightLines || 'No primary due diligence observations recorded.' })

  // Section 13: Five C's Analysis
  sections.push({
    sectionNumber: 13,
    title: "FIVE C's CREDIT ANALYSIS",
    content: `Character: ${scoring?.characterScore?.toFixed(1) || 'N/A'}/20\n` +
      `Capacity: ${scoring?.capacityScore?.toFixed(1) || 'N/A'}/25\n` +
      `Capital: ${scoring?.capitalScore?.toFixed(1) || 'N/A'}/20\n` +
      `Collateral: ${scoring?.collateralScore?.toFixed(1) || 'N/A'}/15\n` +
      `Conditions: ${scoring?.conditionsScore?.toFixed(1) || 'N/A'}/20\n` +
      `\nTotal Score: ${scoring?.overallScore || 'N/A'}/100 (${scoring?.riskRating || 'N/A'})`,
  })

  // Section 14: SHAP Factor Analysis
  const shapPositive = (scoring?.shapValues || []).filter(s => s.direction === 'positive').slice(0, 5)
  const shapNegative = (scoring?.shapValues || []).filter(s => s.direction === 'negative').slice(0, 5)
  sections.push({
    sectionNumber: 14,
    title: 'SHAP FACTOR ANALYSIS',
    content: `Top Positive Contributors:\n${shapPositive.map((s, i) => `${i + 1}. ${s.feature}: +${s.shapContribution.toFixed(1)} pts`).join('\n') || 'N/A'}\n\n` +
      `Top Negative Contributors:\n${shapNegative.map((s, i) => `${i + 1}. ${s.feature}: ${s.shapContribution.toFixed(1)} pts`).join('\n') || 'N/A'}`,
  })

  // Section 15: SWOT
  let swotContent = ''
  try {
    const swotPrompt = `Generate a SWOT analysis for ${company.company_name} in the ${company.sector} sector. Credit score: ${scoring?.overallScore || 50}/100. Return as plain text with sections for Strengths, Weaknesses, Opportunities, Threats with 3-4 bullet points each.`
    swotContent = await generateText(swotPrompt)
  } catch {
    swotContent = `Strengths:\n• Established market presence in ${company.sector}\n• Growing revenues over 3 years\n\nWeaknesses:\n• Elevated debt levels\n• Margin pressure\n\nOpportunities:\n• Sector growth potential\n• Expansion possibilities\n\nThreats:\n• Regulatory changes\n• Market competition`
  }
  sections.push({ sectionNumber: 15, title: 'SWOT ANALYSIS', content: swotContent })

  // Section 16: Risk Assessment
  sections.push({
    sectionNumber: 16,
    title: 'RISK ASSESSMENT & MITIGANTS',
    content: 'Key risks and mitigants identified during the appraisal process.',
    tableData: {
      headers: ['Risk', 'Severity', 'Mitigant'],
      rows: [
        ['Financial Risk', financials?.debtEquity && financials.debtEquity > 2 ? 'High' : 'Medium', 'Monitor quarterly financials and debt covenant compliance'],
        ['Market Risk', 'Medium', 'Diversified revenue base and sector growth outlook'],
        ['Legal Risk', cvFlags.length > 0 ? 'High' : 'Low', 'Regular litigation monitoring and legal compliance review'],
        ['Operational Risk', 'Medium', 'Management strength and capacity utilization monitoring'],
        ['Regulatory Risk', 'Medium', 'Proactive compliance monitoring and regulatory change tracking'],
      ],
    },
  })

  // Section 17: Facility Structure
  sections.push({
    sectionNumber: 17,
    title: 'FACILITY STRUCTURE & PRICING',
    content: `Recommended Loan Amount: ${formatINR(scoring?.recommendedAmount || 0)}\n` +
      `Interest Rate Build-up:\n` +
      `  Base Rate: 10.0%\n` +
      `  Risk Premium (${scoring?.riskRating || 'N/A'}): +${((scoring?.recommendedRate || 10) - 10).toFixed(1)}%\n` +
      `  Total Rate: ${scoring?.recommendedRate || 'N/A'}% p.a.\n\n` +
      `Tenure: ${company.loan_type === 'working_capital' ? '12-24 months' : '48-60 months'}\n` +
      `Processing Fee: 1.0% of sanctioned amount`,
  })

  // Section 18: Conditions Precedent
  sections.push({
    sectionNumber: 18,
    title: 'CONDITIONS PRECEDENT',
    content: `Before disbursement:\n` +
      `1. Submission of original property documents (if collateral backed)\n` +
      `2. Board resolution authorizing borrowing\n` +
      `3. Latest audited financial statements\n` +
      `4. GSTIN verification and compliance certificate\n` +
      `5. No objection certificates from existing lenders`,
  })

  // Section 19: Covenants
  const covenantConditions = scoring?.conditions || ['Quarterly financial reporting', 'Maintain DSCR above 1.25x']
  sections.push({
    sectionNumber: 19,
    title: 'COVENANTS',
    content: `Financial Covenants:\n` +
      `• Minimum DSCR: 1.25x\n` +
      `• Maximum Debt/Equity: ${financials?.debtEquity ? Math.max(financials.debtEquity + 0.5, 2).toFixed(1) : '2.0'}x\n` +
      `• Minimum Current Ratio: 1.20x\n\n` +
      `Reporting Covenants:\n${covenantConditions.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\n` +
      `Negative Covenants:\n` +
      `• No additional borrowing without prior written consent\n` +
      `• No change in management or shareholding pattern exceeding 25% without intimation\n` +
      `• No diversion of funds from stated purpose`,
  })

  // Section 20: Credit Committee Recommendation
  sections.push({
    sectionNumber: 20,
    title: 'CREDIT COMMITTEE RECOMMENDATION',
    content: `Final Recommendation: ${scoring?.recommendation?.toUpperCase() || 'UNDER REVIEW'}\n` +
      `Confidence Level: ${scoring?.overallScore ? (scoring.overallScore > 70 ? 'High' : scoring.overallScore > 50 ? 'Medium' : 'Low') : 'N/A'}\n\n` +
      `Detailed Reasoning:\n${scoring?.explanationText || 'Awaiting complete data for final recommendation.'}\n\n` +
      `This CAM report has been generated by Intelli-Credit AI and is subject to review and approval by the authorized credit committee.\n\n` +
      `Signatures:\n` +
      `_____________________     _____________________     _____________________\n` +
      `Relationship Manager     Credit Analyst           Sanctioning Authority\n` +
      `Date: ${dateStr}`,
  })

  return {
    companyName: company.company_name,
    generatedAt: now.toISOString(),
    sections,
  }
}
