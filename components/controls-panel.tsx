"use client"

import { useCallback } from "react"
import * as THREE from "three"
import { 
  Settings, 
  Download, 
  Grid3X3, 
  Layers, 
  FlipVertical,
  Box
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useConverterStore } from "@/lib/converter-store"
import { exportToSTL, estimateSTLSize } from "@/lib/stl-exporter"

interface ControlsPanelProps {
  meshRef: THREE.Mesh | null
}

export function ControlsPanel({ meshRef }: ControlsPanelProps) {
  const {
    status,
    depthScale,
    meshResolution,
    invertDepth,
    showWireframe,
    addBase,
    baseThickness,
    setDepthScale,
    setMeshResolution,
    setInvertDepth,
    setShowWireframe,
    setAddBase,
    setBaseThickness,
  } = useConverterStore()

  const isReady = status === 'complete'
  const triangleCount = meshResolution * meshResolution * 2 * (addBase ? 3 : 1)
  const estimatedSize = estimateSTLSize(triangleCount)

  const handleExport = useCallback(() => {
    if (!meshRef) return
    exportToSTL(meshRef, `3d-model-${Date.now()}.stl`)
  }, [meshRef])

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center gap-2">
        <Settings className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-medium text-foreground">Model Settings</h3>
      </div>

      <div className="flex flex-col gap-5 flex-1">
        {/* Depth Scale */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
              Depth Scale
            </Label>
            <span className="text-xs text-muted-foreground font-mono">{depthScale}%</span>
          </div>
          <Slider
            value={[depthScale]}
            onValueChange={([value]) => setDepthScale(value)}
            min={5}
            max={100}
            step={5}
            disabled={!isReady}
          />
        </div>

        {/* Mesh Resolution */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs flex items-center gap-2">
              <Grid3X3 className="h-3.5 w-3.5 text-muted-foreground" />
              Mesh Resolution
            </Label>
            <span className="text-xs text-muted-foreground font-mono">{meshResolution}px</span>
          </div>
          <Slider
            value={[meshResolution]}
            onValueChange={([value]) => setMeshResolution(value)}
            min={32}
            max={256}
            step={32}
            disabled={!isReady}
          />
          <p className="text-xs text-muted-foreground">
            Higher = more detail, larger file
          </p>
        </div>

        {/* Invert Depth */}
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs flex items-center gap-2">
            <FlipVertical className="h-3.5 w-3.5 text-muted-foreground" />
            Invert Depth
          </Label>
          <Switch
            checked={invertDepth}
            onCheckedChange={setInvertDepth}
            disabled={!isReady}
          />
        </div>

        {/* Show Wireframe */}
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs flex items-center gap-2">
            <Grid3X3 className="h-3.5 w-3.5 text-muted-foreground" />
            Show Wireframe
          </Label>
          <Switch
            checked={showWireframe}
            onCheckedChange={setShowWireframe}
            disabled={!isReady}
          />
        </div>

        {/* Add Base */}
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs flex items-center gap-2">
            <Box className="h-3.5 w-3.5 text-muted-foreground" />
            Add Base Plate
          </Label>
          <Switch
            checked={addBase}
            onCheckedChange={setAddBase}
            disabled={!isReady}
          />
        </div>

        {/* Base Thickness */}
        {addBase && (
          <div className="flex flex-col gap-3 pl-5 border-l-2 border-border">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Base Thickness</Label>
              <span className="text-xs text-muted-foreground font-mono">{baseThickness}mm</span>
            </div>
            <Slider
              value={[baseThickness]}
              onValueChange={([value]) => setBaseThickness(value)}
              min={1}
              max={10}
              step={0.5}
              disabled={!isReady}
            />
          </div>
        )}
      </div>

      {/* Export Section */}
      <div className="pt-4 border-t border-border">
        <div className="flex flex-col gap-3">
          {isReady && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Estimated file size:</span>
              <span className="font-mono">{estimatedSize.toFixed(2)} MB</span>
            </div>
          )}
          <Button
            onClick={handleExport}
            disabled={!isReady || !meshRef}
            className="w-full"
          >
            <Download className="h-4 w-4 mr-2" />
            Export STL for 3D Printing
          </Button>
        </div>
      </div>
    </div>
  )
}
