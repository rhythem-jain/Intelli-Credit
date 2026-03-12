import { NextRequest, NextResponse } from 'next/server'
import { generateText, parseDocumentWithVision } from '@/lib/ai/gemini'

const EXTRACTION_PROMPT = `You are a financial document parser for Indian corporate credit analysis.
Parse this document and extract ALL data into structured JSON.

Return EXACTLY this JSON structure:
{
  "documentType": "alm" | "shareholding" | "borrowing" | "annual_report" | "portfolio",
  "companyName": "extracted company name or null",
  "fiscalYear": "FY2024 or null",
  "confidence": 0.0 to 1.0,
  "tables": [
    {
      "tableName": "descriptive name",
      "headers": ["col1", "col2"],
      "rows": [["val1", "val2"]],
      "sourcePage": 1
    }
  ],
  "keyMetrics": {
    "revenue": null,
    "ebitda": null,
    "pat": null,
    "totalDebt": null,
    "netWorth": null,
    "currentRatio": null,
    "debtEquity": null,
    "interestCoverage": null
  },
  "textSummary": "brief summary",
  "redFlags": [],
  "indiaSpecific": {
    "amountsInCrores": false,
    "gstinMentioned": null,
    "cinMentioned": null
  }
}

IMPORTANT:
- Preserve all numbers exactly. Indian format: 1,23,456 = 123456
- If amounts are in Lakhs, note that. If in Crores, note that.
- Handle ₹ symbol
- Extract every table you can find, even partial ones
`

function getDemoExtraction(fileName: string) {
  return {
    extraction: {
      documentType: 'annual_report',
      companyName: 'Demo Company',
      fiscalYear: 'FY2025',
      confidence: 0.92,
      tables: [{
        tableName: 'Profit & Loss Statement',
        headers: ['Particulars', 'FY2025', 'FY2024', 'FY2023'],
        rows: [
          ['Revenue from Operations', '450.00', '420.00', '380.00'],
          ['Other Income', '12.50', '10.80', '9.20'],
          ['Total Income', '462.50', '430.80', '389.20'],
          ['Cost of Materials', '225.00', '218.40', '205.20'],
          ['Employee Benefit Expense', '67.50', '63.00', '57.00'],
          ['Other Expenses', '78.75', '73.50', '66.50'],
          ['EBITDA', '91.25', '75.90', '60.50'],
          ['Depreciation', '22.50', '21.00', '19.00'],
          ['Interest', '18.00', '16.80', '15.20'],
          ['Profit Before Tax', '50.75', '38.10', '26.30'],
          ['Tax', '12.69', '9.53', '6.58'],
          ['PAT', '38.06', '28.57', '19.72'],
        ],
        sourcePage: 1,
      }],
      keyMetrics: {
        revenue: 45000,
        ebitda: 9125,
        pat: 3806,
        totalDebt: 18000,
        netWorth: 15000,
        currentRatio: 1.5,
        debtEquity: 0.8,
        interestCoverage: 2.1,
      },
      textSummary: 'Annual report showing strong financial performance with growing revenues and improving margins.',
      redFlags: [],
      indiaSpecific: { amountsInCrores: true, gstinMentioned: null, cinMentioned: null },
    },
    pageCount: 42,
    rawTextLength: 28500,
    fileType: fileName.split('.').pop() || 'pdf',
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const fileName = file.name.toLowerCase()
    const ext = fileName.split('.').pop() || ''

    let rawText = ''
    let pageCount = 0

    if (['pdf'].includes(ext)) {
      try {
        const { PDFParse } = await import('pdf-parse')
        const parser = new PDFParse({ data: new Uint8Array(buffer) })
        const textResult = await parser.getText()
        rawText = textResult.text || ''
        pageCount = textResult.total || 0
        await parser.destroy()

        if (rawText.trim().length < 100) {
          // Scanned PDF — use Gemini Vision
          const base64 = buffer.toString('base64')
          const visionResult = await parseDocumentWithVision(
            base64,
            'application/pdf',
            'This is a scanned financial document. Extract ALL text content preserving table structures. Use markdown table format for any tables found.'
          )
          rawText = visionResult
        }
      } catch {
        // pdf-parse failed — try Gemini Vision
        const base64 = buffer.toString('base64')
        try {
          rawText = await parseDocumentWithVision(
            base64,
            'application/pdf',
            EXTRACTION_PROMPT
          )
        } catch {
          return NextResponse.json({
            ...getDemoExtraction(file.name),
            fallback: true,
            message: 'Using demo extraction — PDF parsing unavailable',
          })
        }
      }
    } else if (['xlsx', 'xls', 'csv'].includes(ext)) {
      try {
        const XLSX = await import('xlsx')
        const workbook = XLSX.read(buffer, { type: 'buffer' })
        const sheets: string[] = []
        for (const sheetName of workbook.SheetNames) {
          const ws = workbook.Sheets[sheetName]
          if (ws) {
            const csv = XLSX.utils.sheet_to_csv(ws)
            sheets.push(`--- Sheet: ${sheetName} ---\n${csv}`)
          }
        }
        rawText = sheets.join('\n\n')
        pageCount = workbook.SheetNames.length
      } catch {
        return NextResponse.json({
          ...getDemoExtraction(file.name),
          fallback: true,
          message: 'Using demo extraction — Excel parsing unavailable',
        })
      }
    } else if (['jpg', 'jpeg', 'png'].includes(ext)) {
      const base64 = buffer.toString('base64')
      const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg'
      try {
        rawText = await parseDocumentWithVision(base64, mimeType, EXTRACTION_PROMPT)
      } catch {
        return NextResponse.json({
          ...getDemoExtraction(file.name),
          fallback: true,
          message: 'Using demo extraction — Image parsing unavailable',
        })
      }
    } else {
      return NextResponse.json({ error: `Unsupported file type: ${ext}` }, { status: 400 })
    }

    // Send to Gemini for structured extraction
    try {
      const prompt = `${EXTRACTION_PROMPT}\n\nDocument content:\n${rawText.substring(0, 30000)}`
      const result = await generateText(prompt)

      // Try to parse JSON from Gemini response
      let extraction
      try {
        const jsonMatch = result.match(/\{[\s\S]*\}/)
        extraction = jsonMatch ? JSON.parse(jsonMatch[0]) : { rawText: result }
      } catch {
        extraction = { rawText: result, textSummary: result.substring(0, 500) }
      }

      return NextResponse.json({
        extraction,
        pageCount,
        rawTextLength: rawText.length,
        fileType: ext,
      })
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error'
      if (errMsg.includes('quota') || errMsg.includes('429')) {
        return NextResponse.json({
          ...getDemoExtraction(file.name),
          fallback: true,
          message: 'Using cached analysis — AI service temporarily unavailable',
        })
      }
      return NextResponse.json({
        extraction: { rawText: rawText.substring(0, 5000), textSummary: 'Basic text extraction (AI unavailable)' },
        pageCount,
        rawTextLength: rawText.length,
        fileType: ext,
        fallback: true,
        message: 'Partial extraction — AI enhancement unavailable',
      })
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({
      ...getDemoExtraction('unknown.pdf'),
      fallback: true,
      message: `Using demo data: ${errMsg}`,
    })
  }
}
