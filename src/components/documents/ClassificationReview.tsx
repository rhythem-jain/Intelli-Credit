'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Check, Pencil, X, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useDocumentStore } from '@/lib/store'

const CATEGORIES = [
  { value: 'annual_report', label: 'Annual Report' },
  { value: 'alm', label: 'ALM Statement' },
  { value: 'shareholding', label: 'Shareholding Pattern' },
  { value: 'borrowing', label: 'Borrowing Profile' },
  { value: 'portfolio', label: 'Portfolio Data' },
]

function getConfidenceColor(confidence: number): string {
  if (confidence > 0.8) return 'glass-badge-green'
  if (confidence > 0.5) return 'glass-badge-orange'
  return 'glass-badge-red'
}

function getCategoryLabel(category: string): string {
  return CATEGORIES.find((c) => c.value === category)?.label || category
}

interface Props {
  companyId: string
}

export function ClassificationReview({ companyId }: Props) {
  const documents = useDocumentStore((s) => s.documents.filter((d) => d.companyId === companyId))
  const updateDocument = useDocumentStore((s) => s.updateDocument)
  const removeDocument = useDocumentStore((s) => s.removeDocument)
  const [overrideOpen, setOverrideOpen] = useState<string | null>(null)

  const pendingDocs = documents.filter((d) => d.classificationStatus === 'pending' || d.classificationStatus === 'approved' || d.classificationStatus === 'overridden')

  if (pendingDocs.length === 0) return null

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wide">Document Classification</h3>
      <AnimatePresence>
        {pendingDocs.map((doc) => (
          <motion.div
            key={doc.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="glass-card p-4"
          >
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-white/40 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{doc.fileName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`glass-badge ${getConfidenceColor(doc.classification?.confidence || 0)}`}>
                    {getCategoryLabel(doc.finalClassification || doc.classification?.category || 'unknown')}
                    {' — '}
                    {((doc.classification?.confidence || 0) * 100).toFixed(0)}%
                  </span>
                  {doc.classificationStatus === 'approved' && (
                    <span className="glass-badge glass-badge-green"><Check className="w-3 h-3" /> Approved</span>
                  )}
                  {doc.classificationStatus === 'overridden' && (
                    <span className="glass-badge glass-badge-blue"><Pencil className="w-3 h-3" /> Overridden</span>
                  )}
                </div>
                {doc.classification?.reasoning && (
                  <p className="text-xs text-white/30 mt-1">{doc.classification.reasoning}</p>
                )}
              </div>

              {doc.classificationStatus === 'pending' && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => updateDocument(doc.id, {
                      classificationStatus: 'approved',
                      finalClassification: doc.classification?.category,
                    })}
                    className="glass-btn glass-btn-success glass-btn-sm"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => setOverrideOpen(overrideOpen === doc.id ? null : doc.id)}
                    className="glass-btn glass-btn-sm"
                  >
                    <Pencil className="w-3 h-3" />
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => removeDocument(doc.id)}
                    className="glass-btn glass-btn-danger glass-btn-sm"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Override Dropdown */}
            <AnimatePresence>
              {overrideOpen === doc.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mt-3"
                >
                  <select
                    className="glass-select text-sm"
                    defaultValue={doc.classification?.category}
                    onChange={(e) => {
                      updateDocument(doc.id, {
                        classificationStatus: 'overridden',
                        finalClassification: e.target.value,
                      })
                      setOverrideOpen(null)
                    }}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
