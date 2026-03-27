"use client"

import { useState, useCallback } from "react"
import dynamic from "next/dynamic"
import { useConverterStore } from "@/lib/converter-store"
import { Box, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import type * as THREE from "three"

const ThreeCanvas = dynamic(
  () => import("./three-canvas").then((mod) => mod.ThreeCanvas),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full bg-[#1a1a2e]">
        <div className="text-muted-foreground text-sm">Initializing 3D engine...</div>
      </div>
    )
  }
)

interface ModelViewerProps {
  onMeshReady?: (mesh: THREE.Mesh) => void
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
      <div className="p-4 rounded-full bg-secondary">
        <Box className="h-8 w-8" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-foreground">No Model Yet</p>
        <p className="text-xs mt-1">Upload an image to generate a 3D model</p>
      </div>
    </div>
  )
}

function LoadingState() {
  const { status, progress } = useConverterStore()
  
  const statusText = {
    'uploading': 'Uploading image...',
    'processing': 'Analyzing depth...',
    'generating-mesh': 'Generating 3D mesh...',
  }[status] || 'Processing...'

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-secondary" />
        <div 
          className="absolute top-0 left-0 w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin"
        />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-foreground">{statusText}</p>
        <p className="text-xs text-muted-foreground mt-1">{Math.round(progress)}% complete</p>
      </div>
    </div>
  )
}

export function ModelViewer({ onMeshReady }: ModelViewerProps) {
  const { depthMap, status } = useConverterStore()
  const [cameraKey, setCameraKey] = useState(0)

  const handleResetCamera = useCallback(() => {
    setCameraKey(prev => prev + 1)
  }, [])

  const isLoading = status === 'uploading' || status === 'processing' || status === 'generating-mesh'
  const hasModel = !!depthMap && (status === 'complete' || status === 'generating-mesh')

  return (
    <div className="relative flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-foreground">3D Preview</h3>
        {hasModel && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleResetCamera}
              title="Reset camera"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 rounded-lg overflow-hidden border border-border bg-[#1a1a2e]">
        {isLoading && !hasModel ? (
          <LoadingState />
        ) : !hasModel ? (
          <EmptyState />
        ) : (
          <ThreeCanvas cameraKey={cameraKey} onMeshReady={onMeshReady} />
        )}
      </div>
      
      {hasModel && (
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span>Drag to rotate</span>
          <span>Scroll to zoom</span>
          <span>Right-click to pan</span>
        </div>
      )}
    </div>
  )
}
