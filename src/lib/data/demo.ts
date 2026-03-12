// Demo data for the Intelli-Credit prototype
// This data powers the UI when Supabase is not connected

import { Company, Promoter, ITRFiling, GSTFiling, BankStatement, ResearchFinding, QualitativeNote, CreditScore, CrossValidation } from '@/lib/types/company'

export const DEMO_COMPANIES: Company[] = [
    {
        id: '1',
        company_name: 'Bharat Manufacturing Pvt Ltd',
        cin_number: 'U24100MH2015PTC123456',
        pan: 'AABCB1234F',
        gstin: '27AABCB1234F1Z5',
        sector: 'manufacturing',
        sub_sector: 'Auto Components',
        incorporation_date: '2015-06-15',
        city: 'Pune',
        state: 'Maharashtra',
        pin_code: '411001',
        loan_type: 'Working Capital',
        requested_amount: 50000000,
        purpose_of_loan: 'Expansion of production capacity and working capital needs',
        status: 'in_review',
        created_at: '2025-01-15T10:30:00Z',
        updated_at: '2025-03-08T14:20:00Z',
    },
    {
        id: '2',
        company_name: 'Indo Steel Corporation Ltd',
        cin_number: 'U27100KA2010PLC098765',
        pan: 'AACCI9876D',
        gstin: '29AACCI9876D1Z3',
        sector: 'metals',
        sub_sector: 'Steel Manufacturing',
        incorporation_date: '2010-03-22',
        city: 'Bangalore',
        state: 'Karnataka',
        loan_type: 'Term Loan',
        requested_amount: 150000000,
        purpose_of_loan: 'New plant setup in Bellary, Karnataka',
        status: 'pending',
        created_at: '2025-02-01T09:15:00Z',
        updated_at: '2025-03-05T11:00:00Z',
    },
    {
        id: '3',
        company_name: 'Skyline NBFC Ltd',
        cin_number: 'U65100DL2018PLC234567',
        pan: 'AADCS2345G',
        gstin: '07AADCS2345G1Z1',
        sector: 'nbfc',
        sub_sector: 'Micro-lending',
        incorporation_date: '2018-11-10',
        city: 'New Delhi',
        state: 'Delhi',
        loan_type: 'CC/OD',
        requested_amount: 75000000,
        purpose_of_loan: 'Expansion of loan book and operational expenses',
        status: 'pending',
        created_at: '2025-02-20T16:45:00Z',
        updated_at: '2025-03-07T10:30:00Z',
    },
]

export const DEMO_PROMOTERS: Promoter[] = [
    {
        id: '1', company_id: '1', din_number: '01234567', name: 'Rajesh Sharma',
        designation: 'Managing Director', shareholding_pct: 51.00, cibil_score: 780,
        litigation_flag: false, wilful_defaulter: false, regulatory_action: false, created_at: '2025-01-15T10:30:00Z',
    },
    {
        id: '2', company_id: '1', din_number: '01234568', name: 'Priya Sharma',
        designation: 'Director', shareholding_pct: 25.00, cibil_score: 720,
        litigation_flag: false, wilful_defaulter: false, regulatory_action: false, created_at: '2025-01-15T10:30:00Z',
    },
    // Company 2 — Indo Steel (strong promoter profile → approve)
    {
        id: '3', company_id: '2', din_number: '02345678', name: 'Vikram Agarwal',
        designation: 'Chairman & MD', shareholding_pct: 60.00, cibil_score: 820,
        litigation_flag: false, wilful_defaulter: false, regulatory_action: false, created_at: '2025-02-01T09:15:00Z',
    },
    {
        id: '4', company_id: '2', din_number: '02345679', name: 'Sanjay Agarwal',
        designation: 'Whole-time Director', shareholding_pct: 20.00, cibil_score: 790,
        litigation_flag: false, wilful_defaulter: false, regulatory_action: false, created_at: '2025-02-01T09:15:00Z',
    },
    // Company 3 — Skyline NBFC (weak promoter → reject)
    {
        id: '5', company_id: '3', din_number: '03456789', name: 'Arvind Khanna',
        designation: 'Managing Director', shareholding_pct: 35.00, cibil_score: 620,
        litigation_flag: true, wilful_defaulter: false, regulatory_action: true, created_at: '2025-02-20T16:45:00Z',
    },
    {
        id: '6', company_id: '3', din_number: '03456790', name: 'Neha Khanna',
        designation: 'Director', shareholding_pct: 15.00, cibil_score: 580,
        litigation_flag: true, wilful_defaulter: false, regulatory_action: false, created_at: '2025-02-20T16:45:00Z',
    },
]

