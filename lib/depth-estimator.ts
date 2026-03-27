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

  // The result.depth is a RawImage object with width, height, channels, and data properties
  const depthImage = result.depth as RawImage

  // Get the depth map as a data URL directly from the RawImage
  const depthDataUrl = depthImage.toDataURL()

  onProgress?.({ status: "complete", progress: 100 })

  return depthDataUrl
}

export function isModelLoaded(): boolean {
  return depthPipeline !== null
}

export function isModelLoading(): boolean {
  return isLoading
}
