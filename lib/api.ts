import axios from 'axios'
import { UploadResponse, JobStatusResponse, VideoProcessingJob } from '@/types'

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-api-domain.com' 
  : 'http://localhost:8001'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000, // 5 minutes timeout for large uploads
})

export async function uploadVideo(
  file: File, 
  onProgress?: (progress: number) => void
): Promise<UploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const progress = (progressEvent.loaded / progressEvent.total) * 100
        onProgress(progress)
      }
    },
  })

  return response.data
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const response = await api.get(`/job/${jobId}/status`)
  return response.data
}

export async function pollJobStatus(
  jobId: string, 
  onUpdate: (job: VideoProcessingJob) => void,
  currentJob?: VideoProcessingJob,
  interval: number = 2000
): Promise<void> {
  const poll = async () => {
    try {
      const status = await getJobStatus(jobId)
      
      const job: VideoProcessingJob = {
        id: status.job_id,
        filename: currentJob?.filename || '', // Preserve filename from current job
        file_path: currentJob?.file_path || '',
        status: status.status as any,
        progress: status.progress,
        eta_minutes: status.eta_minutes,
        segments: status.segments,
        error_message: status.error,
        created_at: currentJob?.created_at || new Date().toISOString()
      }
      
      onUpdate(job)
      
      // Continue polling if still processing
      if (status.status === 'processing' || status.status === 'exporting') {
        setTimeout(() => poll(), interval)
      }
    } catch (error) {
      console.error('Error polling job status:', error)
      // Retry after a longer interval on error
      setTimeout(() => poll(), interval * 2)
    }
  }
  
  poll()
}

export async function getPreview(jobId: string): Promise<string> {
  const response = await api.get(`/job/${jobId}/preview`, {
    responseType: 'blob'
  })
  
  // Create object URL for the video blob
  const blob = new Blob([response.data], { type: 'video/mp4' })
  return URL.createObjectURL(blob)
}

export async function exportVideo(jobId: string, settings: any): Promise<void> {
  await api.post(`/job/${jobId}/export`, settings)
}

export async function downloadVideo(jobId: string): Promise<Blob> {
  const response = await api.get(`/job/${jobId}/download`, {
    responseType: 'blob'
  })
  return response.data
}

export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}


