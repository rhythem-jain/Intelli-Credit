export type CompanyStatus = 'pending' | 'in_review' | 'scored' | 'completed' | 'rejected'
export type CompanySector =
    | 'manufacturing' | 'services' | 'trading' | 'infrastructure'
    | 'nbfc' | 'real_estate' | 'agriculture' | 'pharma' | 'it_ites'
    | 'textiles' | 'chemicals' | 'metals' | 'fmcg' | 'auto' | 'other'

export interface Company {
    id: string
    company_name: string
    cin_number?: string
    pan?: string
    gstin?: string
    sector: CompanySector
    sub_sector?: string
    incorporation_date?: string
    registered_address?: string
    city?: string
    state?: string
    pin_code?: string
    website?: string
    loan_type?: string
    requested_amount?: number
    purpose_of_loan?: string
    existing_banking_arrangements?: string
    status: CompanyStatus
    assigned_officer_id?: string
    created_at: string
    updated_at: string
}

export interface Promoter {
    id: string
    company_id: string
    din_number?: string
    name: string
    pan?: string
    designation?: string
    shareholding_pct?: number
    cibil_score?: number
    other_directorships?: { company: string; cin: string; status: string }[]
    litigation_flag: boolean
    wilful_defaulter: boolean
    regulatory_action: boolean
    created_at: string
}

export type DocType =
    | 'annual_report' | 'balance_sheet' | 'profit_loss' | 'cash_flow'
    | 'board_minutes' | 'rating_report' | 'sanction_letter'
    | 'shareholding_pattern' | 'legal_notice' | 'other'

export type ParseStatus = 'uploaded' | 'parsing' | 'parsed' | 'failed'

export interface FinancialDocument {
    id: string
    company_id: string
    doc_type: DocType
    file_name: string
    file_path: string
    file_size_bytes?: number
    financial_year?: string
    parsed_json: Record<string, unknown>
    raw_text?: string
    extraction_confidence?: number
    parse_status: ParseStatus
    parse_error?: string
    uploaded_at: string
    parsed_at?: string
}

export interface GSTFiling {
    id: string
    company_id: string
    filing_type: 'GSTR1' | 'GSTR2A' | 'GSTR2B' | 'GSTR3B' | 'GSTR9'
    period_month: number
    period_year: number
    total_turnover: number
    taxable_turnover: number
    total_tax_paid: number
    itc_claimed: number
    itc_available_2a: number
    itc_claimed_3b: number
    itc_mismatch: number
    filing_date?: string
    filing_status: string
}

export interface BankStatement {
    id: string
    company_id: string
    bank_name: string
    account_number?: string
    account_type?: string
    period_from?: string
    period_to?: string
    opening_balance?: number
    closing_balance?: number
    avg_monthly_balance?: number
    total_credits: number
    total_debits: number
    peak_credit?: number
    peak_debit?: number
    cheque_bounces: number
    emi_bounce_count?: number
    monthly_summary: { month: string; credits: number; debits: number; avg_balance: number }[]
}

export interface ITRFiling {
    id: string
    company_id: string
    assessment_year: string
    itr_form_type?: string
    total_revenue: number
    cost_of_goods_sold?: number
    gross_profit?: number
    operating_expenses?: number
    ebitda: number
    depreciation?: number
    interest_expense?: number
    profit_before_tax: number
    tax_provision?: number
    profit_after_tax: number
    total_assets?: number
    total_liabilities?: number
    net_worth: number
    total_debt: number
    current_assets?: number
    current_liabilities?: number
}

export interface ResearchFinding {
    id: string
    company_id: string
    source_type: 'news' | 'mca_filing' | 'ecourt' | 'rbi_circular' | 'rating_agency' | 'other'
    headline: string
    summary?: string
    url?: string
    published_date?: string
    sentiment_score: number
    risk_category: 'low' | 'medium' | 'high' | 'critical'
    relevance_score: number
    tags: string[]
}

export interface QualitativeNote {
    id: string
    company_id: string
    officer_id?: string
    note_type: 'site_visit' | 'management_interview' | 'stock_audit' | 'market_feedback' | 'other'
    content: string
    ai_interpretation: Record<string, unknown>
    risk_adjustment_score: number
    visit_date?: string
    location?: string
    created_at: string
}

export interface CrossValidation {
    id: string
    company_id: string
    validation_type: string
    period_from?: string
    period_to?: string
    source_a_value: number
    source_b_value: number
    mismatch_amount: number
    mismatch_pct: number
    risk_flag: boolean
    risk_level: 'low' | 'medium' | 'high' | 'critical'
    details: Record<string, unknown>
    explanation: string
}

export interface CreditScore {
    id: string
    company_id: string
    character_score: number
    character_breakdown: Record<string, number>
    capacity_score: number
    capacity_breakdown: Record<string, number>
    capital_score: number
    capital_breakdown: Record<string, number>
    collateral_score: number
    collateral_breakdown: Record<string, number>
    conditions_score: number
    conditions_breakdown: Record<string, number>
    composite_score: number
    research_adjustment: number
    qualitative_adjustment: number
    final_score: number
    decision: 'approve' | 'refer' | 'reject'
    suggested_amount: number
    suggested_rate: number
    risk_premium: number
    explanation_text: string
    key_risk_factors: string[]
    key_strengths: string[]
    shap_values: Record<string, number>
    generated_at: string
}

export interface CAMReport {
    id: string
    company_id: string
    score_id?: string
    report_content: Record<string, unknown>
    report_markdown?: string
    file_path_pdf?: string
    file_path_docx?: string
    version: number
    generated_at: string
}