export const DEMO_ITR_FILINGS: ITRFiling[] = [
    {
        id: '1', company_id: '1', assessment_year: '2022-2023',
        total_revenue: 180000000, ebitda: 27000000, profit_before_tax: 18000000,
        profit_after_tax: 12600000, net_worth: 45000000, total_debt: 50000000,
        total_assets: 120000000, total_liabilities: 75000000,
        current_assets: 60000000, current_liabilities: 35000000,
    },
    {
        id: '2', company_id: '1', assessment_year: '2023-2024',
        total_revenue: 220000000, ebitda: 35200000, profit_before_tax: 24200000,
        profit_after_tax: 16940000, net_worth: 58000000, total_debt: 60000000,
        total_assets: 150000000, total_liabilities: 92000000,
        current_assets: 75000000, current_liabilities: 42000000,
    },
    {
        id: '3', company_id: '1', assessment_year: '2024-2025',
        total_revenue: 275000000, ebitda: 46750000, profit_before_tax: 33000000,
        profit_after_tax: 23100000, net_worth: 75000000, total_debt: 72000000,
        total_assets: 190000000, total_liabilities: 115000000,
        current_assets: 95000000, current_liabilities: 55000000,
    },
    // Company 2 — Indo Steel (strong growth, low leverage → approve)
    {
        id: '4', company_id: '2', assessment_year: '2022-2023',
        total_revenue: 520000000, ebitda: 93600000, profit_before_tax: 72800000,
        profit_after_tax: 50960000, net_worth: 210000000, total_debt: 120000000,
        total_assets: 450000000, total_liabilities: 240000000,
        current_assets: 180000000, current_liabilities: 95000000,
    },
    {
        id: '5', company_id: '2', assessment_year: '2023-2024',
        total_revenue: 640000000, ebitda: 121600000, profit_before_tax: 96000000,
        profit_after_tax: 67200000, net_worth: 270000000, total_debt: 140000000,
        total_assets: 560000000, total_liabilities: 290000000,
        current_assets: 220000000, current_liabilities: 110000000,
    },
    {
        id: '6', company_id: '2', assessment_year: '2024-2025',
        total_revenue: 780000000, ebitda: 156000000, profit_before_tax: 124800000,
        profit_after_tax: 87360000, net_worth: 350000000, total_debt: 160000000,
        total_assets: 700000000, total_liabilities: 350000000,
        current_assets: 280000000, current_liabilities: 130000000,
    },
    // Company 3 — Skyline NBFC (declining margins, high leverage → reject)
    {
        id: '7', company_id: '3', assessment_year: '2022-2023',
        total_revenue: 95000000, ebitda: 19000000, profit_before_tax: 9500000,
        profit_after_tax: 6650000, net_worth: 30000000, total_debt: 85000000,
        total_assets: 150000000, total_liabilities: 120000000,
        current_assets: 40000000, current_liabilities: 45000000,
    },
    {
        id: '8', company_id: '3', assessment_year: '2023-2024',
        total_revenue: 88000000, ebitda: 13200000, profit_before_tax: 4400000,
        profit_after_tax: 3080000, net_worth: 28000000, total_debt: 110000000,
        total_assets: 170000000, total_liabilities: 142000000,
        current_assets: 35000000, current_liabilities: 52000000,
    },
    {
        id: '9', company_id: '3', assessment_year: '2024-2025',
        total_revenue: 78000000, ebitda: 7800000, profit_before_tax: -2340000,
        profit_after_tax: -2340000, net_worth: 22000000, total_debt: 135000000,
        total_assets: 185000000, total_liabilities: 163000000,
        current_assets: 30000000, current_liabilities: 60000000,
    },
]

