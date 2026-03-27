"use client"

import { Suspense, useRef, useState, useCallback } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment, Grid, PerspectiveCamera } from "@react-three/drei"
import * as THREE from "three"
import { DepthMesh } from "./depth-mesh"
import { useConverterStore } from "@/lib/converter-store"
import { Box, RotateCcw, ZoomIn, ZoomOut } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ModelViewerProps {
  onMeshReady?: (mesh: THREE.Mesh) => void
}

function Scene({ onMeshReady }: { onMeshReady?: (mesh: THREE.Mesh) => void }) {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.5, 1.5]} fov={50} />
      <OrbitControls 
        enableDamping 
        dampingFactor={0.05}
        minDistance={0.5}
        maxDistance={5}
      />
      
      <ambientLight intensity={0.4} />
      <directionalLight 
        position={[5, 5, 5]} 
        intensity={1} 
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-5, 3, -5]} intensity={0.3} />
      
      <Suspense fallback={null}>
        <DepthMesh onMeshReady={onMeshReady} />
      </Suspense>
      
      <Grid 
        position={[0, -0.3, 0]} 
        args={[10, 10]} 
        cellSize={0.1} 
        cellThickness={0.5}
        cellColor="#444444"
        sectionSize={0.5}
        sectionThickness={1}
        sectionColor="#666666"
        fadeDistance={5}
        fadeStrength={1}
        followCamera={false}
      />
      
      <Environment preset="studio" />
    </>
  )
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
          style={{
            clipPath: `polygon(0 0, 100% 0, 100% ${progress}%, 0 ${progress}%)`
          }}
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
  const canvasRef = useRef<HTMLCanvasElement>(null)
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
          <Canvas
            key={cameraKey}
            ref={canvasRef}
            shadows
            gl={{ 
              preserveDrawingBuffer: true,
              antialias: true 
            }}
          >
            <Scene onMeshReady={onMeshReady} />
          </Canvas>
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
