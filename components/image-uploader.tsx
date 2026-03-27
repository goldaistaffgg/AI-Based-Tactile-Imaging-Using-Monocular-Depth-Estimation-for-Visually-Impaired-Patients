"use client"

import { useCallback, useState } from "react"
import { Upload, Image as ImageIcon, X, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useConverterStore } from "@/lib/converter-store"
import { estimateDepth } from "@/lib/depth-estimator"
import { cn } from "@/lib/utils"

export function ImageUploader() {
  const [isDragging, setIsDragging] = useState(false)
  const { 
    originalImage, 
    depthMap,
    status, 
    error,
    setOriginalImage, 
    setDepthMap,
    setStatus, 
    setError,
    setProgress,
    setModelLoadProgress,
    setLoadingFile,
    reset 
  } = useConverterStore()

  const processImage = useCallback(async (imageDataUrl: string) => {
    setOriginalImage(imageDataUrl)
    setStatus('loading-model')
    setProgress(0)
    setModelLoadProgress(0)
    setLoadingFile(null)
    setError(null)

    try {
      // Run browser-based depth estimation with transformers.js
      const depthMapUrl = await estimateDepth(imageDataUrl, (progress) => {
        if (progress.status === 'loading') {
          setStatus('loading-model')
          setModelLoadProgress(progress.progress || 0)
          if (progress.file) {
            // Extract just the filename from the path
            const fileName = progress.file.split('/').pop() || progress.file
            setLoadingFile(fileName)
          }
        } else if (progress.status === 'processing') {
          setStatus('processing')
          setProgress(progress.progress || 50)
        }
      })

      setDepthMap(depthMapUrl)
      setProgress(100)
      setStatus('generating-mesh')
      
      // Small delay then set to complete
      setTimeout(() => {
        setStatus('complete')
      }, 500)
    } catch (err) {
      console.error('Depth estimation error:', err)
      setError(err instanceof Error ? err.message : 'An error occurred during depth estimation')
      setStatus('error')
    }
  }, [setOriginalImage, setDepthMap, setStatus, setError, setProgress, setModelLoadProgress, setLoadingFile])

  const handleFileChange = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be less than 10MB')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result as string
      processImage(result)
    }
    reader.readAsDataURL(file)
  }, [processImage, setError])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const file = e.dataTransfer.files[0]
    if (file) {
      handleFileChange(file)
    }
  }, [handleFileChange])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileChange(file)
    }
  }, [handleFileChange])

  const handleReset = useCallback(() => {
    reset()
  }, [reset])

  if (originalImage) {
    return (
      <div className="flex flex-col gap-4 h-full">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">Source Image</h3>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleReset}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        </div>
        
        <div className="flex-1 flex flex-col gap-4 min-h-0">
          <div className="relative flex-1 rounded-lg overflow-hidden border border-border bg-secondary/50">
            <img 
              src={originalImage} 
              alt="Uploaded image" 
              className="w-full h-full object-contain"
            />
          </div>
          
          {depthMap && (
            <div className="flex-1 flex flex-col gap-2">
              <h4 className="text-xs font-medium text-muted-foreground">Depth Map</h4>
              <div className="relative flex-1 rounded-lg overflow-hidden border border-border bg-secondary/50">
                <img 
                  src={depthMap} 
                  alt="Depth map" 
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <h3 className="text-sm font-medium text-foreground">Upload Image</h3>
      
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "flex-1 flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed transition-all cursor-pointer",
          isDragging 
            ? "border-primary bg-primary/10" 
            : "border-border hover:border-primary/50 hover:bg-secondary/50",
          status === 'processing' && "pointer-events-none opacity-70"
        )}
      >
        <input
          type="file"
          accept="image/*"
          onChange={handleInputChange}
          className="hidden"
          id="image-upload"
          disabled={status === 'processing' || status === 'loading-model'}
        />
        <label 
          htmlFor="image-upload" 
          className="flex flex-col items-center gap-4 cursor-pointer p-8"
        >
          <div className={cn(
            "p-4 rounded-full transition-colors",
            isDragging ? "bg-primary/20" : "bg-secondary"
          )}>
            {isDragging ? (
              <ImageIcon className="h-8 w-8 text-primary" />
            ) : (
              <Upload className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">
              {isDragging ? "Drop your image here" : "Drag and drop an image"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              or click to browse (PNG, JPG, WEBP up to 10MB)
            </p>
          </div>

          <Button variant="secondary" size="sm" disabled={status === 'processing' || status === 'loading-model'}>
            Select Image
          </Button>
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10 border border-destructive/20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
