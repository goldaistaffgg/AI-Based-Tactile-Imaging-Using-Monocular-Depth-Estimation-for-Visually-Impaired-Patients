"use client"

import { useCallback } from "react"
import * as THREE from "three"
import { 
  Settings, 
  Download, 
  Grid3X3, 
  Layers, 
  FlipVertical,
  Box,
  Palette,
  Sun,
  Mountain
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useConverterStore, type TextureMode } from "@/lib/converter-store"
import { exportToSTL, estimateSTLSize } from "@/lib/stl-exporter"

interface ControlsPanelProps {
  meshRef: THREE.Mesh | null
}

const textureModeOptions: { value: TextureMode; label: string; description: string }[] = [
  { value: "original", label: "Original Photo", description: "Uses your uploaded image" },
  { value: "depth", label: "Ocean Depth", description: "Blue gradient based on depth" },
  { value: "heightmap", label: "Elevation Map", description: "Green to snow white gradient" },
  { value: "terrain", label: "Terrain Colors", description: "Water, grass, mountains, snow" },
  { value: "thermal", label: "Thermal Vision", description: "Heat map style coloring" },
]

export function ControlsPanel({ meshRef }: ControlsPanelProps) {
  const {
    status,
    depthScale,
    meshResolution,
    invertDepth,
    showWireframe,
    addBase,
    baseThickness,
    textureMode,
    smoothNormals,
    ambientOcclusion,
    setDepthScale,
    setMeshResolution,
    setInvertDepth,
    setShowWireframe,
    setAddBase,
    setBaseThickness,
    setTextureMode,
    setSmoothNormals,
    setAmbientOcclusion,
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

      <div className="flex flex-col gap-5 flex-1 overflow-y-auto pr-1">
        {/* Texture Mode */}
        <div className="flex flex-col gap-3">
          <Label className="text-xs flex items-center gap-2">
            <Palette className="h-3.5 w-3.5 text-muted-foreground" />
            Texture Style
          </Label>
          <Select
            value={textureMode}
            onValueChange={(value) => setTextureMode(value as TextureMode)}
            disabled={!isReady}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select texture style" />
            </SelectTrigger>
            <SelectContent>
              {textureModeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex flex-col">
                    <span>{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Depth Scale */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs flex items-center gap-2">
              <Mountain className="h-3.5 w-3.5 text-muted-foreground" />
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

        {/* Smooth Normals */}
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs flex items-center gap-2">
            <Sun className="h-3.5 w-3.5 text-muted-foreground" />
            Enhanced Lighting
          </Label>
          <Switch
            checked={smoothNormals}
            onCheckedChange={setSmoothNormals}
            disabled={!isReady}
          />
        </div>

        {/* Ambient Occlusion */}
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-muted-foreground" />
            Ambient Occlusion
          </Label>
          <Switch
            checked={ambientOcclusion}
            onCheckedChange={setAmbientOcclusion}
            disabled={!isReady}
          />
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
