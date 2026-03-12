import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Company, Promoter, CreditScore, CrossValidation, ResearchFinding, QualitativeNote } from '@/lib/types/company'

// ===== Company Store =====
interface CompanyState {
  companies: Company[]
  activeCompanyId: string | null
  addCompany: (company: Company) => void
  updateCompany: (id: string, updates: Partial<Company>) => void
  deleteCompany: (id: string) => void
  setActiveCompany: (id: string | null) => void
  getCompany: (id: string) => Company | undefined
}

export const useCompanyStore = create<CompanyState>()(
  persist(
    (set, get) => ({
      companies: [],
      activeCompanyId: null,
      addCompany: (company) => set((state) => ({ companies: [...state.companies, company] })),
      updateCompany: (id, updates) => set((state) => ({
        companies: state.companies.map((c) => c.id === id ? { ...c, ...updates } : c),
      })),
      deleteCompany: (id) => set((state) => ({
        companies: state.companies.filter((c) => c.id !== id),
        activeCompanyId: state.activeCompanyId === id ? null : state.activeCompanyId,
      })),
      setActiveCompany: (id) => set({ activeCompanyId: id }),
      getCompany: (id) => get().companies.find((c) => c.id === id),
    }),
    { name: 'intelli-credit-companies', storage: createJSONStorage(() => localStorage) }
  )
)

// ===== Document Store =====
export interface DocumentEntry {
  id: string
  companyId: string
  fileName: string
  fileType: string
  fileSize: number
  uploadedAt: string
  classification?: {
    category: string
    confidence: number
    reasoning: string
    suggestedName: string
  }
  classificationStatus: 'pending' | 'approved' | 'overridden' | 'rejected'
  finalClassification?: string
  extraction?: Record<string, unknown>
  extractionStatus: 'pending' | 'extracting' | 'done' | 'failed'
}

interface DocumentState {
  documents: DocumentEntry[]
  addDocument: (doc: DocumentEntry) => void
  updateDocument: (id: string, updates: Partial<DocumentEntry>) => void
  removeDocument: (id: string) => void
  getDocumentsForCompany: (companyId: string) => DocumentEntry[]
}

export const useDocumentStore = create<DocumentState>()(
  persist(
    (set, get) => ({
      documents: [],
      addDocument: (doc) => set((state) => ({ documents: [...state.documents, doc] })),
      updateDocument: (id, updates) => set((state) => ({
        documents: state.documents.map((d) => d.id === id ? { ...d, ...updates } : d),
      })),
      removeDocument: (id) => set((state) => ({
        documents: state.documents.filter((d) => d.id !== id),
      })),
      getDocumentsForCompany: (companyId) => get().documents.filter((d) => d.companyId === companyId),
    }),
    { name: 'intelli-credit-documents', storage: createJSONStorage(() => localStorage) }
  )
)

// ===== Analysis Store =====
export interface PrimaryInsight {
  id: string
  companyId: string
  type: 'site_visit' | 'management_interview' | 'risk_observation' | 'positive_observation'
  content: string
  impact: 'positive' | 'negative' | 'neutral'
  severity: number // 1-5
  aiAdjustment?: {
    adjustmentPoints: number
    affectedCategory: string
    reasoning: string
    accepted: boolean
  }
  createdAt: string
}

interface AnalysisState {
  research: Record<string, unknown>
  scores: Record<string, CreditScore>
  crossValidations: Record<string, CrossValidation[]>
  insights: Record<string, PrimaryInsight[]>
  setResearch: (companyId: string, data: unknown) => void
  setScore: (companyId: string, score: CreditScore) => void
  setCrossValidation: (companyId: string, validations: CrossValidation[]) => void
  addInsight: (companyId: string, insight: PrimaryInsight) => void
  removeInsight: (companyId: string, insightId: string) => void
  getInsights: (companyId: string) => PrimaryInsight[]
}

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set, get) => ({
      research: {},
      scores: {},
      crossValidations: {},
      insights: {},
      setResearch: (companyId, data) => set((state) => ({
        research: { ...state.research, [companyId]: data },
      })),
      setScore: (companyId, score) => set((state) => ({
        scores: { ...state.scores, [companyId]: score },
      })),
      setCrossValidation: (companyId, validations) => set((state) => ({
        crossValidations: { ...state.crossValidations, [companyId]: validations },
      })),
      addInsight: (companyId, insight) => set((state) => ({
        insights: {
          ...state.insights,
          [companyId]: [...(state.insights[companyId] || []), insight],
        },
      })),
      removeInsight: (companyId, insightId) => set((state) => ({
        insights: {
          ...state.insights,
          [companyId]: (state.insights[companyId] || []).filter((i) => i.id !== insightId),
        },
      })),
      getInsights: (companyId) => get().insights[companyId] || [],
    }),
    { name: 'intelli-credit-analysis', storage: createJSONStorage(() => localStorage) }
  )
)
