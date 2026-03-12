// ===== 5C Credit Scoring Engine v2 with SHAP Explainability =====

export interface CreditFactors {
  // CHARACTER (5 factors)
  promoterVintageYears: number
  cibilScore: number
  litigationCount: number
  regulatoryFlags: number
  managementQualityScore: number

  // CAPACITY (7 factors)
  dscr: number
  interestCoverageRatio: number
  revenueGrowth3YCAGR: number
  operatingMargin: number
  netProfitMargin: number
  workingCapitalDays: number
  capacityUtilization: number

  // CAPITAL (5 factors)
  debtEquityRatio: number
  totalOutsideLiabilitiesToTNW: number
  tangibleNetWorth: number
  netWorthGrowthYoY: number
  returnOnEquity: number

  // COLLATERAL (4 factors)
  collateralCoverageRatio: number
  assetQualityNPAPct: number
  fixedAssetToTotalAsset: number
  collateralTypeScore: number

  // CONDITIONS (6 factors)
  sectorOutlookScore: number
  macroGDPGrowth: number
  regulatoryRiskScore: number
  crossValidationIntegrity: number
  secondaryResearchSentiment: number
  primaryInsightAdjustment: number
}

export interface ShapValue {
  feature: string
  category: 'character' | 'capacity' | 'capital' | 'collateral' | 'conditions'
  rawValue: number
  normalizedScore: number
  shapContribution: number
  direction: 'positive' | 'negative'
  explanation: string
}

export interface ScoreResult {
  overallScore: number
  characterScore: number
  capacityScore: number
  capitalScore: number
  collateralScore: number
  conditionsScore: number
  riskRating: string
  recommendation: 'approve' | 'approve_with_conditions' | 'reject'
  recommendedAmount: number
  recommendedRate: number
  conditions: string[]
  shapValues: ShapValue[]
  explanationText: string
}

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))

// Factor normalization functions
const normalizers: Record<string, (v: number) => number> = {
  promoterVintageYears: (v) => clamp(v / 25),
  cibilScore: (v) => clamp((v - 300) / 600),
  litigationCount: (v) => v === 0 ? 1 : v <= 2 ? 0.7 : v <= 5 ? 0.4 : 0.1,
  regulatoryFlags: (v) => clamp(1 - v / 5),
  managementQualityScore: (v) => clamp(v / 10),

  dscr: (v) => v < 1 ? 0 : v < 1.5 ? 0.3 + (v - 1) * 0.6 : v < 2.5 ? 0.6 + (v - 1.5) * 0.3 : clamp(0.9 + (v - 2.5) * 0.04),
  interestCoverageRatio: (v) => v < 1 ? 0 : clamp((v - 1) / 4),
  revenueGrowth3YCAGR: (v) => clamp((v + 0.1) / 0.5),
  operatingMargin: (v) => clamp((v + 0.05) / 0.35),
  netProfitMargin: (v) => clamp((v + 0.02) / 0.22),
  workingCapitalDays: (v) => clamp(1 - v / 180),
  capacityUtilization: (v) => clamp(v),

  debtEquityRatio: (v) => v < 0.5 ? 1 : v < 1.5 ? 0.8 - (v - 0.5) * 0.2 : v < 3 ? 0.6 - (v - 1.5) * 0.2 : 0.1,
  totalOutsideLiabilitiesToTNW: (v) => v < 1 ? 1 : v < 2 ? 0.7 : v < 4 ? 0.4 : 0.1,
  tangibleNetWorth: (v) => clamp(v / 500), // in crores
  netWorthGrowthYoY: (v) => clamp((v + 0.1) / 0.4),
  returnOnEquity: (v) => clamp((v + 0.05) / 0.3),

  collateralCoverageRatio: (v) => v < 1 ? clamp(v * 0.5) : v < 2 ? 0.5 + (v - 1) * 0.3 : clamp(0.8 + (v - 2) * 0.07),
  assetQualityNPAPct: (v) => clamp(1 - v * 5),
  fixedAssetToTotalAsset: (v) => clamp(v * 1.5),
  collateralTypeScore: (v) => clamp(v / 5),

  sectorOutlookScore: (v) => clamp(v / 5),
  macroGDPGrowth: (v) => clamp(v / 10),
  regulatoryRiskScore: (v) => clamp(v / 5),
  crossValidationIntegrity: (v) => clamp(v / 100),
  secondaryResearchSentiment: (v) => clamp((v + 1) / 2),
  primaryInsightAdjustment: (v) => clamp((v + 1) / 2),
}

