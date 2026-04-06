import type { TextureMode } from "./converter-store"

// Color gradient definitions for different texture modes
const gradients = {
  depth: [
    { pos: 0, color: [20, 20, 40] },      // Deep blue-black
    { pos: 0.25, color: [40, 80, 160] },   // Deep blue
    { pos: 0.5, color: [80, 160, 200] },   // Cyan
    { pos: 0.75, color: [160, 220, 240] }, // Light cyan
    { pos: 1, color: [240, 250, 255] },    // Near white
  ],
  heightmap: [
    { pos: 0, color: [0, 40, 0] },         // Dark green (low)
    { pos: 0.2, color: [34, 139, 34] },    // Forest green
    { pos: 0.4, color: [144, 238, 144] },  // Light green
    { pos: 0.6, color: [210, 180, 140] },  // Tan/brown
    { pos: 0.8, color: [139, 90, 43] },    // Brown
    { pos: 1, color: [255, 255, 255] },    // Snow white (high)
  ],
  terrain: [
    { pos: 0, color: [0, 50, 100] },       // Deep water
    { pos: 0.15, color: [0, 100, 180] },   // Shallow water
    { pos: 0.2, color: [238, 214, 175] },  // Beach/sand
    { pos: 0.3, color: [34, 139, 34] },    // Grass
    { pos: 0.5, color: [0, 100, 0] },      // Forest
    { pos: 0.7, color: [139, 90, 43] },    // Mountain brown
    { pos: 0.85, color: [128, 128, 128] }, // Rock gray
    { pos: 1, color: [255, 255, 255] },    // Snow
  ],
  thermal: [
    { pos: 0, color: [0, 0, 0] },          // Black (cold)
    { pos: 0.2, color: [30, 0, 100] },     // Dark purple
    { pos: 0.4, color: [120, 0, 180] },    // Purple
    { pos: 0.5, color: [200, 0, 100] },    // Magenta
    { pos: 0.6, color: [255, 50, 0] },     // Red-orange
    { pos: 0.8, color: [255, 200, 0] },    // Yellow
    { pos: 1, color: [255, 255, 255] },    // White (hot)
  ],
}

function interpolateColor(
  gradient: { pos: number; color: number[] }[],
  value: number
): [number, number, number] {
  // Clamp value between 0 and 1
  value = Math.max(0, Math.min(1, value))

  // Find the two gradient stops to interpolate between
  let lower = gradient[0]
  let upper = gradient[gradient.length - 1]

  for (let i = 0; i < gradient.length - 1; i++) {
    if (value >= gradient[i].pos && value <= gradient[i + 1].pos) {
      lower = gradient[i]
      upper = gradient[i + 1]
      break
    }
  }

  // Calculate interpolation factor
  const range = upper.pos - lower.pos
  const t = range === 0 ? 0 : (value - lower.pos) / range

  // Interpolate each color channel
  return [
    Math.round(lower.color[0] + (upper.color[0] - lower.color[0]) * t),
    Math.round(lower.color[1] + (upper.color[1] - lower.color[1]) * t),
    Math.round(lower.color[2] + (upper.color[2] - lower.color[2]) * t),
  ]
}

export function generateDepthTexture(
  depthMapDataUrl: string,
  mode: TextureMode,
  width: number,
  height: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (mode === "original") {
      resolve(depthMapDataUrl)
      return
    }

    const img = new Image()
    img.crossOrigin = "anonymous"
    
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      
      if (!ctx) {
        reject(new Error("Could not get canvas context"))
        return
      }

      // Draw depth map to canvas
      ctx.drawImage(img, 0, 0, width, height)
      const imageData = ctx.getImageData(0, 0, width, height)
      const data = imageData.data

      const gradient = gradients[mode as keyof typeof gradients]
      
      if (!gradient) {
        resolve(depthMapDataUrl)
        return
      }

      // Apply color gradient based on depth values
      for (let i = 0; i < data.length; i += 4) {
        // Get depth value (grayscale, so R=G=B)
        const depthValue = data[i] / 255
        
        // Get color from gradient
        const [r, g, b] = interpolateColor(gradient, depthValue)
        
        data[i] = r
        data[i + 1] = g
        data[i + 2] = b
        // Alpha stays the same
      }

      ctx.putImageData(imageData, 0, 0)
      resolve(canvas.toDataURL("image/png"))
    }

    img.onerror = () => {
      reject(new Error("Failed to load depth map image"))
    }

    img.src = depthMapDataUrl
  })
}

