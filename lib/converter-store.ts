import { create } from 'zustand'

export type ProcessingStatus = 'idle' | 'uploading' | 'loading-model' | 'processing' | 'generating-mesh' | 'complete' | 'error'

interface ConverterState {
  // Image data
  originalImage: string | null
  depthMap: string | null
  
  // Processing state
  status: ProcessingStatus
  error: string | null
  progress: number
  modelLoadProgress: number
  loadingFile: string | null
  
  // 3D settings
  depthScale: number
  meshResolution: number
  invertDepth: boolean
  showWireframe: boolean
  addBase: boolean
  baseThickness: number
  
  // Actions
  setOriginalImage: (image: string | null) => void
  setDepthMap: (depthMap: string | null) => void
  setStatus: (status: ProcessingStatus) => void
  setError: (error: string | null) => void
  setProgress: (progress: number) => void
  setModelLoadProgress: (progress: number) => void
  setLoadingFile: (file: string | null) => void
  setDepthScale: (scale: number) => void
  setMeshResolution: (resolution: number) => void
  setInvertDepth: (invert: boolean) => void
  setShowWireframe: (show: boolean) => void
  setAddBase: (add: boolean) => void
  setBaseThickness: (thickness: number) => void
  reset: () => void
}

const initialState = {
  originalImage: null,
  depthMap: null,
  status: 'idle' as ProcessingStatus,
  error: null,
  progress: 0,
  modelLoadProgress: 0,
  loadingFile: null,
  depthScale: 30,
  meshResolution: 128,
  invertDepth: false,
  showWireframe: false,
  addBase: true,
  baseThickness: 2,
}

export const useConverterStore = create<ConverterState>((set) => ({
  ...initialState,
  
  setOriginalImage: (image) => set({ originalImage: image }),
  setDepthMap: (depthMap) => set({ depthMap }),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),
  setProgress: (progress) => set({ progress }),
  setModelLoadProgress: (modelLoadProgress) => set({ modelLoadProgress }),
  setLoadingFile: (loadingFile) => set({ loadingFile }),
  setDepthScale: (depthScale) => set({ depthScale }),
  setMeshResolution: (meshResolution) => set({ meshResolution }),
  setInvertDepth: (invertDepth) => set({ invertDepth }),
  setShowWireframe: (showWireframe) => set({ showWireframe }),
  setAddBase: (addBase) => set({ addBase }),
  setBaseThickness: (baseThickness) => set({ baseThickness }),
  reset: () => set(initialState),
}))
