'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileVideo, AlertCircle, CheckCircle } from 'lucide-react'
import { useVideoStore } from '@/store/videoStore'
import { uploadVideo, pollJobStatus } from '@/lib/api'
import toast from 'react-hot-toast'

export function VideoUpload() {
  const { 
    currentJob, 
    isProcessing, 
    uploadProgress, 
    setCurrentJob, 
    setProcessing, 
    setUploadProgress,
    setError 
  } = useVideoStore()
  
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    // Validate file
    if (!file.name.endsWith('.mp4')) {
      toast.error('Please upload an MP4 file')
      return
    }

    if (file.size > 10 * 1024 * 1024 * 1024) { // 10GB limit
      toast.error('File size must be less than 10GB')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    try {
      // Upload file
      const response = await uploadVideo(file, (progress) => {
        setUploadProgress(progress)
      })

      if (response.job_id) {
        setCurrentJob({
          id: response.job_id,
          filename: file.name,
          file_path: '',
          status: 'uploaded' as any,
          progress: 0,
          created_at: new Date().toISOString()
        })

        setProcessing(true)
        toast.success('Video uploaded successfully! Processing started...')

        // Start polling for job status
        pollJobStatus(response.job_id, (job) => {
          setCurrentJob(job)
          if (job.status === 'completed' || job.status === 'error') {
            setProcessing(false)
            if (job.status === 'error') {
              setError(job.error_message || 'Processing failed')
              toast.error('Processing failed')
            } else {
              toast.success('Processing completed!')
            }
          }
        }, currentJob)
      }
    } catch (error) {
      console.error('Upload error:', error)
      setError(error instanceof Error ? error.message : 'Upload failed')
      toast.error('Upload failed')
    } finally {
      setIsUploading(false)
    }
  }, [setCurrentJob, setProcessing, setUploadProgress, setError])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4']
    },
    multiple: false,
    disabled: isUploading || isProcessing
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Upload Your Movie Reaction Video
        </h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Upload your OBS-recorded MP4 file and let our AI automatically create 
          professional ABAB reaction edits with movie segments and webcam focus.
        </p>
      </div>

      <div className="card">
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200
            ${isDragActive 
              ? 'border-primary-500 bg-primary-50' 
              : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
            }
            ${isUploading || isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center space-y-4">
            {isUploading ? (
              <>
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                  <Upload className="w-8 h-8 text-primary-600 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Uploading...</h3>
                  <p className="text-gray-600">Please wait while your video is uploaded</p>
                </div>
                <div className="w-full max-w-md">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{uploadProgress.toFixed(1)}% uploaded</p>
                </div>
              </>
            ) : isProcessing ? (
              <>
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <FileVideo className="w-8 h-8 text-blue-600 animate-pulse-slow" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Processing Video...</h3>
                  <p className="text-gray-600">AI is analyzing your video and creating ABAB segments</p>
                </div>
                {currentJob && (
                  <div className="w-full max-w-md">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill bg-blue-600" 
                        style={{ width: `${currentJob.progress}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {currentJob.progress.toFixed(1)}% complete
                      {currentJob.eta_minutes && ` • ~${Math.round(currentJob.eta_minutes)} min left`}
                    </p>
                  </div>
                )}
              </>
            ) : currentJob?.status === 'completed' ? (
              <>
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Processing Complete!</h3>
                  <p className="text-gray-600">Your video has been analyzed and segmented</p>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                  <Upload className="w-8 h-8 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {isDragActive ? 'Drop your video here' : 'Drag & drop your MP4 file here'}
                  </h3>
                  <p className="text-gray-600">or click to browse files</p>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Supports files up to 10GB</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>2-3 hour videos supported</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>MP4 format required</span>
          </div>
        </div>

        {currentJob && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileVideo className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="font-medium text-gray-900">{currentJob.filename}</p>
                  <p className="text-sm text-gray-600">
                    {formatFileSize(0)} • {currentJob.status}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {currentJob.progress.toFixed(1)}%
                </p>
                {currentJob.eta_minutes && (
                  <p className="text-xs text-gray-600">
                    ~{Math.round(currentJob.eta_minutes)} min left
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


