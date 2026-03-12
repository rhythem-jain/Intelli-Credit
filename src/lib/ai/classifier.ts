import { generateText } from '@/lib/ai/gemini'

export interface ClassificationResult {
  category: 'alm' | 'shareholding' | 'borrowing' | 'annual_report' | 'portfolio'
  confidence: number
  reasoning: string
  suggestedName: string
}

export async function classifyDocument(fileName: string, textPreview: string): Promise<ClassificationResult> {
  try {
    const prompt = `Classify this Indian financial document into exactly ONE category:
- alm: Asset-Liability Management, maturity profiles, ALM statements
- shareholding: Shareholding patterns, promoter holdings, investor breakdown
- borrowing: Borrowing profiles, bank facilities, sanction letters, fund/non-fund based limits
- annual_report: P&L statements, Balance Sheets, Cash Flow statements, Director's Reports, financial statements
- portfolio: Portfolio cuts, loan book data, NPA data, DPD buckets, performance data

File name: ${fileName}
First 2000 characters: ${textPreview.substring(0, 2000)}

Return JSON: { "category": "...", "confidence": 0.0-1.0, "reasoning": "...", "suggestedName": "..." }`

    const result = await generateText(prompt)
    const jsonMatch = result.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        category: parsed.category || 'annual_report',
        confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5)),
        reasoning: parsed.reasoning || 'Classified by AI',
        suggestedName: parsed.suggestedName || fileName,
      }
    }
    return fallbackClassify(fileName)
  } catch {
    return fallbackClassify(fileName)
  }
}

function fallbackClassify(fileName: string): ClassificationResult {
  const lower = fileName.toLowerCase()
  if (lower.includes('alm') || lower.includes('maturity') || lower.includes('liability')) {
    return { category: 'alm', confidence: 0.7, reasoning: 'Matched from filename keywords', suggestedName: fileName }
  }
  if (lower.includes('sharehold') || lower.includes('promoter') || lower.includes('holding')) {
    return { category: 'shareholding', confidence: 0.7, reasoning: 'Matched from filename keywords', suggestedName: fileName }
  }
  if (lower.includes('borrow') || lower.includes('sanction') || lower.includes('facility') || lower.includes('bank')) {
    return { category: 'borrowing', confidence: 0.7, reasoning: 'Matched from filename keywords', suggestedName: fileName }
  }
  if (lower.includes('portfolio') || lower.includes('npa') || lower.includes('dpd') || lower.includes('loan book')) {
    return { category: 'portfolio', confidence: 0.7, reasoning: 'Matched from filename keywords', suggestedName: fileName }
  }
  return { category: 'annual_report', confidence: 0.5, reasoning: 'Default classification — could not determine type', suggestedName: fileName }
}
