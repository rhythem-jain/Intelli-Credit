'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, FileSpreadsheet, Image, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { ClassificationReview } from './ClassificationReview'
import { useDocumentStore, type DocumentEntry } from '@/lib/store'

interface Props {
  companyId: string
}

interface UploadingFile {
  id: string
  file: File
  status: 'uploading' | 'extracting' | 'classifying' | 'done' | 'error'
  progress: number
  error?: string
}

export function DocumentUpload({ companyId }: Props) {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
  const addDocument = useDocumentStore((s) => s.addDocument)

  const processFile = useCallback(async (file: File) => {
    const fileId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
    const uploadingFile: UploadingFile = { id: fileId, file, status: 'uploading', progress: 0 }
    setUploadingFiles((prev) => [...prev, uploadingFile])

    try {
      // Step 1: Upload & Extract
      setUploadingFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, status: 'extracting', progress: 30 } : f))

      const formData = new FormData()
      formData.append('file', file)
      const extractRes = await fetch('/api/extract', { method: 'POST', body: formData })
      const extractData = await extractRes.json()

      if (extractData.fallback) {
        toast.info('Using cached analysis — AI service temporarily unavailable')
      }

      // Step 2: Classify
      setUploadingFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, status: 'classifying', progress: 70 } : f))

      const textPreview = typeof extractData.extraction === 'string'
        ? extractData.extraction.substring(0, 2000)
        : JSON.stringify(extractData.extraction).substring(0, 2000)

      let classification = {
        category: extractData.extraction?.documentType || 'annual_report',
        confidence: extractData.extraction?.confidence || 0.7,
        reasoning: 'Classified based on document content analysis',
        suggestedName: file.name,
      }

      try {
        const classifyRes = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, textPreview }),
        })
        if (classifyRes.ok) {
          const classifyData = await classifyRes.json()
          if (classifyData.classification) classification = classifyData.classification
        }
      } catch {
        // Use extraction-based classification as fallback
      }

      // Store document
      const doc: DocumentEntry = {
        id: fileId,
        companyId,
        fileName: file.name,
        fileType: file.name.split('.').pop() || 'pdf',
        fileSize: file.size,
        uploadedAt: new Date().toISOString(),
        classification,
        classificationStatus: 'pending',
        extraction: extractData.extraction,
        extractionStatus: 'done',
      }
      addDocument(doc)

      setUploadingFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, status: 'done', progress: 100 } : f))
      toast.success(`${file.name} processed successfully`)
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Upload failed'
      setUploadingFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, status: 'error', error: errMsg } : f))
      toast.error(`Failed to process ${file.name}`)
    }
  }, [companyId, addDocument])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const filesToProcess = acceptedFiles.slice(0, 5)
    filesToProcess.forEach(processFile)
  }, [processFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxFiles: 5,
  })

  const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase()
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-red-400" />
    if (['xlsx', 'xls', 'csv'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-green-400" />
    return <Image className="w-5 h-5 text-blue-400" />
  }

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`glass-dropzone ${isDragActive ? 'glass-dropzone-active' : ''}`}
      >
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 text-white/30 mx-auto mb-3" />
        <p className="text-white/60 text-sm">
          {isDragActive ? 'Drop files here...' : 'Drag & drop financial documents, or click to browse'}
        </p>
        <p className="text-white/30 text-xs mt-1">PDF, Excel, CSV, or Images — max 5 files</p>
      </div>

      {/* Uploading Files */}
      <AnimatePresence>
        {uploadingFiles.map((uf) => (
          <motion.div
            key={uf.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              {getFileIcon(uf.file.name)}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{uf.file.name}</p>
                <p className="text-xs text-white/40">
                  {uf.status === 'uploading' && 'Uploading...'}
                  {uf.status === 'extracting' && 'Extracting data...'}
                  {uf.status === 'classifying' && 'Classifying document...'}
                  {uf.status === 'done' && 'Complete'}
                  {uf.status === 'error' && uf.error}
                </p>
              </div>
              {(uf.status === 'uploading' || uf.status === 'extracting' || uf.status === 'classifying') && (
                <Loader2 className="w-4 h-4 text-[#0A84FF] animate-spin" />
              )}
              {uf.status === 'done' && <CheckCircle2 className="w-4 h-4 text-[#32D74B]" />}
              {uf.status === 'error' && <AlertCircle className="w-4 h-4 text-[#FF453A]" />}
            </div>
            <div className="glass-progress mt-2">
              <motion.div
                className="glass-progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${uf.progress}%` }}
              />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Classification Review */}
      <ClassificationReview companyId={companyId} />
    </div>
  )
}
