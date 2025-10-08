import { create } from 'zustand'
import { VideoProcessingJob, VideoSegment, ProcessingStatus } from '@/types'

interface VideoState {
  currentJob: VideoProcessingJob | null
  isProcessing: boolean
  uploadProgress: number
  processingProgress: number
  etaMinutes: number | null
  segments: VideoSegment[]
  error: string | null
  
  // Actions
  setCurrentJob: (job: VideoProcessingJob | null) => void
  setProcessing: (processing: boolean) => void
  setUploadProgress: (progress: number) => void
  setProcessingProgress: (progress: number) => void
  setEtaMinutes: (eta: number | null) => void
  setSegments: (segments: VideoSegment[]) => void
  setError: (error: string | null) => void
  updateJobStatus: (status: ProcessingStatus, progress?: number) => void
  reset: () => void
}

export const useVideoStore = create<VideoState>((set) => ({
  currentJob: null,
  isProcessing: false,
  uploadProgress: 0,
  processingProgress: 0,
  etaMinutes: null,
  segments: [],
  error: null,

  setCurrentJob: (job) => set({ currentJob: job }),
  setProcessing: (processing) => set({ isProcessing: processing }),
  setUploadProgress: (progress) => set({ uploadProgress: progress }),
  setProcessingProgress: (progress) => set({ processingProgress: progress }),
  setEtaMinutes: (eta) => set({ etaMinutes: eta }),
  setSegments: (segments) => set({ segments }),
  setError: (error) => set({ error }),
  
  updateJobStatus: (status, progress) => set((state) => ({
    currentJob: state.currentJob ? { ...state.currentJob, status, progress: progress || state.currentJob.progress } : null,
    isProcessing: status === 'processing' || status === 'exporting',
    processingProgress: progress || state.processingProgress
  })),
  
  reset: () => set({
    currentJob: null,
    isProcessing: false,
    uploadProgress: 0,
    processingProgress: 0,
    etaMinutes: null,
    segments: [],
    error: null
  })
}))