export const DEMO_GST_FILINGS: GSTFiling[] = [
    {
        id: '1', company_id: '1', filing_type: 'GSTR3B', period_month: 1, period_year: 2025,
        total_turnover: 23500000, taxable_turnover: 21000000, total_tax_paid: 3780000,
        itc_claimed: 2100000, itc_available_2a: 1950000, itc_claimed_3b: 2100000,
        itc_mismatch: 150000, filing_status: 'filed',
    },
    {
        id: '2', company_id: '1', filing_type: 'GSTR3B', period_month: 2, period_year: 2025,
        total_turnover: 24100000, taxable_turnover: 21500000, total_tax_paid: 3870000,
        itc_claimed: 2200000, itc_available_2a: 2050000, itc_claimed_3b: 2200000,
        itc_mismatch: 150000, filing_status: 'filed',
    },
    {
        id: '3', company_id: '1', filing_type: 'GSTR3B', period_month: 3, period_year: 2025,
        total_turnover: 22800000, taxable_turnover: 20300000, total_tax_paid: 3654000,
        itc_claimed: 2050000, itc_available_2a: 1900000, itc_claimed_3b: 2050000,
        itc_mismatch: 150000, filing_status: 'filed',
    },
    // Company 2 — Indo Steel (clean GST profile)
    {
        id: '4', company_id: '2', filing_type: 'GSTR3B', period_month: 1, period_year: 2025,
        total_turnover: 65000000, taxable_turnover: 58000000, total_tax_paid: 10440000,
        itc_claimed: 5800000, itc_available_2a: 5700000, itc_claimed_3b: 5800000,
        itc_mismatch: 100000, filing_status: 'filed',
    },
    {
        id: '5', company_id: '2', filing_type: 'GSTR3B', period_month: 2, period_year: 2025,
        total_turnover: 67000000, taxable_turnover: 60000000, total_tax_paid: 10800000,
        itc_claimed: 6000000, itc_available_2a: 5900000, itc_claimed_3b: 6000000,
        itc_mismatch: 100000, filing_status: 'filed',
    },
    {
        id: '6', company_id: '2', filing_type: 'GSTR3B', period_month: 3, period_year: 2025,
        total_turnover: 68000000, taxable_turnover: 61000000, total_tax_paid: 10980000,
        itc_claimed: 6100000, itc_available_2a: 6050000, itc_claimed_3b: 6100000,
        itc_mismatch: 50000, filing_status: 'filed',
    },
    // Company 3 — Skyline NBFC (large ITC mismatches, delayed filings)
    {
        id: '7', company_id: '3', filing_type: 'GSTR3B', period_month: 1, period_year: 2025,
        total_turnover: 6500000, taxable_turnover: 5800000, total_tax_paid: 1044000,
        itc_claimed: 580000, itc_available_2a: 380000, itc_claimed_3b: 580000,
        itc_mismatch: 200000, filing_status: 'filed',
    },
    {
        id: '8', company_id: '3', filing_type: 'GSTR3B', period_month: 2, period_year: 2025,
        total_turnover: 5800000, taxable_turnover: 5200000, total_tax_paid: 936000,
        itc_claimed: 520000, itc_available_2a: 310000, itc_claimed_3b: 520000,
        itc_mismatch: 210000, filing_status: 'filed',
    },
    {
        id: '9', company_id: '3', filing_type: 'GSTR3B', period_month: 3, period_year: 2025,
        total_turnover: 5200000, taxable_turnover: 4600000, total_tax_paid: 828000,
        itc_claimed: 460000, itc_available_2a: 250000, itc_claimed_3b: 460000,
        itc_mismatch: 210000, filing_status: 'delayed',
    },
]

export const DEMO_BANK_STATEMENTS: BankStatement[] = [
    {
        id: '1', company_id: '1', bank_name: 'State Bank of India', account_type: 'Current',
        period_from: '2024-04-01', period_to: '2025-03-31',
        avg_monthly_balance: 3200000, total_credits: 265000000, total_debits: 260000000,
        cheque_bounces: 2, monthly_summary: [
            { month: '2024-04', credits: 22000000, debits: 21500000, avg_balance: 3100000 },
            { month: '2024-05', credits: 23000000, debits: 22800000, avg_balance: 3200000 },
            { month: '2024-06', credits: 21500000, debits: 21000000, avg_balance: 3300000 },
        ],
    },
    {
        id: '2', company_id: '1', bank_name: 'HDFC Bank', account_type: 'CC',
        period_from: '2024-04-01', period_to: '2025-03-31',
        avg_monthly_balance: 1500000, total_credits: 45000000, total_debits: 44500000,
        cheque_bounces: 0, monthly_summary: [],
    },
    // Company 2 — Indo Steel (healthy banking, 0 bounces)
    {
        id: '3', company_id: '2', bank_name: 'ICICI Bank', account_type: 'Current',
        period_from: '2024-04-01', period_to: '2025-03-31',
        avg_monthly_balance: 12500000, total_credits: 780000000, total_debits: 770000000,
        cheque_bounces: 0, monthly_summary: [
            { month: '2024-04', credits: 62000000, debits: 61000000, avg_balance: 12000000 },
            { month: '2024-05', credits: 65000000, debits: 64000000, avg_balance: 12500000 },
            { month: '2024-06', credits: 68000000, debits: 67000000, avg_balance: 13000000 },
        ],
    },
    {
        id: '4', company_id: '2', bank_name: 'Axis Bank', account_type: 'CC',
        period_from: '2024-04-01', period_to: '2025-03-31',
        avg_monthly_balance: 5000000, total_credits: 120000000, total_debits: 118000000,
        cheque_bounces: 0, monthly_summary: [],
    },
    // Company 3 — Skyline NBFC (low balances, multiple bounces)
    {
        id: '5', company_id: '3', bank_name: 'Yes Bank', account_type: 'Current',
        period_from: '2024-04-01', period_to: '2025-03-31',
        avg_monthly_balance: 450000, total_credits: 48000000, total_debits: 49500000,
        cheque_bounces: 8, monthly_summary: [
            { month: '2024-04', credits: 4200000, debits: 4500000, avg_balance: 500000 },
            { month: '2024-05', credits: 3800000, debits: 4100000, avg_balance: 400000 },
            { month: '2024-06', credits: 3500000, debits: 3900000, avg_balance: 350000 },
        ],
    },
]

