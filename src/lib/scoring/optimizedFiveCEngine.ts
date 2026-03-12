// src/lib/scoring/optimizedFiveCEngine.ts
// Production-grade 5C scoring with SHAP-like feature attribution
// From OPTIMIZED ARCHITECTURE.md

export interface ScoreInput {
    cibilScore: number | null
    promoterLitigationCount: number
    chequeBouncesInYear: number
    mcaComplianceScore: number
    newsSentimentScore: number
    wilfulDefaulter: boolean
    revenueCAGR3Y: number
    dscr: number
    interestCoverageRatio: number
    currentRatio: number
    gstBankMismatchPct: number
    debtToEquity: number
    netWorthTrend: number
    promoterHolding: number
    tangibleNetWorth: number
    returnOnCapitalEmployed: number
    collateralCoverageRatio: number
    assetQualityScore: number
    existingCharges: number
    collateralType: 'property' | 'plant_machinery' | 'receivables' | 'stock' | 'unsecured'
    sectorOutlookScore: number
    regulatoryRiskScore: number
    capacityUtilization: number | null
    managementQualityScore: number | null
    gdpGrowthRate: number
    requestedAmount: number
    loanType: string
}

export interface ScoreOutput {
    character: { score: number; weight: number; breakdown: FactorScore[] }
    capacity: { score: number; weight: number; breakdown: FactorScore[] }
    capital: { score: number; weight: number; breakdown: FactorScore[] }
    collateral: { score: number; weight: number; breakdown: FactorScore[] }
    conditions: { score: number; weight: number; breakdown: FactorScore[] }
    compositeScore: number
    researchAdjustment: number
    qualitativeAdjustment: number
    finalScore: number
    decision: 'approve' | 'refer' | 'reject'
    suggestedAmount: number
    suggestedRate: number
    riskPremium: number
    topStrengths: FactorScore[]
    topRisks: FactorScore[]
    shapValues: SHAPValue[]
    explanation: string
    detailedExplanation: string[]
}

interface FactorScore {
    name: string
    displayName: string
    rawValue: number | string
    normalizedScore: number
    weight: number
    weightedContribution: number
    impact: 'positive' | 'negative' | 'neutral'
}

interface SHAPValue {
    feature: string
    value: number
    absValue: number
    direction: 'positive' | 'negative'
}

// Normalization functions
function sigmoid(x: number, midpoint: number, steepness: number = 1): number {
    return 100 / (1 + Math.exp(-steepness * (x - midpoint)))
}

function linearClamp(value: number, min: number, max: number): number {
    return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))
}

function inverseClamp(value: number, min: number, max: number): number {
    return 100 - linearClamp(value, min, max)
}

function formatINR(n: number): string {
    if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`
    if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`
    return `₹${n.toLocaleString('en-IN')}`
}

function round2(n: number): number {
    return Math.round(n * 100) / 100
}

