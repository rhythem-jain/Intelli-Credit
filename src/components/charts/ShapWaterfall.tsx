'use client'

import { motion } from 'framer-motion'
import type { ShapValue } from '@/lib/scoring/creditEngine'

interface Props {
  shapValues: ShapValue[]
  baseScore?: number
  finalScore: number
}

export function ShapWaterfall({ shapValues, baseScore = 50, finalScore }: Props) {
  const top10 = shapValues.slice(0, 10)
  const maxAbsContribution = Math.max(...top10.map(s => Math.abs(s.shapContribution)), 1)
  const barScale = 120 / maxAbsContribution // max bar width in px

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wide">Score Explanation — SHAP Waterfall</h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#32D74B]" /> Positive</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#FF453A]" /> Negative</span>
        </div>
      </div>

      {/* Baseline */}
      <div className="flex items-center gap-3 mb-2 text-xs text-white/40">
        <span className="w-40 text-right">Baseline</span>
        <span className="font-mono">{baseScore}</span>
      </div>

      {/* Bars */}
      <div className="space-y-1.5">
        {top10.map((shap, i) => {
          const barWidth = Math.abs(shap.shapContribution) * barScale
          const isPositive = shap.direction === 'positive'

          return (
            <motion.div
              key={shap.feature}
              initial={{ opacity: 0, x: isPositive ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              className="flex items-center gap-3 group"
            >
              <div className="w-40 text-right text-xs text-white/60 truncate" title={shap.feature}>
                {shap.feature}
              </div>
              <div className="flex-1 flex items-center" style={{ minHeight: '24px' }}>
                <div className="relative flex items-center w-full">
                  {/* Reference line */}
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10" />

                  {/* Bar */}
                  <div
                    className="absolute flex items-center"
                    style={{
                      left: isPositive ? '50%' : `calc(50% - ${barWidth}px)`,
                      width: `${barWidth}px`,
                    }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '100%' }}
                      transition={{ delay: i * 0.08 + 0.2, duration: 0.6, ease: 'easeOut' }}
                      className={`h-5 rounded ${isPositive ? 'bg-[#32D74B]/80' : 'bg-[#FF453A]/80'}`}
                    />
                  </div>
                </div>
              </div>
              <div className={`text-xs font-mono w-16 text-right ${isPositive ? 'text-[#32D74B]' : 'text-[#FF453A]'}`}>
                {isPositive ? '+' : ''}{shap.shapContribution.toFixed(1)}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Final score */}
      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-white/10">
        <span className="w-40 text-right text-sm font-semibold text-white">Final Score</span>
        <div className="flex-1" />
        <span className="text-lg font-bold text-white font-mono">{finalScore}/100</span>
      </div>
    </div>
  )
}