// Generate a normal map from depth map for better lighting
export function generateNormalMap(
  depthMapDataUrl: string,
  width: number,
  height: number,
  strength: number = 1.0
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      
      if (!ctx) {
        reject(new Error("Could not get canvas context"))
        return
      }

      // Draw depth map to canvas
      ctx.drawImage(img, 0, 0, width, height)
      const imageData = ctx.getImageData(0, 0, width, height)
      const data = imageData.data

      const outputData = ctx.createImageData(width, height)
      const output = outputData.data

      // Calculate normals using Sobel operator
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4

          // Sample neighboring pixels (with clamping)
          const getDepth = (px: number, py: number) => {
            px = Math.max(0, Math.min(width - 1, px))
            py = Math.max(0, Math.min(height - 1, py))
            return data[(py * width + px) * 4] / 255
          }

          // Sobel operator for X and Y gradients
          const tl = getDepth(x - 1, y - 1)
          const t = getDepth(x, y - 1)
          const tr = getDepth(x + 1, y - 1)
          const l = getDepth(x - 1, y)
          const r = getDepth(x + 1, y)
          const bl = getDepth(x - 1, y + 1)
          const b = getDepth(x, y + 1)
          const br = getDepth(x + 1, y + 1)

          // Sobel X: [-1 0 1; -2 0 2; -1 0 1]
          const dX = (tr + 2 * r + br) - (tl + 2 * l + bl)
          // Sobel Y: [-1 -2 -1; 0 0 0; 1 2 1]
          const dY = (bl + 2 * b + br) - (tl + 2 * t + tr)

          // Create normal vector
          const nx = -dX * strength
          const ny = -dY * strength
          const nz = 1.0

          // Normalize
          const len = Math.sqrt(nx * nx + ny * ny + nz * nz)
          const nnx = nx / len
          const nny = ny / len
          const nnz = nz / len

          // Convert from [-1, 1] to [0, 255]
          output[i] = Math.round((nnx + 1) * 0.5 * 255)
          output[i + 1] = Math.round((nny + 1) * 0.5 * 255)
          output[i + 2] = Math.round((nnz + 1) * 0.5 * 255)
          output[i + 3] = 255
        }
      }

      ctx.putImageData(outputData, 0, 0)
      resolve(canvas.toDataURL("image/png"))
    }

    img.onerror = () => {
      reject(new Error("Failed to load depth map image"))
    }

    img.src = depthMapDataUrl
  })
}

// Generate ambient occlusion approximation from depth map
export function generateAOMap(
  depthMapDataUrl: string,
  width: number,
  height: number,
  radius: number = 4,
  intensity: number = 1.0
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      
      if (!ctx) {
        reject(new Error("Could not get canvas context"))
        return
      }

      // Draw depth map to canvas
      ctx.drawImage(img, 0, 0, width, height)
      const imageData = ctx.getImageData(0, 0, width, height)
      const data = imageData.data

      const outputData = ctx.createImageData(width, height)
      const output = outputData.data

      // Simple SSAO approximation
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4
          const centerDepth = data[i] / 255

          let occlusion = 0
          let samples = 0

          // Sample surrounding area
          for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              if (dx === 0 && dy === 0) continue

              const nx = x + dx
              const ny = y + dy

              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const ni = (ny * width + nx) * 4
                const neighborDepth = data[ni] / 255
                
                // If neighbor is higher (closer), it occludes
                const diff = neighborDepth - centerDepth
                if (diff > 0) {
                  const dist = Math.sqrt(dx * dx + dy * dy)
                  occlusion += (diff / dist) * intensity
                }
                samples++
              }
            }
          }

          // Normalize occlusion
          const ao = Math.max(0, 1 - (occlusion / samples) * 10)
          const aoValue = Math.round(ao * 255)

          output[i] = aoValue
          output[i + 1] = aoValue
          output[i + 2] = aoValue
          output[i + 3] = 255
        }
      }

      ctx.putImageData(outputData, 0, 0)
      resolve(canvas.toDataURL("image/png"))
    }

    img.onerror = () => {
      reject(new Error("Failed to load depth map image"))
    }

    img.src = depthMapDataUrl
  })
}
