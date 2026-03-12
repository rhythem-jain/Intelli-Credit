import { NextRequest, NextResponse } from 'next/server'
import { calculateCreditScore, ScoreInput } from '@/lib/scoring/optimizedFiveCEngine'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json() as ScoreInput
        const result = calculateCreditScore(body)
        return NextResponse.json({ success: true, data: result })
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: message }, { status: 400 })
    }
}

// Demo scoring endpoint
export async function GET() {
    // Demo input for Bharat Manufacturing
    const demoInput: ScoreInput = {
        cibilScore: 780,
        promoterLitigationCount: 1,
        chequeBouncesInYear: 2,
        mcaComplianceScore: 70,
        newsSentimentScore: 0.15,
        wilfulDefaulter: false,
        revenueCAGR3Y: 23.5,
        dscr: 1.65,
        interestCoverageRatio: 2.8,
        currentRatio: 1.73,
        gstBankMismatchPct: 8.3,
        debtToEquity: 0.96,
        netWorthTrend: 28.8,
        promoterHolding: 76,
        tangibleNetWorth: 75000000,
        returnOnCapitalEmployed: 17.2,
        collateralCoverageRatio: 1.35,
        assetQualityScore: 68,
        existingCharges: 2,
        collateralType: 'plant_machinery',
        sectorOutlookScore: 0.35,
        regulatoryRiskScore: 25,
        capacityUtilization: 0.75,
        managementQualityScore: 72,
        gdpGrowthRate: 6.3,
        requestedAmount: 50000000,
        loanType: 'Working Capital',
    }

    const result = calculateCreditScore(demoInput)
    return NextResponse.json({ success: true, data: result })
}
