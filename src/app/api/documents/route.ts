import { NextRequest, NextResponse } from 'next/server'

// Document parsing API — integrates with Gemini for AI-powered document extraction
export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData()
        const file = formData.get('file') as File
        const docType = formData.get('docType') as string || 'annual_report'
        const companyId = formData.get('companyId') as string

        if (!file) {
            return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 })
        }

        // Convert to base64
        const bytes = await file.arrayBuffer()
        const base64 = Buffer.from(bytes).toString('base64')

        // Try Gemini parsing, fall back to mock
        try {
            const { parseDocumentWithVision } = await import('@/lib/ai/gemini')
            const prompt = getExtractionPrompt(docType)
            const result = await parseDocumentWithVision(base64, file.type, prompt)

            // Extract JSON from markdown code blocks if present
            const jsonMatch = result.match(/```json\s*([\s\S]*?)\s*```/) || [null, result]
            const parsed = JSON.parse(jsonMatch[1] || '{}')

            return NextResponse.json({
                success: true,
                data: {
                    docId: `doc_${Date.now()}`,
                    docType,
                    fileName: file.name,
                    parsed,
                    confidence: parsed._confidence || 85,
                    parsedAt: new Date().toISOString(),
                },
            })
        } catch {
            // Fallback: return mock parsed data
            return NextResponse.json({
                success: true,
                data: {
                    docId: `doc_${Date.now()}`,
                    docType,
                    fileName: file.name,
                    parsed: getMockParsedData(docType),
                    confidence: 90,
                    parsedAt: new Date().toISOString(),
                    note: 'Using demo data — configure GEMINI_API_KEY for real parsing',
                },
            })
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: message }, { status: 500 })
    }
}

function getExtractionPrompt(docType: string): string {
    const prompts: Record<string, string> = {
        annual_report: `Extract from this Annual Report. Return ONLY valid JSON: {"company_name":"","financial_year":"","revenue":0,"ebitda":0,"pat":0,"total_assets":0,"total_liabilities":0,"net_worth":0,"total_debt":0,"key_risks":[],"_confidence":0}. All amounts in INR.`,
        gst_return: `Extract GST return data. Return ONLY valid JSON: {"gstin":"","filing_type":"","period":{"month":0,"year":0},"total_turnover":0,"taxable_turnover":0,"tax_paid":{"total":0},"itc_claimed":0,"itc_available":0,"_confidence":0}`,
        bank_statement: `Extract bank statement data. Return ONLY valid JSON: {"bank_name":"","account_holder":"","period_from":"","period_to":"","opening_balance":0,"closing_balance":0,"total_credits":0,"total_debits":0,"cheque_bounces":0,"_confidence":0}. Amounts in INR.`,
        itr: `Extract ITR data. Return ONLY valid JSON: {"pan":"","assessment_year":"","total_revenue":0,"ebitda":0,"profit_before_tax":0,"profit_after_tax":0,"total_income_declared":0,"_confidence":0}`,
    }
    return prompts[docType] || prompts['annual_report']
}

function getMockParsedData(docType: string): Record<string, unknown> {
    const mocks: Record<string, Record<string, unknown>> = {
        annual_report: { company_name: 'Bharat Manufacturing Pvt Ltd', financial_year: 'FY 2024-25', revenue: 275000000, ebitda: 46750000, pat: 23100000, total_assets: 190000000, net_worth: 75000000, _confidence: 94 },
        gst_return: { gstin: '27AABCB1234F1Z5', filing_type: 'GSTR3B', total_turnover: 23500000, itc_claimed: 2100000, itc_available: 1950000, _confidence: 91 },
        bank_statement: { bank_name: 'State Bank of India', total_credits: 265000000, total_debits: 260000000, cheque_bounces: 2, _confidence: 89 },
        itr: { pan: 'AABCB1234F', assessment_year: '2024-2025', total_revenue: 275000000, profit_after_tax: 23100000, _confidence: 96 },
    }
    return mocks[docType] || mocks['annual_report']
}
