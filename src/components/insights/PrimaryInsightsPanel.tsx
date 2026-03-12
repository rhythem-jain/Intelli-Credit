'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Factory, User, AlertTriangle, CheckCircle2, Trash2, Loader2, Brain } from 'lucide-react'
import { toast } from 'sonner'
import { useAnalysisStore, type PrimaryInsight } from '@/lib/store'

interface Props {
  companyId: string
}

const insightTypes = [
  { value: 'site_visit', label: 'Site Visit Note', icon: Factory },
  { value: 'management_interview', label: 'Management Interview', icon: User },
  { value: 'risk_observation', label: 'Risk Observation', icon: AlertTriangle },
  { value: 'positive_observation', label: 'Positive Observation', icon: CheckCircle2 },
] as const

export function PrimaryInsightsPanel({ companyId }: Props) {
  const insights = useAnalysisStore((s) => s.getInsights(companyId))
  const addInsight = useAnalysisStore((s) => s.addInsight)
  const removeInsight = useAnalysisStore((s) => s.removeInsight)

  const [showModal, setShowModal] = useState(false)
  const [insightType, setInsightType] = useState<PrimaryInsight['type']>('site_visit')
  const [content, setContent] = useState('')
  const [impact, setImpact] = useState<PrimaryInsight['impact']>('neutral')
  const [severity, setSeverity] = useState(3)
  const [analyzing, setAnalyzing] = useState(false)

  const handleSubmit = async () => {
    if (!content.trim()) return

    setAnalyzing(true)
    const insight: PrimaryInsight = {
      id: `insight_${Date.now()}`,
      companyId,
      type: insightType,
      content: content.trim(),
      impact,
      severity,
      createdAt: new Date().toISOString(),
    }

    // Try AI analysis
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `A credit officer entered this observation: "${content}". Type: ${insightType}, Impact: ${impact}, Severity: ${severity}/5. Estimate credit risk adjustment as JSON: { "adjustmentPoints": number (-10 to +10), "affectedCategory": "character"|"capacity"|"capital"|"collateral"|"conditions", "reasoning": "brief explanation" }`,
          companyId,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const jsonMatch = data.response?.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          try {
            const aiResult = JSON.parse(jsonMatch[0])
            insight.aiAdjustment = {
              adjustmentPoints: aiResult.adjustmentPoints || 0,
              affectedCategory: aiResult.affectedCategory || 'conditions',
              reasoning: aiResult.reasoning || 'AI analysis complete',
              accepted: false,
            }
          } catch { /* ignore parse error */ }
        }
      }
    } catch { /* AI unavailable — skip */ }

    addInsight(companyId, insight)
    setAnalyzing(false)
    setShowModal(false)
    setContent('')
    toast.success('Insight added successfully')
  }

  const getTypeIcon = (type: string) => {
    const t = insightTypes.find((it) => it.value === type)
    if (!t) return <Brain className="w-4 h-4" />
    return <t.icon className="w-4 h-4" />
  }

  return (
    <div className="space-y-4">
      {/* Quick-add buttons */}
      <div className="flex flex-wrap gap-2">
        {insightTypes.map((t) => (
          <button
            key={t.value}
            onClick={() => { setInsightType(t.value); setShowModal(true) }}
            className="glass-btn glass-btn-sm"
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Insights List */}
      <AnimatePresence>
        {insights.map((insight) => (
          <motion.div
            key={insight.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="glass-card p-4"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">{getTypeIcon(insight.type)}</div>
              <div className="flex-1">
                <p className="text-sm text-white">{insight.content}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`glass-badge ${
                    insight.impact === 'positive' ? 'glass-badge-green' :
                    insight.impact === 'negative' ? 'glass-badge-red' : 'glass-badge-blue'
                  }`}>
                    {insight.impact}
                  </span>
                  <span className="text-xs text-white/40">Severity: {insight.severity}/5</span>
                </div>
                {insight.aiAdjustment && (
                  <div className="mt-2 p-2 rounded-lg bg-white/5 text-xs">
                    <Brain className="w-3 h-3 inline mr-1 text-[#BF5AF2]" />
                    <span className="text-[#BF5AF2]">AI suggests: </span>
                    <span className={insight.aiAdjustment.adjustmentPoints >= 0 ? 'text-[#32D74B]' : 'text-[#FF453A]'}>
                      {insight.aiAdjustment.adjustmentPoints > 0 ? '+' : ''}{insight.aiAdjustment.adjustmentPoints} pts
                    </span>
                    <span className="text-white/40"> on {insight.aiAdjustment.affectedCategory} — {insight.aiAdjustment.reasoning}</span>
                  </div>
                )}
              </div>
              <button onClick={() => removeInsight(companyId, insight.id)} className="text-white/30 hover:text-[#FF453A] transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card-elevated p-6 w-full max-w-lg relative z-10"
            >
              <h3 className="text-lg font-semibold text-white mb-4">Add Insight</h3>

              <div className="space-y-4">
                <div>
                  <label className="text-xs text-white/40 uppercase tracking-wide">Type</label>
                  <select
                    className="glass-select mt-1"
                    value={insightType}
                    onChange={(e) => setInsightType(e.target.value as PrimaryInsight['type'])}
                  >
                    {insightTypes.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-white/40 uppercase tracking-wide">Observation</label>
                  <textarea
                    className="glass-textarea mt-1"
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Enter your observation..."
                  />
                </div>

                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-xs text-white/40 uppercase tracking-wide">Risk Impact</label>
                    <div className="flex gap-2 mt-1">
                      {(['positive', 'neutral', 'negative'] as const).map((v) => (
                        <button
                          key={v}
                          onClick={() => setImpact(v)}
                          className={`glass-btn glass-btn-sm flex-1 ${impact === v ? (
                            v === 'positive' ? 'glass-btn-success' : v === 'negative' ? 'glass-btn-danger' : 'glass-btn-primary'
                          ) : ''}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-wide">Severity</label>
                    <div className="flex gap-1 mt-1">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          onClick={() => setSeverity(v)}
                          className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                            v <= severity ? 'bg-[#0A84FF] text-white' : 'bg-white/5 text-white/30'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={!content.trim() || analyzing}
                  className="glass-btn glass-btn-primary w-full"
                >
                  {analyzing ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</> : 'Submit Insight'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