export function calculateCreditScore(input: ScoreInput): ScoreOutput {
    // ── CHARACTER (20%) ──
    const characterFactors: FactorScore[] = [
        { name: 'cibil', displayName: 'CIBIL Commercial Score', rawValue: input.cibilScore ?? 'N/A', normalizedScore: input.cibilScore ? linearClamp(input.cibilScore, 300, 900) : 40, weight: 0.30, weightedContribution: 0, impact: 'neutral' },
        { name: 'litigation', displayName: 'Litigation History', rawValue: input.promoterLitigationCount, normalizedScore: inverseClamp(input.promoterLitigationCount, 0, 10), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'cheque_discipline', displayName: 'Cheque/EMI Discipline', rawValue: input.chequeBouncesInYear, normalizedScore: inverseClamp(input.chequeBouncesInYear, 0, 12), weight: 0.15, weightedContribution: 0, impact: 'neutral' },
        { name: 'compliance', displayName: 'MCA Compliance History', rawValue: input.mcaComplianceScore, normalizedScore: input.mcaComplianceScore, weight: 0.15, weightedContribution: 0, impact: 'neutral' },
        { name: 'reputation', displayName: 'News/Market Reputation', rawValue: input.newsSentimentScore.toFixed(2), normalizedScore: linearClamp(input.newsSentimentScore, -1, 1), weight: 0.10, weightedContribution: 0, impact: 'neutral' },
        { name: 'wilful_default', displayName: 'Wilful Defaulter Status', rawValue: input.wilfulDefaulter ? 'YES' : 'NO', normalizedScore: input.wilfulDefaulter ? 0 : 100, weight: 0.10, weightedContribution: 0, impact: 'neutral' },
    ]

    // ── CAPACITY (25%) ──
    const capacityFactors: FactorScore[] = [
        { name: 'revenue_growth', displayName: 'Revenue Growth (3Y CAGR)', rawValue: `${input.revenueCAGR3Y.toFixed(1)}%`, normalizedScore: sigmoid(input.revenueCAGR3Y, 15, 0.15), weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'dscr', displayName: 'DSCR (Debt Service Coverage)', rawValue: input.dscr.toFixed(2), normalizedScore: sigmoid(input.dscr, 1.5, 2), weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'icr', displayName: 'Interest Coverage Ratio', rawValue: input.interestCoverageRatio.toFixed(2), normalizedScore: sigmoid(input.interestCoverageRatio, 2.5, 1), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'current_ratio', displayName: 'Current Ratio', rawValue: input.currentRatio.toFixed(2), normalizedScore: input.currentRatio >= 1.2 && input.currentRatio <= 3.0 ? sigmoid(input.currentRatio, 1.5, 3) : Math.max(0, 50 - Math.abs(input.currentRatio - 2) * 20), weight: 0.15, weightedContribution: 0, impact: 'neutral' },
        { name: 'gst_validation', displayName: 'GST-Bank Data Consistency', rawValue: `${input.gstBankMismatchPct.toFixed(1)}% mismatch`, normalizedScore: inverseClamp(input.gstBankMismatchPct, 0, 30), weight: 0.15, weightedContribution: 0, impact: 'neutral' },
    ]

    // ── CAPITAL (20%) ──
    const capitalFactors: FactorScore[] = [
        { name: 'debt_equity', displayName: 'Debt-to-Equity Ratio', rawValue: input.debtToEquity.toFixed(2), normalizedScore: inverseClamp(input.debtToEquity, 0, 4), weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'networth_trend', displayName: 'Net Worth Growth Trend', rawValue: `${input.netWorthTrend.toFixed(1)}%`, normalizedScore: sigmoid(input.netWorthTrend, 10, 0.2), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'promoter_holding', displayName: 'Promoter Skin-in-Game', rawValue: `${input.promoterHolding.toFixed(1)}%`, normalizedScore: sigmoid(input.promoterHolding, 40, 0.1), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'tangible_networth', displayName: 'Tangible Net Worth', rawValue: formatINR(input.tangibleNetWorth), normalizedScore: sigmoid(input.tangibleNetWorth / input.requestedAmount, 1.5, 2), weight: 0.15, weightedContribution: 0, impact: 'neutral' },
        { name: 'roce', displayName: 'Return on Capital Employed', rawValue: `${input.returnOnCapitalEmployed.toFixed(1)}%`, normalizedScore: sigmoid(input.returnOnCapitalEmployed, 12, 0.2), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
    ]

    // ── COLLATERAL (15%) ──
    const collateralFactors: FactorScore[] = [
        { name: 'coverage_ratio', displayName: 'Collateral Coverage Ratio', rawValue: `${input.collateralCoverageRatio.toFixed(2)}x`, normalizedScore: sigmoid(input.collateralCoverageRatio, 1.25, 3), weight: 0.35, weightedContribution: 0, impact: 'neutral' },
        { name: 'asset_quality', displayName: 'Asset Quality Score', rawValue: input.assetQualityScore, normalizedScore: input.assetQualityScore, weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'existing_charges', displayName: 'Existing Encumbrances', rawValue: input.existingCharges, normalizedScore: inverseClamp(input.existingCharges, 0, 5), weight: 0.15, weightedContribution: 0, impact: 'neutral' },
        { name: 'collateral_type', displayName: 'Collateral Type', rawValue: input.collateralType, normalizedScore: ({ property: 90, plant_machinery: 70, receivables: 50, stock: 40, unsecured: 10 })[input.collateralType], weight: 0.25, weightedContribution: 0, impact: 'neutral' },
    ]

    // ── CONDITIONS (20%) ──
    const conditionsFactors: FactorScore[] = [
        { name: 'sector_outlook', displayName: 'Sector Outlook', rawValue: input.sectorOutlookScore.toFixed(2), normalizedScore: linearClamp(input.sectorOutlookScore, -1, 1), weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'regulatory_risk', displayName: 'Regulatory Risk', rawValue: input.regulatoryRiskScore, normalizedScore: inverseClamp(input.regulatoryRiskScore, 0, 100), weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'capacity_util', displayName: 'Capacity Utilization', rawValue: input.capacityUtilization !== null ? `${(input.capacityUtilization * 100).toFixed(0)}%` : 'N/A', normalizedScore: input.capacityUtilization !== null ? sigmoid(input.capacityUtilization * 100, 60, 0.08) : 50, weight: 0.25, weightedContribution: 0, impact: 'neutral' },
        { name: 'mgmt_quality', displayName: 'Management Quality', rawValue: input.managementQualityScore ?? 'N/A', normalizedScore: input.managementQualityScore ?? 50, weight: 0.20, weightedContribution: 0, impact: 'neutral' },
        { name: 'macro', displayName: 'Macroeconomic Environment', rawValue: `GDP ${input.gdpGrowthRate}%`, normalizedScore: sigmoid(input.gdpGrowthRate, 5, 0.5), weight: 0.10, weightedContribution: 0, impact: 'neutral' },
    ]

    // ── CALCULATE WEIGHTED SCORES ──
    function computeCategory(factors: FactorScore[]): { score: number; breakdown: FactorScore[] } {
        let score = 0
        for (const f of factors) {
            f.weightedContribution = round2(f.normalizedScore * f.weight)
            f.impact = f.normalizedScore >= 60 ? 'positive' : f.normalizedScore >= 40 ? 'neutral' : 'negative'
            score += f.weightedContribution
        }
        return { score: round2(score), breakdown: factors }
    }

    const character = computeCategory(characterFactors)
    const capacity = computeCategory(capacityFactors)
    const capital = computeCategory(capitalFactors)
    const collateral = computeCategory(collateralFactors)
    const conditions = computeCategory(conditionsFactors)

    const CATEGORY_WEIGHTS = { character: 0.20, capacity: 0.25, capital: 0.20, collateral: 0.15, conditions: 0.20 }

    const compositeScore = round2(
        character.score * CATEGORY_WEIGHTS.character +
        capacity.score * CATEGORY_WEIGHTS.capacity +
        capital.score * CATEGORY_WEIGHTS.capital +
        collateral.score * CATEGORY_WEIGHTS.collateral +
        conditions.score * CATEGORY_WEIGHTS.conditions
    )

    // Wilful defaulter → instant reject
    if (input.wilfulDefaulter) {
        return {
            character: { score: character.score, weight: CATEGORY_WEIGHTS.character, breakdown: character.breakdown },
            capacity: { score: capacity.score, weight: CATEGORY_WEIGHTS.capacity, breakdown: capacity.breakdown },
            capital: { score: capital.score, weight: CATEGORY_WEIGHTS.capital, breakdown: capital.breakdown },
            collateral: { score: collateral.score, weight: CATEGORY_WEIGHTS.collateral, breakdown: collateral.breakdown },
            conditions: { score: conditions.score, weight: CATEGORY_WEIGHTS.conditions, breakdown: conditions.breakdown },
            compositeScore: 0, researchAdjustment: 0, qualitativeAdjustment: 0, finalScore: 0,
            decision: 'reject', suggestedAmount: 0, suggestedRate: 0, riskPremium: 0,
            topStrengths: [], topRisks: [], shapValues: [],
            explanation: 'AUTOMATIC REJECTION: Wilful Defaulter as per RBI guidelines.',
            detailedExplanation: ['AUTOMATIC REJECTION: Wilful Defaulter as per RBI guidelines.'],
        }
    }

    // Adjustments
    let researchAdj = input.newsSentimentScore * 5 - Math.min(10, input.promoterLitigationCount * 2)
    researchAdj = round2(Math.max(-15, Math.min(10, researchAdj)))

    let qualitativeAdj = 0
    if (input.capacityUtilization !== null) {
        if (input.capacityUtilization < 0.4) qualitativeAdj -= 8
        else if (input.capacityUtilization < 0.6) qualitativeAdj -= 3
        else if (input.capacityUtilization > 0.8) qualitativeAdj += 3
    }
    if (input.managementQualityScore !== null) {
        if (input.managementQualityScore < 30) qualitativeAdj -= 5
        else if (input.managementQualityScore < 50) qualitativeAdj -= 2
        else if (input.managementQualityScore > 80) qualitativeAdj += 3
    }
    qualitativeAdj = round2(Math.max(-15, Math.min(8, qualitativeAdj)))

    const finalScore = round2(Math.max(0, Math.min(100, compositeScore + researchAdj + qualitativeAdj)))

    // SHAP-like attribution
    const allFactors = [
        ...characterFactors.map(f => ({ ...f, category: 'Character' })),
        ...capacityFactors.map(f => ({ ...f, category: 'Capacity' })),
        ...capitalFactors.map(f => ({ ...f, category: 'Capital' })),
        ...collateralFactors.map(f => ({ ...f, category: 'Collateral' })),
        ...conditionsFactors.map(f => ({ ...f, category: 'Conditions' })),
    ]
    const categoryWeightMap: Record<string, number> = { Character: 0.20, Capacity: 0.25, Capital: 0.20, Collateral: 0.15, Conditions: 0.20 }

    const shapValues: SHAPValue[] = allFactors.map(f => {
        const catWeight = categoryWeightMap[f.category] || 0.20
        const contribution = (f.normalizedScore - 50) * f.weight * catWeight
        return { feature: `${f.category}: ${f.displayName}`, value: round2(contribution), absValue: round2(Math.abs(contribution)), direction: contribution >= 0 ? 'positive' as const : 'negative' as const }
    }).sort((a, b) => b.absValue - a.absValue)

    // Decision + loan sizing
    const BASE_RATE = 9.0
    let decision: 'approve' | 'refer' | 'reject'
    let suggestedAmount: number
    let riskPremium: number

    if (finalScore >= 75) {
        decision = 'approve'; suggestedAmount = input.requestedAmount; riskPremium = round2(1.0 + ((100 - finalScore) / 25) * 2)
    } else if (finalScore >= 55) {
        decision = 'refer'; const haircut = (75 - finalScore) / 100; suggestedAmount = round2(input.requestedAmount * (1 - haircut)); riskPremium = round2(2.5 + ((75 - finalScore) / 20) * 3)
    } else {
        decision = 'reject'; suggestedAmount = 0; riskPremium = 0
    }
    const suggestedRate = decision !== 'reject' ? round2(BASE_RATE + riskPremium) : 0

    const topStrengths = allFactors.filter(f => f.normalizedScore >= 65).sort((a, b) => b.weightedContribution - a.weightedContribution).slice(0, 5)
    // Always show risks: prefer factors with score < 45, fallback to bottom-5 by normalised score
    const belowThreshold = allFactors.filter(f => f.normalizedScore < 45).sort((a, b) => a.normalizedScore - b.normalizedScore)
    const topRisks = (belowThreshold.length >= 3 ? belowThreshold : allFactors.slice().sort((a, b) => a.normalizedScore - b.normalizedScore)).slice(0, 5)

    const decisionText = { approve: `APPROVED at ${formatINR(suggestedAmount)} with ${suggestedRate}% interest rate.`, refer: `REFERRED TO CREDIT COMMITTEE. Suggested limit: ${formatINR(suggestedAmount)} at ${suggestedRate}%.`, reject: `REJECTED. Application does not meet minimum credit standards.` }

    const explanation = `${decisionText[decision]} Final Score: ${finalScore}/100. ` +
        (topStrengths.length > 0 ? `Key strengths: ${topStrengths.map(f => f.displayName).join(', ')}. ` : '') +
        (topRisks.length > 0 ? `Key concerns: ${topRisks.map(f => `${f.displayName} (${f.rawValue})`).join(', ')}.` : '')

    return {
        character: { score: character.score, weight: CATEGORY_WEIGHTS.character, breakdown: character.breakdown },
        capacity: { score: capacity.score, weight: CATEGORY_WEIGHTS.capacity, breakdown: capacity.breakdown },
        capital: { score: capital.score, weight: CATEGORY_WEIGHTS.capital, breakdown: capital.breakdown },
        collateral: { score: collateral.score, weight: CATEGORY_WEIGHTS.collateral, breakdown: collateral.breakdown },
        conditions: { score: conditions.score, weight: CATEGORY_WEIGHTS.conditions, breakdown: conditions.breakdown },
        compositeScore, researchAdjustment: researchAdj, qualitativeAdjustment: qualitativeAdj, finalScore,
        decision, suggestedAmount, suggestedRate, riskPremium, topStrengths, topRisks, shapValues, explanation,
        detailedExplanation: [
            `Credit Decision: ${decision.toUpperCase()}`,
            `Composite: ${compositeScore}/100 (Ch: ${character.score}, Ca: ${capacity.score}, Cap: ${capital.score}, Col: ${collateral.score}, Con: ${conditions.score})`,
            `Research Adj: ${researchAdj >= 0 ? '+' : ''}${researchAdj} | Qualitative Adj: ${qualitativeAdj >= 0 ? '+' : ''}${qualitativeAdj}`,
            `Final Score: ${finalScore}/100`,
            ...topStrengths.map(f => `✅ ${f.displayName}: ${f.rawValue} (${f.normalizedScore.toFixed(0)}/100)`),
            ...topRisks.map(f => `⚠️ ${f.displayName}: ${f.rawValue} (${f.normalizedScore.toFixed(0)}/100)`),
        ],
    }
}
