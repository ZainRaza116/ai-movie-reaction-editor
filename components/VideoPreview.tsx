'use client'

import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react'
import { useVideoStore } from '@/store/videoStore'
import { getPreview } from '@/lib/api'

export function VideoPreview() {
  const { currentJob } = useVideoStore()
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (currentJob?.status === 'completed') {
      loadPreview()
    }
  }, [currentJob])

  const loadPreview = async () => {
    if (!currentJob) return
    
    setIsLoading(true)
    try {
      const url = await getPreview(currentJob.id)
      setVideoUrl(url)
    } catch (error) {
      console.error('Error loading preview:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const togglePlayPause = () => {
    if (!videoRef.current) return
    
    if (isPlaying) {
      videoRef.current.pause()
    } else {
      videoRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const toggleMute = () => {
    if (!videoRef.current) return
    
    videoRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleTimeUpdate = () => {
    if (!videoRef.current) return
    setCurrentTime(videoRef.current.currentTime)
  }

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return
    setDuration(videoRef.current.duration)
  }

  const handleSeek = (event: React.MouseEvent) => {
    if (!videoRef.current) return
    
    const rect = event.currentTarget.getBoundingClientRect()
    const clickX = event.clientX - rect.left
    const width = rect.width
    const newTime = (clickX / width) * duration
    
    videoRef.current.currentTime = newTime
    setCurrentTime(newTime)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (!currentJob) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-gray-600">No video to preview</p>
        </div>
      </div>
    )
  }

  if (currentJob.status !== 'completed') {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="animate-pulse-slow mb-4">
            <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto"></div>
          </div>
          <p className="text-gray-600">Processing video...</p>
          <p className="text-sm text-gray-500 mt-2">
            Preview will be available once processing is complete
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Preview</h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={loadPreview}
            disabled={isLoading}
            className="btn-secondary text-sm"
          >
            {isLoading ? 'Loading...' : 'Refresh Preview'}
          </button>
        </div>
      </div>

      <div className="relative bg-black rounded-lg overflow-hidden">
        {videoUrl ? (
          <>
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-auto"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
            
            {/* Video Controls Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={togglePlayPause}
                  className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-colors"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                
                <button
                  onClick={toggleMute}
                  className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-colors"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                
                <div className="flex-1 mx-4">
                  <div
                    className="w-full h-1 bg-white/30 rounded-full cursor-pointer"
                    onClick={handleSeek}
                  >
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width: `${(currentTime / duration) * 100}%` }}
                    />
                  </div>
                </div>
                
                <div className="text-white text-sm">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
                
                <button className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-colors">
                  <Maximize className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="aspect-video flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                <Play className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600">Click "Refresh Preview" to load video</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 text-sm text-gray-600">
        <p><strong>Filename:</strong> {currentJob.filename}</p>
        <p><strong>Status:</strong> {currentJob.status}</p>
        {currentJob.segments && (
          <p><strong>Segments:</strong> {currentJob.segments.length} total</p>
        )}
      </div>
    </div>
  )
}


