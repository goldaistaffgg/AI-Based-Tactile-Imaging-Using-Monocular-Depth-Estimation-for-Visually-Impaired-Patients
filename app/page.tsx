"use client"

import { useState, useCallback } from "react"
import dynamic from "next/dynamic"
import * as THREE from "three"
import { Header } from "@/components/header"
import { ImageUploader } from "@/components/image-uploader"
import { ControlsPanel } from "@/components/controls-panel"
import { ProcessingStatus } from "@/components/processing-status"

const ModelViewer = dynamic(
  () => import("@/components/model-viewer").then((mod) => ({ default: mod.ModelViewer })),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full bg-[#1a1a2e] rounded-lg">
        <div className="text-muted-foreground text-sm">Loading 3D viewer...</div>
      </div>
    )
  }
)
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"

export default function Home() {
  const [meshRef, setMeshRef] = useState<THREE.Mesh | null>(null)

  const handleMeshReady = useCallback((mesh: THREE.Mesh) => {
    setMeshRef(mesh)
  }, [])

  return (
    <div className="flex flex-col h-screen bg-background">
      <Header />
      
      <main className="flex-1 min-h-0">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left Panel - Image Upload */}
          <ResizablePanel defaultSize={25} minSize={20} maxSize={35}>
            <div className="h-full p-4 border-r border-border bg-card">
              <ImageUploader />
              <div className="mt-4">
                <ProcessingStatus />
              </div>
            </div>
          </ResizablePanel>
          
          <ResizableHandle withHandle />
          
          {/* Center Panel - 3D Viewer */}
          <ResizablePanel defaultSize={50} minSize={35}>
            <div className="h-full p-4 bg-background">
              <ModelViewer onMeshReady={handleMeshReady} />
            </div>
          </ResizablePanel>
          
          <ResizableHandle withHandle />
          
          {/* Right Panel - Controls */}
          <ResizablePanel defaultSize={25} minSize={20} maxSize={35}>
            <div className="h-full p-4 border-l border-border bg-card">
              <ControlsPanel meshRef={meshRef} />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
    </div>
  )
}
