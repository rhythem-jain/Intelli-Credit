import { NextRequest, NextResponse } from 'next/server'
import { runAllValidations, CompanyFinancialData } from '@/lib/scoring/optimizedCrossValidator'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json() as CompanyFinancialData
        const results = runAllValidations(body)
        return NextResponse.json({
            success: true,
            data: {
                results,
                summary: {
                    totalChecks: results.length,
                    flagsRaised: results.filter(r => r.riskFlag).length,
                    criticalFlags: results.filter(r => r.riskLevel === 'critical').length,
                    highFlags: results.filter(r => r.riskLevel === 'high').length,
                },
            },
        })
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: message }, { status: 400 })
    }
}

// Demo validation endpoint
export async function GET() {
    const demoData: CompanyFinancialData = {
        gstFilings: [
            { period: 'Jan-2025', turnover: 23500000, itcClaimed: 2100000, itcAvailable2A: 1950000 },
            { period: 'Feb-2025', turnover: 24100000, itcClaimed: 2200000, itcAvailable2A: 2050000 },
            { period: 'Mar-2025', turnover: 22800000, itcClaimed: 2050000, itcAvailable2A: 1900000 },
        ],
        bankStatements: [
            { period: 'Jan-2025', totalCredits: 22000000, totalDebits: 21500000, avgBalance: 3200000, chequeBounces: 1 },
            { period: 'Feb-2025', totalCredits: 23000000, totalDebits: 22800000, avgBalance: 3100000, chequeBounces: 0 },
            { period: 'Mar-2025', totalCredits: 21500000, totalDebits: 21000000, avgBalance: 3300000, chequeBounces: 1 },
        ],
        itrFilings: [
            { assessmentYear: '2024-2025', totalRevenue: 275000000, ebitda: 46750000, pat: 23100000, interestExpense: 7200000 },
        ],
    }

    const results = runAllValidations(demoData)
    return NextResponse.json({ success: true, data: { results, summary: { total: results.length, flagged: results.filter(r => r.riskFlag).length } } })
}
