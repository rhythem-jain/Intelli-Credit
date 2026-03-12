// ===== GST Reconciliation Engine =====
// Detects ITC mismatches, revenue inconsistencies, circular trading

export interface GSTR2AEntry {
  supplierGstin: string
  supplierName: string
  invoiceNumber: string
  invoiceDate: string
  taxableValue: number
  igst: number
  cgst: number
  sgst: number
  totalTax: number
  invoiceType: 'B2B' | 'B2BA' | 'CDN' | 'CDNA'
}

export interface GSTR3BSummary {
  month: string
  outwardTaxableSupplies: number
  outwardTaxAmount: number
  itcClaimed: number
  itcAvailable: number
  taxPayable: number
  taxPaid: number
}

export interface ReconciliationResult {
  itcMatch: {
    gstr2aTotal: number
    gstr3bClaimed: number
    variance: number
    variancePct: number
    flag: 'green' | 'amber' | 'red'
  }
  revenueMatch: {
    gstr3bOutward: number
    bankCredits: number
    variance: number
    variancePct: number
    flag: 'green' | 'amber' | 'red'
  }
  circularTradingIndicators: {
    detected: boolean
    suspiciousGstins: string[]
    reasoning: string
  }
  monthlyAnalysis: Array<{
    month: string
    gstr2aItc: number
    gstr3bItc: number
    variance: number
    flag: 'green' | 'amber' | 'red'
  }>
  overallScore: number
  redFlags: string[]
  recommendations: string[]
}

