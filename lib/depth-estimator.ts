import { pipeline, env, RawImage, type DepthEstimationPipeline } from "@huggingface/transformers"

// Configure transformers.js for browser usage
env.allowLocalModels = false
env.useBrowserCache = true

let depthPipeline: DepthEstimationPipeline | null = null
let isLoading = false
let loadPromise: Promise<DepthEstimationPipeline> | null = null

export type ProgressCallback = (progress: {
  status: string
  progress?: number
  file?: string
}) => void

async function loadPipeline(onProgress?: ProgressCallback): Promise<DepthEstimationPipeline> {
  if (depthPipeline) {
    console.log("[v0] Using cached pipeline")
    return depthPipeline
  }

  if (loadPromise) {
    console.log("[v0] Pipeline already loading, reusing promise")
    return loadPromise
  }

  isLoading = true
  console.log("[v0] Starting pipeline load...")

  // Try WASM directly as it's more compatible
  loadPromise = pipeline("depth-estimation", "onnx-community/depth-anything-v2-small", {
    dtype: "q4",
    device: "wasm",
    progress_callback: (progress) => {
      console.log("[v0] Pipeline load progress:", progress)
      onProgress?.(progress)
    },
  }) as Promise<DepthEstimationPipeline>

  try {
    depthPipeline = await loadPromise
    console.log("[v0] Pipeline loaded successfully")
    return depthPipeline
  } catch (error) {
    console.error("[v0] Pipeline load failed:", error)
    loadPromise = null
    throw error
  } finally {
    isLoading = false
  }
}

// Convert RawImage to data URL using canvas
function rawImageToDataURL(rawImage: { data: Uint8Array; width: number; height: number; channels: number }): string {
  const { data, width, height, channels } = rawImage
  
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")!
  const imageData = ctx.createImageData(width, height)

  // Handle different channel counts
  if (channels === 1) {
    // Grayscale - expand to RGBA
    for (let i = 0; i < data.length; i++) {
      const idx = i * 4
      imageData.data[idx] = data[i]     // R
      imageData.data[idx + 1] = data[i] // G
      imageData.data[idx + 2] = data[i] // B
      imageData.data[idx + 3] = 255     // A
    }
  } else if (channels === 3) {
    // RGB - add alpha
    for (let i = 0; i < width * height; i++) {
      const srcIdx = i * 3
      const dstIdx = i * 4
      imageData.data[dstIdx] = data[srcIdx]         // R
      imageData.data[dstIdx + 1] = data[srcIdx + 1] // G
      imageData.data[dstIdx + 2] = data[srcIdx + 2] // B
      imageData.data[dstIdx + 3] = 255              // A
    }
  } else if (channels === 4) {
    // RGBA - direct copy
    imageData.data.set(data)
  }

  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL("image/png")
}

export async function estimateDepth(
  imageDataUrl: string,
  onProgress?: ProgressCallback
): Promise<string> {
  onProgress?.({ status: "loading", progress: 0 })

  const pipe = await loadPipeline((progress) => {
    if (progress.status === "progress" && progress.progress !== undefined) {
      onProgress?.({
        status: "loading",
        progress: progress.progress,
        file: progress.file,
      })
    }
  })

  onProgress?.({ status: "processing", progress: 50 })

  // Load the image
  console.log("[v0] Loading image from URL...")
  const image = await RawImage.fromURL(imageDataUrl)
  console.log("[v0] Image loaded:", { width: image.width, height: image.height, channels: image.channels })

  // Run depth estimation
  console.log("[v0] Running depth estimation...")
  const result = await pipe(image)
  console.log("[v0] Depth estimation result:", result)
  console.log("[v0] Result.depth type:", typeof result.depth)
  console.log("[v0] Result.depth properties:", result.depth ? Object.keys(result.depth) : "null")

  onProgress?.({ status: "processing", progress: 80 })

  // The result.depth is a RawImage object - need to handle it properly
  const depthOutput = result.depth
  
  // Check if depth has a toDataURL method (RawImage in newer versions)
  if (depthOutput && typeof (depthOutput as any).toDataURL === "function") {
    console.log("[v0] Using toDataURL method")
    const depthDataUrl = await (depthOutput as any).toDataURL()
    onProgress?.({ status: "complete", progress: 100 })
    return depthDataUrl
  }
  
  // Check if it has toCanvas method
  if (depthOutput && typeof (depthOutput as any).toCanvas === "function") {
    console.log("[v0] Using toCanvas method")
    const canvas = (depthOutput as any).toCanvas()
    const depthDataUrl = canvas.toDataURL("image/png")
    onProgress?.({ status: "complete", progress: 100 })
    return depthDataUrl
  }
  
  // Fallback: manual conversion from raw data
  console.log("[v0] Using manual conversion")
  const depthImage = depthOutput as { data: Uint8Array; width: number; height: number; channels: number }
  console.log("[v0] Depth image:", { width: depthImage.width, height: depthImage.height, channels: depthImage.channels, dataLength: depthImage.data?.length })

  // Convert to data URL using canvas
  const depthDataUrl = rawImageToDataURL(depthImage)

  onProgress?.({ status: "complete", progress: 100 })

  return depthDataUrl
}

export function isModelLoaded(): boolean {
  return depthPipeline !== null
}

export function isModelLoading(): boolean {
  return isLoading
}
