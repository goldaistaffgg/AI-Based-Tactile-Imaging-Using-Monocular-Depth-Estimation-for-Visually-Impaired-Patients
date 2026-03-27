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
    console.log("WebGPU not available, falling back to WASM")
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

  // Get the depth tensor and convert to image
  const depthTensor = result.depth

  // Get dimensions
  const width = depthTensor.dims[1]
  const height = depthTensor.dims[0]
  const depthData = depthTensor.data as Float32Array

  // Find min and max for normalization
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < depthData.length; i++) {
    if (depthData[i] < min) min = depthData[i]
    if (depthData[i] > max) max = depthData[i]
  }

  // Create canvas and draw depth map
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")!
  const imageData = ctx.createImageData(width, height)

  // Normalize and convert to grayscale image
  const range = max - min || 1
  for (let i = 0; i < depthData.length; i++) {
    const normalized = ((depthData[i] - min) / range) * 255
    const pixel = Math.round(normalized)
    const idx = i * 4
    imageData.data[idx] = pixel // R
    imageData.data[idx + 1] = pixel // G
    imageData.data[idx + 2] = pixel // B
    imageData.data[idx + 3] = 255 // A
  }

  ctx.putImageData(imageData, 0, 0)

  onProgress?.({ status: "complete", progress: 100 })

  return canvas.toDataURL("image/png")
}

export function isModelLoaded(): boolean {
  return depthPipeline !== null
}

export function isModelLoading(): boolean {
  return isLoading
}
