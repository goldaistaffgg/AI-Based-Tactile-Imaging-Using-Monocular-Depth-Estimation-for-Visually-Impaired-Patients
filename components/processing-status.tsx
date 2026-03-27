"use client"

import { useConverterStore } from "@/lib/converter-store"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, XCircle, Loader2, Download, Cpu } from "lucide-react"

export function ProcessingStatus() {
  const { status, progress, error, modelLoadProgress, loadingFile } = useConverterStore()

  if (status === 'idle') return null

  const statusConfig = {
    'uploading': { label: 'Uploading image...', color: 'text-primary' },
    'loading-model': { label: 'Loading AI model...', color: 'text-primary' },
    'processing': { label: 'Estimating depth...', color: 'text-primary' },
    'generating-mesh': { label: 'Generating 3D mesh...', color: 'text-primary' },
    'complete': { label: 'Model ready!', color: 'text-green-500' },
    'error': { label: error || 'An error occurred', color: 'text-destructive' },
  }

  const config = statusConfig[status]
  const isProcessing = ['uploading', 'loading-model', 'processing', 'generating-mesh'].includes(status)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border">
        {status === 'loading-model' && (
          <Download className="h-4 w-4 text-primary animate-pulse" />
        )}
        {status === 'processing' && (
          <Cpu className="h-4 w-4 text-primary animate-pulse" />
        )}
        {(status === 'uploading' || status === 'generating-mesh') && (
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
          {status === 'loading-model' && (
            <>
              <Progress value={modelLoadProgress} className="h-1 mt-2" />
              {loadingFile && (
                <p className="text-[10px] text-muted-foreground mt-1 truncate">
                  {loadingFile}
                </p>
              )}
            </>
          )}
          {status === 'processing' && (
            <Progress value={progress} className="h-1 mt-2" />
          )}
        </div>
      </div>
      
      {status === 'loading-model' && modelLoadProgress < 100 && (
        <div className="px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <p className="text-[10px] text-blue-400">
            First-time model download (~50MB). Runs locally after this!
          </p>
        </div>
      )}
    </div>
  )
}
