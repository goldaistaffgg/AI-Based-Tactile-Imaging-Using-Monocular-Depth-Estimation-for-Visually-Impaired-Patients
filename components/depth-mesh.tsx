"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { useConverterStore } from "@/lib/converter-store"

interface DepthMeshProps {
  onMeshReady?: (mesh: THREE.Mesh) => void
}

export function DepthMesh({ onMeshReady }: DepthMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  
  const { 
    originalImage, 
    depthMap, 
    depthScale, 
    meshResolution, 
    invertDepth,
    showWireframe,
    addBase,
    baseThickness
  } = useConverterStore()

  // Load textures
  useEffect(() => {
    if (!originalImage) return
    
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin("anonymous")
    loader.load(originalImage, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      setTexture(tex)
    })
  }, [originalImage])

  // Generate geometry from depth map
  useEffect(() => {
    if (!depthMap) {
      setGeometry(null)
      return
    }

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      // Create canvas to read depth values
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const resolution = meshResolution
      canvas.width = resolution
      canvas.height = resolution

      // Draw depth map scaled to resolution
      ctx.drawImage(img, 0, 0, resolution, resolution)
      const imageData = ctx.getImageData(0, 0, resolution, resolution)
      const data = imageData.data

      // Create geometry
      const geom = new THREE.BufferGeometry()
      const vertices: number[] = []
      const uvs: number[] = []
      const indices: number[] = []

      const aspectRatio = img.width / img.height
      const width = aspectRatio > 1 ? 1 : aspectRatio
      const height = aspectRatio > 1 ? 1 / aspectRatio : 1
      
      const scale = depthScale / 100

      // Generate vertices from depth map
      for (let y = 0; y < resolution; y++) {
        for (let x = 0; x < resolution; x++) {
          const idx = (y * resolution + x) * 4
          let depth = data[idx] / 255

          if (invertDepth) {
            depth = 1 - depth
          }

          const px = (x / (resolution - 1) - 0.5) * width
          const py = (0.5 - y / (resolution - 1)) * height
          const pz = depth * scale

          vertices.push(px, py, pz)
          uvs.push(x / (resolution - 1), 1 - y / (resolution - 1))
        }
      }

      // Generate indices for triangles
      for (let y = 0; y < resolution - 1; y++) {
        for (let x = 0; x < resolution - 1; x++) {
          const topLeft = y * resolution + x
          const topRight = topLeft + 1
          const bottomLeft = (y + 1) * resolution + x
          const bottomRight = bottomLeft + 1

          // First triangle
          indices.push(topLeft, bottomLeft, topRight)
          // Second triangle
          indices.push(topRight, bottomLeft, bottomRight)
        }
      }

      // Add base plate if requested
      if (addBase) {
        const baseZ = -baseThickness / 100
        const vertexOffset = vertices.length / 3

        // Add bottom vertices (same XY, but at base Z)
        for (let y = 0; y < resolution; y++) {
          for (let x = 0; x < resolution; x++) {
            const px = (x / (resolution - 1) - 0.5) * width
            const py = (0.5 - y / (resolution - 1)) * height

            vertices.push(px, py, baseZ)
            uvs.push(x / (resolution - 1), 1 - y / (resolution - 1))
          }
        }

        // Add bottom face indices (reversed winding)
        for (let y = 0; y < resolution - 1; y++) {
          for (let x = 0; x < resolution - 1; x++) {
            const topLeft = vertexOffset + y * resolution + x
            const topRight = topLeft + 1
            const bottomLeft = vertexOffset + (y + 1) * resolution + x
            const bottomRight = bottomLeft + 1

            indices.push(topLeft, topRight, bottomLeft)
            indices.push(topRight, bottomRight, bottomLeft)
          }
        }

        // Add side walls
        // Top edge
        for (let x = 0; x < resolution - 1; x++) {
          const topFront = x
          const topFrontNext = x + 1
          const topBack = vertexOffset + x
          const topBackNext = vertexOffset + x + 1

          indices.push(topFront, topFrontNext, topBack)
          indices.push(topFrontNext, topBackNext, topBack)
        }

        // Bottom edge
        for (let x = 0; x < resolution - 1; x++) {
          const bottomFront = (resolution - 1) * resolution + x
          const bottomFrontNext = bottomFront + 1
          const bottomBack = vertexOffset + (resolution - 1) * resolution + x
          const bottomBackNext = bottomBack + 1

          indices.push(bottomFront, bottomBack, bottomFrontNext)
          indices.push(bottomFrontNext, bottomBack, bottomBackNext)
        }

        // Left edge
        for (let y = 0; y < resolution - 1; y++) {
          const leftFront = y * resolution
          const leftFrontNext = (y + 1) * resolution
          const leftBack = vertexOffset + y * resolution
          const leftBackNext = vertexOffset + (y + 1) * resolution

          indices.push(leftFront, leftBack, leftFrontNext)
          indices.push(leftFrontNext, leftBack, leftBackNext)
        }

        // Right edge
        for (let y = 0; y < resolution - 1; y++) {
          const rightFront = y * resolution + (resolution - 1)
          const rightFrontNext = (y + 1) * resolution + (resolution - 1)
          const rightBack = vertexOffset + y * resolution + (resolution - 1)
          const rightBackNext = vertexOffset + (y + 1) * resolution + (resolution - 1)

          indices.push(rightFront, rightFrontNext, rightBack)
          indices.push(rightFrontNext, rightBackNext, rightBack)
        }
      }

      geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3))
      geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
      geom.setIndex(indices)
      geom.computeVertexNormals()

      setGeometry(geom)
    }
    img.src = depthMap
  }, [depthMap, depthScale, meshResolution, invertDepth, addBase, baseThickness])

  // Notify parent when mesh is ready
  useEffect(() => {
    if (meshRef.current && geometry && onMeshReady) {
      onMeshReady(meshRef.current)
    }
  }, [geometry, onMeshReady])

  const material = useMemo(() => {
    if (!texture) {
      return new THREE.MeshStandardMaterial({ 
        color: 0x888888,
        wireframe: showWireframe,
        side: THREE.DoubleSide 
      })
    }
    return new THREE.MeshStandardMaterial({ 
      map: texture,
      wireframe: showWireframe,
      side: THREE.DoubleSide 
    })
  }, [texture, showWireframe])

  if (!geometry) return null

  return (
    <mesh 
      ref={meshRef} 
      geometry={geometry} 
      material={material}
      castShadow
      receiveShadow
    />
  )
}
