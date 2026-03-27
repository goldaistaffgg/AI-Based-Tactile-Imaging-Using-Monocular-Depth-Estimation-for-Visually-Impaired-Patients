"use client"

// This component MUST only be imported dynamically with ssr: false
// All React Three Fiber imports are isolated here

import { Suspense } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment, Grid, PerspectiveCamera } from "@react-three/drei"
import { DepthMesh } from "./depth-mesh"
import type * as THREE from "three"

interface ThreeCanvasProps {
  cameraKey: number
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

export function ThreeCanvas({ cameraKey, onMeshReady }: ThreeCanvasProps) {
  return (
    <Canvas
      key={cameraKey}
      shadows
      gl={{ 
        preserveDrawingBuffer: true,
        antialias: true 
      }}
      className="w-full h-full"
    >
      <Scene onMeshReady={onMeshReady} />
    </Canvas>
  )
}

// Default export for dynamic import compatibility
export default ThreeCanvas