export const DEMO_RESEARCH_FINDINGS: ResearchFinding[] = [
    {
        id: '1', company_id: '1', source_type: 'news',
        headline: 'Bharat Manufacturing bags ₹15Cr auto components order from Tata Motors',
        summary: 'The company secured a significant multi-year supply contract, indicating strong demand.',
        url: 'https://example.com/news/1', published_date: '2025-02-15',
        sentiment_score: 0.7, risk_category: 'low', relevance_score: 0.9, tags: ['growth', 'auto'],
    },
    {
        id: '2', company_id: '1', source_type: 'news',
        headline: 'Auto component sector faces margin pressure from rising steel costs',
        summary: 'Industry-wide concern as raw material costs squeeze margins for auto component makers.',
        url: 'https://example.com/news/2', published_date: '2025-03-01',
        sentiment_score: -0.3, risk_category: 'medium', relevance_score: 0.6, tags: ['sector', 'risk'],
    },
    {
        id: '3', company_id: '1', source_type: 'ecourt',
        headline: 'Minor trade dispute filed by supplier',
        summary: 'A former supplier filed a ₹12L trade dispute. Case is in early hearing stage.',
        url: 'https://example.com/court/1', published_date: '2024-11-20',
        sentiment_score: -0.4, risk_category: 'medium', relevance_score: 0.5, tags: ['litigation'],
    },
    // Company 2 — Indo Steel (positive sentiment)
    {
        id: '4', company_id: '2', source_type: 'news',
        headline: 'Indo Steel receives CRISIL A+ stable rating upgrade',
        summary: 'Credit rating agency CRISIL upgraded Indo Steel from A to A+ stable, citing strong financials and low leverage.',
        url: 'https://example.com/news/3', published_date: '2025-01-20',
        sentiment_score: 0.9, risk_category: 'low', relevance_score: 0.95, tags: ['rating', 'positive'],
    },
    {
        id: '5', company_id: '2', source_type: 'news',
        headline: 'Indo Steel commissioned new Bellary plant ahead of schedule',
        summary: 'The ₹200Cr Bellary plant was commissioned 3 months ahead of schedule, adding 50,000 TPA capacity.',
        url: 'https://example.com/news/4', published_date: '2025-02-10',
        sentiment_score: 0.8, risk_category: 'low', relevance_score: 0.85, tags: ['expansion', 'capacity'],
    },
    {
        id: '6', company_id: '2', source_type: 'news',
        headline: 'Indian steel sector poised for 8% growth in FY26: ICRA',
        summary: 'Industry body forecasts strong demand from infrastructure and housing sectors driving steel consumption.',
        url: 'https://example.com/news/5', published_date: '2025-03-05',
        sentiment_score: 0.6, risk_category: 'low', relevance_score: 0.7, tags: ['sector', 'growth'],
    },
    // Company 3 — Skyline NBFC (negative sentiment, regulatory issues)
    {
        id: '7', company_id: '3', source_type: 'news',
        headline: 'RBI flags concerns over NBFC asset quality deterioration',
        summary: 'Reserve Bank expressed concern over rising NPAs in micro-lending segment, signaling tighter regulations.',
        url: 'https://example.com/news/6', published_date: '2025-01-05',
        sentiment_score: -0.7, risk_category: 'high', relevance_score: 0.9, tags: ['regulatory', 'risk'],
    },
    {
        id: '8', company_id: '3', source_type: 'ecourt',
        headline: 'Multiple borrower complaints filed against Skyline NBFC',
        summary: '14 complaints filed at consumer forums across Delhi-NCR alleging predatory lending practices and excessive charges.',
        url: 'https://example.com/court/2', published_date: '2025-02-15',
        sentiment_score: -0.8, risk_category: 'high', relevance_score: 0.95, tags: ['litigation', 'consumer'],
    },
    {
        id: '9', company_id: '3', source_type: 'news',
        headline: 'Skyline NBFC promoter Arvind Khanna linked to shell companies',
        summary: 'Investigative report suggests promoter has links to 3 shell companies used for round-tripping of funds.',
        url: 'https://example.com/news/7', published_date: '2025-03-01',
        sentiment_score: -0.9, risk_category: 'critical', relevance_score: 0.98, tags: ['fraud', 'promoter'],
    },
]

