"use client"

import { useConverterStore } from "@/lib/converter-store"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, XCircle, Loader2 } from "lucide-react"

export function ProcessingStatus() {
  const { status, progress, error } = useConverterStore()

  if (status === 'idle') return null

  const statusConfig = {
    'uploading': { label: 'Uploading image...', color: 'text-primary' },
    'processing': { label: 'Analyzing depth with AI...', color: 'text-primary' },
    'generating-mesh': { label: 'Generating 3D mesh...', color: 'text-primary' },
    'complete': { label: 'Model ready!', color: 'text-green-500' },
    'error': { label: error || 'An error occurred', color: 'text-destructive' },
  }

  const config = statusConfig[status]
  const isProcessing = ['uploading', 'processing', 'generating-mesh'].includes(status)

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border">
      {isProcessing && (
        <Loader2 className="h-4 w-4 text-primary animate-spin" />
      )}
      {status === 'complete' && (
        <CheckCircle className="h-4 w-4 text-green-500" />
      )}
      {status === 'error' && (
        <XCircle className="h-4 w-4 text-destructive" />
      )}
      
      <div className="flex-1">
        <p className={`text-xs font-medium ${config.color}`}>{config.label}</p>
        {isProcessing && (
          <Progress value={progress} className="h-1 mt-2" />
        )}
      </div>
    </div>
  )
}
