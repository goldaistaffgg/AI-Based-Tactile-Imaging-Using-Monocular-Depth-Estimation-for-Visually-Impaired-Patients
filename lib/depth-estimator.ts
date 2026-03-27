"use client"

import { pipeline, env, RawImage, type DepthEstimationPipeline } from "@huggingface/transformers"

// Configure transformers.js for browser usage
env.allowLocalModels = false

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
    return depthPipeline
  }

  if (loadPromise) {
    return loadPromise
  }

  isLoading = true

  loadPromise = pipeline("depth-estimation", "onnx-community/depth-anything-v2-small", {
    dtype: "q4",
    device: "webgpu",
    progress_callback: onProgress,
  }).catch((error) => {
    // Fallback to CPU/WASM if WebGPU is not available
    console.log("[v0] WebGPU not available, falling back to WASM:", error)
    return pipeline("depth-estimation", "onnx-community/depth-anything-v2-small", {
      dtype: "q4",
      device: "wasm",
      progress_callback: onProgress,
    })
  }) as Promise<DepthEstimationPipeline>

  try {
    depthPipeline = await loadPromise
    return depthPipeline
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
  const image = await RawImage.fromURL(imageDataUrl)

  // Run depth estimation
  const result = await pipe(image)

  onProgress?.({ status: "processing", progress: 80 })

  // The result.depth is a RawImage-like object with data, width, height, channels
  const depthImage = result.depth as { data: Uint8Array; width: number; height: number; channels: number }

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
