'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, ArrowRight } from 'lucide-react'

const SCHEMAS: Record<string, Array<{ field: string; type: string }>> = {
  alm: [
    { field: 'maturity_bucket', type: 'string' },
    { field: 'asset_amount', type: 'number' },
    { field: 'liability_amount', type: 'number' },
    { field: 'gap', type: 'number' },
    { field: 'cumulative_gap', type: 'number' },
    { field: 'interest_rate_sensitivity', type: 'string' },
  ],
  shareholding: [
    { field: 'shareholder_name', type: 'string' },
    { field: 'category', type: 'string' },
    { field: 'shares_held', type: 'number' },
    { field: 'percentage', type: 'number' },
    { field: 'pledge_percentage', type: 'number' },
    { field: 'change_from_previous', type: 'number' },
  ],
  borrowing: [
    { field: 'lender_name', type: 'string' },
    { field: 'facility_type', type: 'string' },
    { field: 'fund_based', type: 'string' },
    { field: 'sanctioned_limit', type: 'number' },
    { field: 'outstanding', type: 'number' },
    { field: 'interest_rate', type: 'number' },
    { field: 'maturity_date', type: 'string' },
  ],
  annual_report: [
    { field: 'line_item', type: 'string' },
    { field: 'fy_current', type: 'number' },
    { field: 'fy_previous', type: 'number' },
    { field: 'fy_before', type: 'number' },
    { field: 'category', type: 'string' },
  ],
  portfolio: [
    { field: 'segment', type: 'string' },
    { field: 'outstanding_amount', type: 'number' },
    { field: 'dpd_0_30', type: 'number' },
    { field: 'dpd_31_60', type: 'number' },
    { field: 'dpd_61_90', type: 'number' },
    { field: 'dpd_90_plus', type: 'number' },
    { field: 'npa_percentage', type: 'number' },
    { field: 'provision_amount', type: 'number' },
  ],
}

interface Props {
  documentType: string
  extractedTables: Array<{ tableName: string; headers: string[]; rows: unknown[][] }>
  onConfirm: (mappedData: unknown) => void
}

function fuzzyMatch(source: string, target: string): number {
  const s = source.toLowerCase().replace(/[^a-z0-9]/g, '')
  const t = target.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (s === t) return 1
  if (s.includes(t) || t.includes(s)) return 0.8
  // Simple character overlap scoring
  const sChars = new Set(s.split(''))
  const tChars = new Set(t.split(''))
  const overlap = [...sChars].filter((c) => tChars.has(c)).length
  return overlap / Math.max(sChars.size, tChars.size)
}

export function SchemaMapper({ documentType, extractedTables, onConfirm }: Props) {
  const schema = SCHEMAS[documentType] || SCHEMAS['annual_report']!
  const table = extractedTables[0]

  const autoMappings = useMemo(() => {
    if (!table) return {}
    const mappings: Record<number, string> = {}
    for (let i = 0; i < table.headers.length; i++) {
      const header = table.headers[i] || ''
      let bestMatch = ''
      let bestScore = 0.3 // minimum threshold
      for (const field of schema) {
        const score = fuzzyMatch(header, field.field)
        if (score > bestScore) {
          bestScore = score
          bestMatch = field.field
        }
      }
      if (bestMatch) mappings[i] = bestMatch
    }
    return mappings
  }, [table, schema])

  const [mappings, setMappings] = useState<Record<number, string>>(autoMappings)

  if (!table) {
    return (
      <div className="glass-card p-6 text-center text-white/40">
        <p>No tables extracted from this document.</p>
      </div>
    )
  }

  const mappedCount = Object.values(mappings).filter((v) => v && v !== '__ignore__').length
  const totalFields = schema.length
  const mappedPct = Math.round((mappedCount / totalFields) * 100)

  const handleConfirm = () => {
    const mappedRows = table.rows.map((row) => {
      const obj: Record<string, unknown> = {}
      for (const [colIdx, fieldName] of Object.entries(mappings)) {
        if (fieldName && fieldName !== '__ignore__') {
          obj[fieldName] = row[Number(colIdx)]
        }
      }
      return obj
    })
    onConfirm(mappedRows)
  }

  return (
    <div className="space-y-4">
      {/* Table Preview */}
      <div className="glass-card p-4 overflow-x-auto">
        <h4 className="text-sm font-semibold text-white/60 mb-3">{table.tableName || 'Extracted Table'} — Preview</h4>
        <table className="glass-table">
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.slice(0, 5).map((row, ri) => (
              <tr key={ri}>
                {(row as string[]).map((cell, ci) => (
                  <td key={ci}>{String(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-white/30 mt-2">Showing {Math.min(5, table.rows.length)} of {table.rows.length} rows</p>
      </div>

      {/* Schema Mapping */}
      <div className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-white/60">Schema Mapping</h4>
          <span className="glass-badge glass-badge-blue">
            Auto-mapped {mappedCount}/{totalFields} fields ({mappedPct}%)
          </span>
        </div>

        <div className="space-y-2">
          {table.headers.map((header, colIdx) => (
            <motion.div
              key={colIdx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: colIdx * 0.05 }}
              className="flex items-center gap-3"
            >
              <div className="flex-1 text-sm text-white/60 truncate">{header}</div>
              <ArrowRight className="w-4 h-4 text-white/20 flex-shrink-0" />
              <select
                className="glass-select text-sm flex-1"
                value={mappings[colIdx] || '__ignore__'}
                onChange={(e) => setMappings({ ...mappings, [colIdx]: e.target.value })}
              >
                <option value="__ignore__">-- Ignore --</option>
                {schema.map((f) => (
                  <option key={f.field} value={f.field}>{f.field} ({f.type})</option>
                ))}
              </select>
              {mappings[colIdx] && mappings[colIdx] !== '__ignore__' && (
                <CheckCircle2 className="w-4 h-4 text-[#32D74B] flex-shrink-0" />
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Confirm */}
      <button onClick={handleConfirm} className="glass-btn glass-btn-primary w-full">
        <CheckCircle2 className="w-4 h-4" />
        Confirm Mapping
      </button>
    </div>
  )
}