export const DEMO_QUALITATIVE_NOTES: QualitativeNote[] = [
    {
        id: '1', company_id: '1', note_type: 'site_visit',
        content: 'Factory found operating at approximately 75% capacity. 2 of 3 production lines running at full speed. Inventory levels normal. Workers appeared satisfied. New CNC machines recently installed worth ₹2Cr. Housekeeping good. Safety standards being maintained.',
        ai_interpretation: {
            capacity_utilization: 0.75,
            inventory_risk: 'low',
            mgmt_quality: 'good',
            risk_adjustments: [{ factor: 'capacity_utilization', adjustment: 0.05 }],
        },
        risk_adjustment_score: 0.15,
        visit_date: '2025-03-05',
        location: 'Pune Factory, MIDC Hinjewadi',
        created_at: '2025-03-05T18:00:00Z',
    },
    // Company 2 — Indo Steel (positive site visit)
    {
        id: '2', company_id: '2', note_type: 'site_visit',
        content: 'State-of-the-art plant in Bellary with automated production lines. All 5 furnaces operational at 90% capacity. Excellent inventory management using SAP ERP. ISO 9001 certified with zero safety incidents in last 18 months. Well-trained workforce, low attrition.',
        ai_interpretation: {
            capacity_utilization: 0.90,
            inventory_risk: 'low',
            mgmt_quality: 'excellent',
            risk_adjustments: [{ factor: 'capacity_utilization', adjustment: 0.10 }],
        },
        risk_adjustment_score: 0.25,
        visit_date: '2025-02-20',
        location: 'Bellary Plant, Karnataka',
        created_at: '2025-02-20T18:00:00Z',
    },
    {
        id: '3', company_id: '2', note_type: 'management_interview',
        content: 'Met MD Vikram Agarwal — very knowledgeable about the steel market. Clear 5-year expansion plan backed by signed MOUs with JSW and Tata Steel for raw material supply. Conservative financial approach with focus on debt reduction. Strong governance practices.',
        ai_interpretation: {
            capacity_utilization: 0.90,
            inventory_risk: 'low',
            mgmt_quality: 'excellent',
            risk_adjustments: [{ factor: 'management_quality', adjustment: 0.08 }],
        },
        risk_adjustment_score: 0.20,
        visit_date: '2025-02-21',
        location: 'Bangalore Corporate Office',
        created_at: '2025-02-21T14:00:00Z',
    },
    // Company 3 — Skyline NBFC (negative findings)
    {
        id: '4', company_id: '3', note_type: 'site_visit',
        content: 'Office in a deteriorating commercial complex. Only 12 employees visible despite claimed workforce of 50. Records were not available for inspection — management cited "ongoing audit." Loan files showed inconsistent documentation. Multiple disbursement entries lacked proper KYC.',
        ai_interpretation: {
            capacity_utilization: 0.30,
            inventory_risk: 'high',
            mgmt_quality: 'poor',
            risk_adjustments: [{ factor: 'operational_risk', adjustment: -0.15 }],
        },
        risk_adjustment_score: -0.20,
        visit_date: '2025-03-01',
        location: 'Connaught Place, New Delhi',
        created_at: '2025-03-01T16:00:00Z',
    },
]