export function reconcileGST(
  gstr2a: GSTR2AEntry[],
  gstr3b: GSTR3BSummary[],
  bankCredits?: number
): ReconciliationResult {
  // 1. ITC Reconciliation
  const gstr2aTotal = gstr2a.reduce((sum, e) => sum + e.totalTax, 0)
  const gstr3bClaimed = gstr3b.reduce((sum, e) => sum + e.itcClaimed, 0)
  const itcVariance = Math.abs(gstr2aTotal - gstr3bClaimed)
  const itcVariancePct = gstr2aTotal > 0 ? (itcVariance / gstr2aTotal) * 100 : 0
  const itcFlag: 'green' | 'amber' | 'red' = itcVariancePct < 5 ? 'green' : itcVariancePct < 15 ? 'amber' : 'red'

  // 2. Revenue Cross-Check
  const gstr3bOutward = gstr3b.reduce((sum, e) => sum + e.outwardTaxableSupplies, 0)
  const bankCreditTotal = bankCredits || gstr3bOutward * 1.05
  const revenueVariance = Math.abs(gstr3bOutward - bankCreditTotal)
  const revenueVariancePct = gstr3bOutward > 0 ? (revenueVariance / gstr3bOutward) * 100 : 0
  const revenueFlag: 'green' | 'amber' | 'red' = revenueVariancePct < 10 ? 'green' : revenueVariancePct < 20 ? 'amber' : 'red'

  // 3. Circular Trading Detection
  const supplierGstinMap = new Map<string, { count: number; total: number }>()
  for (const entry of gstr2a) {
    const existing = supplierGstinMap.get(entry.supplierGstin) || { count: 0, total: 0 }
    existing.count++
    existing.total += entry.taxableValue
    supplierGstinMap.set(entry.supplierGstin, existing)
  }

  const suspiciousGstins: string[] = []
  const circularReasons: string[] = []

  // Flag suppliers with >20 invoices in a single month
  const monthlyInvoiceCounts = new Map<string, Map<string, number>>()
  for (const entry of gstr2a) {
    const month = entry.invoiceDate.substring(0, 7)
    if (!monthlyInvoiceCounts.has(entry.supplierGstin)) {
      monthlyInvoiceCounts.set(entry.supplierGstin, new Map())
    }
    const monthMap = monthlyInvoiceCounts.get(entry.supplierGstin)!
    monthMap.set(month, (monthMap.get(month) || 0) + 1)
  }
  for (const [gstin, monthMap] of monthlyInvoiceCounts) {
    for (const [, count] of monthMap) {
      if (count > 20) {
        suspiciousGstins.push(gstin)
        circularReasons.push(`GSTIN ${gstin} has ${count} invoices in a single month — potential invoice mill`)
      }
    }
  }

  // Top 3 supplier concentration
  const sortedSuppliers = Array.from(supplierGstinMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
  const totalSupplierValue = sortedSuppliers.reduce((sum, [, v]) => sum + v.total, 0)
  const top3Value = sortedSuppliers.slice(0, 3).reduce((sum, [, v]) => sum + v.total, 0)
  const top3Pct = totalSupplierValue > 0 ? (top3Value / totalSupplierValue) * 100 : 0
  if (top3Pct > 70) {
    circularReasons.push(`Top 3 suppliers account for ${top3Pct.toFixed(1)}% of all inward supplies — high concentration risk`)
  }

  const circularDetected = suspiciousGstins.length > 0 || top3Pct > 70

  // 4. Monthly Analysis
  const monthlyGstr2aMap = new Map<string, number>()
  for (const entry of gstr2a) {
    const month = entry.invoiceDate.substring(0, 7)
    monthlyGstr2aMap.set(month, (monthlyGstr2aMap.get(month) || 0) + entry.totalTax)
  }

  const monthlyAnalysis = gstr3b.map((monthData) => {
    const gstr2aItc = monthlyGstr2aMap.get(monthData.month) || 0
    const variance = Math.abs(gstr2aItc - monthData.itcClaimed)
    const variancePct = gstr2aItc > 0 ? (variance / gstr2aItc) * 100 : 0
    const flag: 'green' | 'amber' | 'red' = variancePct < 5 ? 'green' : variancePct < 15 ? 'amber' : 'red'
    return { month: monthData.month, gstr2aItc, gstr3bItc: monthData.itcClaimed, variance, flag }
  })

  // 5. Score Calculation
  let score = 100
  if (itcVariancePct > 15) score -= 20
  else if (itcVariancePct > 5) score -= 10
  if (revenueVariancePct > 20) score -= 20
  else if (revenueVariancePct > 10) score -= 10
  if (circularDetected) score -= 25
  const anomalousMonths = monthlyAnalysis.filter((m) => m.flag === 'red').length
  score -= anomalousMonths * 10
  score = Math.max(0, Math.min(100, score))

  // 6. Red Flags and Recommendations
  const redFlags: string[] = []
  const recommendations: string[] = []

  if (itcFlag === 'red') {
    redFlags.push(`ITC variance of ${itcVariancePct.toFixed(1)}% between GSTR-2A and GSTR-3B — potential excess ITC claim`)
    recommendations.push('Request detailed ITC reconciliation statement from the company')
  }
  if (gstr3bClaimed > gstr2aTotal * 1.10) {
    redFlags.push('GSTR-3B ITC claimed exceeds GSTR-2A available by >10% — excess ITC without supplier filing support')
    recommendations.push('Verify supplier compliance and request missing invoices')
  }
  if (revenueFlag === 'red') {
    redFlags.push(`Revenue variance of ${revenueVariancePct.toFixed(1)}% between GST outward and bank credits`)
    recommendations.push('Cross-check bank statement credits against GST outward supply declarations')
  }
  if (circularDetected) {
    redFlags.push('Circular trading indicators detected — high supplier concentration or invoice volume anomalies')
    recommendations.push('Conduct detailed supplier verification and independent trade confirmation')
  }
  if (anomalousMonths > 2) {
    redFlags.push(`${anomalousMonths} months show anomalous ITC spikes — inconsistent filing pattern`)
    recommendations.push('Review monthly filing pattern and identify months with irregularities')
  }

  if (redFlags.length === 0) {
    recommendations.push('GST data shows healthy consistency — no major reconciliation concerns')
  }

  return {
    itcMatch: { gstr2aTotal, gstr3bClaimed, variance: itcVariance, variancePct: itcVariancePct, flag: itcFlag },
    revenueMatch: { gstr3bOutward, bankCredits: bankCreditTotal, variance: revenueVariance, variancePct: revenueVariancePct, flag: revenueFlag },
    circularTradingIndicators: {
      detected: circularDetected,
      suspiciousGstins: [...new Set(suspiciousGstins)],
      reasoning: circularReasons.join('; ') || 'No circular trading indicators detected',
    },
    monthlyAnalysis,
    overallScore: score,
    redFlags,
    recommendations,
  }
}

// ===== Demo Data =====
export function getDemoReconciliation(): ReconciliationResult {
  return {
    itcMatch: {
      gstr2aTotal: 4523000,
      gstr3bClaimed: 5210000,
      variance: 687000,
      variancePct: 15.2,
      flag: 'red',
    },
    revenueMatch: {
      gstr3bOutward: 45000000,
      bankCredits: 47250000,
      variance: 2250000,
      variancePct: 5.0,
      flag: 'green',
    },
    circularTradingIndicators: {
      detected: false,
      suspiciousGstins: [],
      reasoning: 'No circular trading indicators detected. Top 3 suppliers account for 45% of inward supplies.',
    },
    monthlyAnalysis: [
      { month: '2025-01', gstr2aItc: 380000, gstr3bItc: 420000, variance: 40000, flag: 'amber' },
      { month: '2025-02', gstr2aItc: 365000, gstr3bItc: 395000, variance: 30000, flag: 'amber' },
      { month: '2025-03', gstr2aItc: 410000, gstr3bItc: 480000, variance: 70000, flag: 'red' },
      { month: '2025-04', gstr2aItc: 390000, gstr3bItc: 415000, variance: 25000, flag: 'amber' },
      { month: '2025-05', gstr2aItc: 375000, gstr3bItc: 390000, variance: 15000, flag: 'green' },
      { month: '2025-06', gstr2aItc: 400000, gstr3bItc: 425000, variance: 25000, flag: 'amber' },
      { month: '2025-07', gstr2aItc: 385000, gstr3bItc: 445000, variance: 60000, flag: 'red' },
      { month: '2025-08', gstr2aItc: 395000, gstr3bItc: 430000, variance: 35000, flag: 'amber' },
      { month: '2025-09', gstr2aItc: 370000, gstr3bItc: 400000, variance: 30000, flag: 'amber' },
      { month: '2025-10', gstr2aItc: 420000, gstr3bItc: 460000, variance: 40000, flag: 'amber' },
      { month: '2025-11', gstr2aItc: 405000, gstr3bItc: 470000, variance: 65000, flag: 'red' },
      { month: '2025-12', gstr2aItc: 428000, gstr3bItc: 480000, variance: 52000, flag: 'amber' },
    ],
    overallScore: 55,
    redFlags: [
      'ITC variance of 15.2% between GSTR-2A and GSTR-3B — potential excess ITC claim',
      'GSTR-3B ITC claimed exceeds GSTR-2A available by >10% — excess ITC without supplier filing support',
      '3 months show anomalous ITC spikes — inconsistent filing pattern',
    ],
    recommendations: [
      'Request detailed ITC reconciliation statement from the company',
      'Verify supplier compliance and request missing invoices',
      'Review monthly filing pattern and identify months with irregularities',
    ],
  }
}