// Factor weights within categories
const factorWeights: Record<string, Record<string, number>> = {
  character: {
    promoterVintageYears: 0.15,
    cibilScore: 0.30,
    litigationCount: 0.25,
    regulatoryFlags: 0.15,
    managementQualityScore: 0.15,
  },
  capacity: {
    dscr: 0.20,
    interestCoverageRatio: 0.18,
    revenueGrowth3YCAGR: 0.15,
    operatingMargin: 0.15,
    netProfitMargin: 0.12,
    workingCapitalDays: 0.10,
    capacityUtilization: 0.10,
  },
  capital: {
    debtEquityRatio: 0.30,
    totalOutsideLiabilitiesToTNW: 0.20,
    tangibleNetWorth: 0.20,
    netWorthGrowthYoY: 0.15,
    returnOnEquity: 0.15,
  },
  collateral: {
    collateralCoverageRatio: 0.35,
    assetQualityNPAPct: 0.30,
    fixedAssetToTotalAsset: 0.15,
    collateralTypeScore: 0.20,
  },
  conditions: {
    sectorOutlookScore: 0.20,
    macroGDPGrowth: 0.10,
    regulatoryRiskScore: 0.15,
    crossValidationIntegrity: 0.25,
    secondaryResearchSentiment: 0.15,
    primaryInsightAdjustment: 0.15,
  },
}

const categoryWeights: Record<string, { weight: number; maxScore: number }> = {
  character: { weight: 0.20, maxScore: 20 },
  capacity: { weight: 0.25, maxScore: 25 },
  capital: { weight: 0.20, maxScore: 20 },
  collateral: { weight: 0.15, maxScore: 15 },
  conditions: { weight: 0.20, maxScore: 20 },
}

function getRiskRating(score: number): string {
  if (score >= 90) return 'AAA'
  if (score >= 80) return 'AA'
  if (score >= 70) return 'A'
  if (score >= 60) return 'BBB'
  if (score >= 50) return 'BB'
  if (score >= 40) return 'B'
  if (score >= 25) return 'C'
  return 'D'
}

function getRiskPremium(rating: string): number {
  const premiums: Record<string, number> = {
    AAA: 0.5, AA: 1.0, A: 1.5, BBB: 2.5, BB: 4.0, B: 6.0, C: 8.0, D: 8.0,
  }
  return premiums[rating] || 4.0
}

function getFeatureLabel(feature: string): string {
  const labels: Record<string, string> = {
    promoterVintageYears: 'Promoter Vintage',
    cibilScore: 'CIBIL Score',
    litigationCount: 'Active Litigations',
    regulatoryFlags: 'Regulatory Flags',
    managementQualityScore: 'Management Quality',
    dscr: 'DSCR',
    interestCoverageRatio: 'Interest Coverage',
    revenueGrowth3YCAGR: 'Revenue Growth (3Y CAGR)',
    operatingMargin: 'Operating Margin',
    netProfitMargin: 'Net Profit Margin',
    workingCapitalDays: 'Working Capital Days',
    capacityUtilization: 'Capacity Utilization',
    debtEquityRatio: 'Debt/Equity Ratio',
    totalOutsideLiabilitiesToTNW: 'TOL/TNW',
    tangibleNetWorth: 'Tangible Net Worth',
    netWorthGrowthYoY: 'Net Worth Growth YoY',
    returnOnEquity: 'Return on Equity',
    collateralCoverageRatio: 'Collateral Coverage',
    assetQualityNPAPct: 'NPA %',
    fixedAssetToTotalAsset: 'Fixed Asset Ratio',
    collateralTypeScore: 'Collateral Type',
    sectorOutlookScore: 'Sector Outlook',
    macroGDPGrowth: 'GDP Growth',
    regulatoryRiskScore: 'Regulatory Risk',
    crossValidationIntegrity: 'Data Integrity',
    secondaryResearchSentiment: 'Research Sentiment',
    primaryInsightAdjustment: 'Primary Insights',
  }
  return labels[feature] || feature
}