export const DEMO_CROSS_VALIDATIONS: CrossValidation[] = [
    {
        id: '1', company_id: '1', validation_type: 'gst_vs_bank',
        source_a_value: 70400000, source_b_value: 65000000,
        mismatch_amount: 5400000, mismatch_pct: 8.3,
        risk_flag: true, risk_level: 'medium',
        details: {}, explanation: 'GST turnover ₹7.04Cr vs Bank credits ₹6.50Cr shows 8.3% variance. Warrants investigation — may indicate timing differences.',
    },
    {
        id: '2', company_id: '1', validation_type: 'itc_mismatch',
        source_a_value: 5900000, source_b_value: 6350000,
        mismatch_amount: 450000, mismatch_pct: 7.6,
        risk_flag: true, risk_level: 'medium',
        details: {}, explanation: 'ITC claimed in GSTR-3B (₹63.50L) exceeds ITC available per GSTR-2A (₹59.00L) by 7.6%. May indicate delayed supplier filing.',
    },
]

export const DEMO_CREDIT_SCORE: CreditScore = {
    id: '1', company_id: '1',
    character_score: 75, character_breakdown: { cibil: 80, litigation: 85, cheque_discipline: 80, compliance: 70, reputation: 65 },
    capacity_score: 78, capacity_breakdown: { revenue_growth: 85, dscr: 72, interest_coverage: 76, working_capital: 80, gst_validation: 75 },
    capital_score: 70, capital_breakdown: { debt_equity: 65, networth_trend: 80, promoter_holding: 72, tangible_networth: 68, roce: 65 },
    collateral_score: 65, collateral_breakdown: { coverage_ratio: 70, asset_quality: 65, existing_charges: 60, collateral_type: 70 },
    conditions_score: 72, conditions_breakdown: { sector_outlook: 68, regulatory_risk: 75, capacity_util: 75, mgmt_quality: 70, macro: 72 },
    composite_score: 73.1,
    research_adjustment: -2.1,
    qualitative_adjustment: 1.4,
    final_score: 72.4,
    decision: 'refer',
    suggested_amount: 42500000,
    suggested_rate: 11.75,
    risk_premium: 2.75,
    explanation_text: 'REFERRED TO CREDIT COMMITTEE. Score: 72.4/100. Strong revenue growth (25% CAGR) and adequate promoter CIBIL scores (780, 720). Concerns: GST-Bank mismatch at 8.3%, rising D/E ratio (0.96), 2 cheque bounces in last 12 months. Suggested limit: ₹4.25Cr at 11.75%.',
    key_risk_factors: ['GST-Bank mismatch: 8.3%', 'Rising D/E ratio: 0.96', '2 cheque bounces in 12 months', 'Steel cost margin pressure'],
    key_strengths: ['Strong revenue growth (25% CAGR)', 'Promoter CIBIL: 780', 'Consistent GST filings', 'Good capacity utilization (75%)', 'New Tata Motors order (₹15Cr)'],
    shap_values: {
        'Revenue Growth': 12.3, 'CIBIL Score': 10.1, 'DSCR': 9.8,
        'Collateral Cover': 7.5, 'Sector Outlook': 5.2,
        'GST Mismatch': -4.8, 'Cheque Bounces': -3.2,
        'Rising Leverage': -2.5, 'Research Sentiment': -2.1,
    },
    generated_at: '2025-03-08T16:30:00Z',
}

export const DASHBOARD_STATS = {
    total_applications: 24,
    pending_review: 8,
    approved: 12,
    rejected: 4,
    total_sanctioned_amount: 450000000,
    avg_score: 68.5,
}

export const SECTOR_RISK_MAP: Record<string, { risk: 'low' | 'medium' | 'high'; color: string }> = {
    manufacturing: { risk: 'low', color: '🟢' },
    nbfc: { risk: 'high', color: '🔴' },
    metals: { risk: 'medium', color: '🟡' },
    real_estate: { risk: 'high', color: '🔴' },
    it_ites: { risk: 'low', color: '🟢' },
    pharma: { risk: 'low', color: '🟢' },
    textiles: { risk: 'medium', color: '🟡' },
    auto: { risk: 'medium', color: '🟡' },
    agriculture: { risk: 'medium', color: '🟡' },
    chemicals: { risk: 'medium', color: '🟡' },
    services: { risk: 'low', color: '🟢' },
    trading: { risk: 'medium', color: '🟡' },
    infrastructure: { risk: 'medium', color: '🟡' },
    fmcg: { risk: 'low', color: '🟢' },
}
