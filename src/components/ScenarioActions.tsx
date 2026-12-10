import { useRef, useState } from 'react'
import { Download, FileDown, RotateCcw, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ComparisonResult } from '@/lib/calculator'
import { exportPdfReport } from '@/lib/pdfReport'
import {
  downloadScenarioJson,
  parseScenarioJson,
  type ScenarioData,
} from '@/lib/scenarioJson'

interface ScenarioActionsProps {
  scenario: ScenarioData
  comparison: ComparisonResult
  onImport: (data: ScenarioData) => void
  onReset: () => void
}

export function ScenarioActions({
  scenario,
  comparison,
  onImport,
  onReset,
}: ScenarioActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const handleFile = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = parseScenarioJson(text)
      if (!parsed.ok) {
        setFeedback({ type: 'error', message: parsed.error })
        return
      }
      onImport(parsed.data)
      setFeedback({
        type: 'success',
        message: `Loaded scenario from "${file.name}".`,
      })
    } catch {
      setFeedback({
        type: 'error',
        message: 'Could not read the selected file.',
      })
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      void handleFile(file)
    }
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void handleFile(file)
    }
  }

  const handleExportPdf = async () => {
    setIsExportingPdf(true)
    try {
      await exportPdfReport(scenario, comparison)
      setFeedback({
        type: 'success',
        message: 'PDF report downloaded.',
      })
    } catch {
      setFeedback({
        type: 'error',
        message: 'Failed to generate PDF report.',
      })
    } finally {
      setIsExportingPdf(false)
    }
  }

  return (
    <div className="space-y-2 print:hidden">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
          isDragging
            ? 'border-primary bg-accent/50'
            : 'border-dashed border-border bg-card'
        }`}
      >
        <div className="text-sm text-muted-foreground">
          Save or reload your scenario as JSON (or drag &amp; drop a{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">.json</code>{' '}
          file here).
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleInputChange}
            className="hidden"
            aria-label="Upload scenario JSON file"
          />

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => downloadScenarioJson(scenario)}
            className="gap-1.5"
          >
            <Download className="size-4" />
            Download JSON
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isExportingPdf}
            onClick={() => void handleExportPdf()}
            className="gap-1.5"
          >
            <FileDown className="size-4" />
            {isExportingPdf ? 'Exporting...' : 'Export PDF'}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="gap-1.5"
          >
            <Upload className="size-4" />
            Upload JSON
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onReset()
              setFeedback({
                type: 'success',
                message: 'Reset to default scenario.',
              })
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-4" />
            Reset
          </Button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs ${
            feedback.type === 'error'
              ? 'text-destructive'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {feedback.message}
        </p>
      )}
    </div>
  )
}
