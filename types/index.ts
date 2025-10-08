export enum ProcessingStatus {
  UPLOADED = "uploaded",
  PROCESSING = "processing", 
  COMPLETED = "completed",
  EXPORTING = "exporting",
  EXPORTED = "exported",
  ERROR = "error"
}

export enum SegmentType {
  MOVIE = "movie",
  REACTION = "reaction"
}

export interface VideoSegment {
  id: string
  type: SegmentType
  start_time: number
  end_time: number
  duration: number
  webcam_overlay: boolean
  blur_strength: number
  zoom_factor: number
}

export interface VideoProcessingJob {
  id: string
  filename: string
  file_path: string
  status: ProcessingStatus
  progress: number
  eta_minutes?: number
  segments?: VideoSegment[]
  error_message?: string
  created_at: string
  completed_at?: string
}

export interface VideoAnalysis {
  scene_changes: number[]
  speech_segments: Array<{
    start: number
    end: number
    confidence: number
  }>
  face_detections: Array<{
    timestamp: number
    bbox: [number, number, number, number]
    confidence: number
  }>
  video_info: {
    duration: number
    fps: number
    resolution: [number, number]
    frame_count: number
  }
}

export interface ExportSettings {
  resolution: '720p' | '1080p' | '4k'
  bitrate: 'low' | 'medium' | 'high'
  webcam_overlay_size: number
  blur_strength: number
  zoom_factor: number
  movie_segment_duration: [number, number]
  reaction_segment_duration: [number, number]
}

export interface UploadResponse {
  job_id: string
  status: string
  message: string
}

export interface JobStatusResponse {
  job_id: string
  status: string
  progress: number
  eta_minutes?: number
  segments: VideoSegment[]
  error?: string
}