export function computeCreditScore(
  factors: CreditFactors,
  requestedAmount: number,
  collateralValue: number,
  annualCashProfit?: number
): ScoreResult {
  const shapValues: ShapValue[] = []
  const categoryScores: Record<string, number> = {}
  const baseline = 50

  // Calculate scores per category
  for (const [category, weights] of Object.entries(factorWeights)) {
    let categoryScore = 0
    const catConfig = categoryWeights[category]!
    for (const [factor, weight] of Object.entries(weights)) {
      const rawValue = factors[factor as keyof CreditFactors]
      const normalize = normalizers[factor]
      if (!normalize) continue
      const normalized = normalize(rawValue)
      const contribution = normalized * weight * catConfig.maxScore

      // SHAP-like contribution
      const baselineContribution = 0.5 * weight * catConfig.maxScore
      const shapContribution = contribution - baselineContribution

      shapValues.push({
        feature: getFeatureLabel(factor),
        category: category as ShapValue['category'],
        rawValue,
        normalizedScore: normalized,
        shapContribution,
        direction: shapContribution >= 0 ? 'positive' : 'negative',
        explanation: `${getFeatureLabel(factor)}: ${formatValue(factor, rawValue)} → ${(normalized * 100).toFixed(0)}% normalized (${shapContribution > 0 ? '+' : ''}${shapContribution.toFixed(1)} pts)`,
      })

      categoryScore += contribution
    }
    categoryScores[category] = categoryScore
  }

  const characterScore = categoryScores['character'] || 0
  const capacityScore = categoryScores['capacity'] || 0
  const capitalScore = categoryScores['capital'] || 0
  const collateralScore = categoryScores['collateral'] || 0
  const conditionsScore = categoryScores['conditions'] || 0
  const overallScore = Math.round(characterScore + capacityScore + capitalScore + collateralScore + conditionsScore)

  const riskRating = getRiskRating(overallScore)
  const recommendation: ScoreResult['recommendation'] =
    overallScore >= 65 ? 'approve' : overallScore >= 45 ? 'approve_with_conditions' : 'reject'

  // Recommended Amount
  const cashProfit = annualCashProfit || requestedAmount * 0.3
  const recommendedAmount = recommendation === 'reject'
    ? 0
    : Math.min(requestedAmount, cashProfit * 4, collateralValue * 0.75)

  // Recommended Rate
  let rate = 10 + getRiskPremium(riskRating)
  if (factors.litigationCount > 3) rate += 0.5
  if (factors.crossValidationIntegrity < 60) rate += 0.5
  if (factors.secondaryResearchSentiment < 0) rate += 0.25

  // Conditions
  const conditions: string[] = []
  if (recommendation === 'approve_with_conditions') {
    if (factors.debtEquityRatio > 1.5) conditions.push('Reduce debt/equity ratio below 1.5x within 12 months')
    if (factors.dscr < 1.5) conditions.push('Maintain minimum DSCR of 1.25x with quarterly reporting')
    if (factors.litigationCount > 2) conditions.push('Provide status update on all pending litigations quarterly')
    if (factors.crossValidationIntegrity < 70) conditions.push('Submit verified GST reconciliation statements monthly')
    conditions.push('Quarterly financial reporting requirement')
    if (conditions.length < 2) conditions.push('Additional collateral coverage of 1.5x')
  }

  // Sort SHAP values by absolute contribution
  shapValues.sort((a, b) => Math.abs(b.shapContribution) - Math.abs(a.shapContribution))

  // Generate explanation text
  const topPositive = shapValues.filter(s => s.direction === 'positive').slice(0, 3)
  const topNegative = shapValues.filter(s => s.direction === 'negative').slice(0, 3)

  const recText = recommendation === 'approve' ? 'Approve'
    : recommendation === 'approve_with_conditions' ? 'Approve with Conditions'
    : 'Reject'

  let explanation = `Credit score of ${overallScore}/100 (Rating: ${riskRating}, ${recText}). `
  if (topPositive.length > 0) {
    explanation += `Strengths: ${topPositive.map(s => `${s.feature} (+${s.shapContribution.toFixed(1)} pts)`).join(', ')}. `
  }
  if (topNegative.length > 0) {
    explanation += `Key risks: ${topNegative.map(s => `${s.feature} (${s.shapContribution.toFixed(1)} pts)`).join(', ')}. `
  }
  if (recommendedAmount > 0) {
    explanation += `Recommended amount: ₹${(recommendedAmount / 100).toFixed(1)} Cr at ${rate.toFixed(1)}% p.a.`
    if (conditions.length > 0) explanation += ` with conditions: ${conditions[0]}.`
  }

  return {
    overallScore,
    characterScore: Math.round(characterScore * 10) / 10,
    capacityScore: Math.round(capacityScore * 10) / 10,
    capitalScore: Math.round(capitalScore * 10) / 10,
    collateralScore: Math.round(collateralScore * 10) / 10,
    conditionsScore: Math.round(conditionsScore * 10) / 10,
    riskRating,
    recommendation,
    recommendedAmount,
    recommendedRate: Math.round(rate * 10) / 10,
    conditions,
    shapValues: shapValues.slice(0, 15),
    explanationText: explanation,
  }
}

function formatValue(factor: string, value: number): string {
  if (factor === 'cibilScore') return value.toString()
  if (factor.includes('Ratio') || factor === 'dscr' || factor === 'interestCoverageRatio') return `${value.toFixed(1)}x`
  if (factor.includes('Margin') || factor.includes('Growth') || factor.includes('Pct') || factor === 'returnOnEquity' || factor === 'capacityUtilization') return `${(value * 100).toFixed(1)}%`
  if (factor === 'tangibleNetWorth') return `₹${value} Cr`
  if (factor === 'crossValidationIntegrity') return `${value}/100`
  if (factor === 'workingCapitalDays') return `${value} days`
  if (factor === 'promoterVintageYears') return `${value} yrs`
  return value.toString()
}
