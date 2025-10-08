'use client'

import { useState, useRef, useEffect } from 'react'
import { Play, Pause, SkipBack, SkipForward, Scissors, Settings } from 'lucide-react'
import { useVideoStore } from '@/store/videoStore'
import { VideoSegment, SegmentType } from '@/types'

export function Timeline() {
  const { currentJob, segments, setSegments } = useVideoStore()
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const timelineRef = useRef<HTMLDivElement>(null)

  // Use segments from currentJob if available, otherwise fall back to store
  const displaySegments = currentJob?.segments || segments
  const videoDuration = displaySegments?.reduce((total, segment) => total + segment.duration, 0) || 0

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleSegmentClick = (segment: VideoSegment) => {
    setSelectedSegment(segment.id)
    setCurrentTime(segment.start_time)
  }

  const handleTimelineClick = (event: React.MouseEvent) => {
    if (!timelineRef.current) return
    
    const rect = timelineRef.current.getBoundingClientRect()
    const clickX = event.clientX - rect.left
    const timelineWidth = rect.width
    const clickTime = (clickX / timelineWidth) * videoDuration
    
    setCurrentTime(clickTime)
  }

  const handleSegmentDrag = (segmentId: string, newStartTime: number) => {
    if (!displaySegments) return
    const updatedSegments = displaySegments.map(segment => {
      if (segment.id === segmentId) {
        const duration = segment.end_time - segment.start_time
        return {
          ...segment,
          start_time: Math.max(0, newStartTime),
          end_time: Math.min(videoDuration, newStartTime + duration)
        }
      }
      return segment
    })
    setSegments(updatedSegments)
  }

  const handleSegmentResize = (segmentId: string, newDuration: number) => {
    if (!displaySegments) return
    const updatedSegments = displaySegments.map(segment => {
      if (segment.id === segmentId) {
        return {
          ...segment,
          end_time: segment.start_time + newDuration,
          duration: newDuration
        }
      }
      return segment
    })
    setSegments(updatedSegments)
  }

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  const skipToTime = (time: number) => {
    setCurrentTime(Math.max(0, Math.min(videoDuration, time)))
  }

  if (!currentJob || !displaySegments?.length) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-gray-600">No video segments available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Timeline Editor</h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Video Controls */}
      <div className="flex items-center space-x-4 mb-6">
        <button
          onClick={() => skipToTime(currentTime - 5)}
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <SkipBack className="w-5 h-5" />
        </button>
        
        <button
          onClick={togglePlayPause}
          className="p-3 bg-primary-600 hover:bg-primary-700 text-white rounded-full transition-colors"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        
        <button
          onClick={() => skipToTime(currentTime + 5)}
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <SkipForward className="w-5 h-5" />
        </button>

        <div className="flex-1 mx-4">
          <div className="text-sm text-gray-600">
            {formatTime(currentTime)} / {formatTime(videoDuration)}
          </div>
        </div>
      </div>

      {/* Timeline Track */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
          <span>Timeline</span>
          <span>{formatTime(videoDuration)}</span>
        </div>
        
        <div
          ref={timelineRef}
          className="timeline-track relative cursor-pointer"
          onClick={handleTimelineClick}
        >
          {/* Time markers */}
          <div className="absolute inset-0 flex">
            {Array.from({ length: Math.ceil(videoDuration / 30) }, (_, i) => (
              <div
                key={i}
                className="flex-1 border-r border-gray-300 relative"
                style={{ width: `${100 / Math.ceil(videoDuration / 30)}%` }}
              >
                <div className="absolute -top-6 left-0 text-xs text-gray-500">
                  {formatTime(i * 30)}
                </div>
              </div>
            ))}
          </div>

          {/* Segments */}
          {displaySegments.map((segment) => {
            const startPercent = (segment.start_time / videoDuration) * 100
            const widthPercent = (segment.duration / videoDuration) * 100
            
            return (
              <div
                key={segment.id}
                className={`
                  timeline-segment absolute top-1 bottom-1 rounded border-2 cursor-pointer transition-all duration-200
                  ${segment.type === SegmentType.MOVIE 
                    ? 'timeline-segment-movie' 
                    : 'timeline-segment-reaction'
                  }
                  ${selectedSegment === segment.id ? 'ring-2 ring-primary-500' : ''}
                `}
                style={{
                  left: `${startPercent}%`,
                  width: `${widthPercent}%`
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleSegmentClick(segment)
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center text-white text-xs font-medium">
                  {segment.type === SegmentType.MOVIE ? 'MOVIE' : 'REACTION'}
                </div>
                
                {/* Segment duration */}
                <div className="absolute -bottom-6 left-0 text-xs text-gray-600">
                  {formatTime(segment.duration)}
                </div>
              </div>
            )
          })}

          {/* Playhead */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 pointer-events-none"
            style={{ left: `${(currentTime / videoDuration) * 100}%` }}
          />
        </div>
      </div>

      {/* Segment Details */}
      {selectedSegment && (
        <div className="border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-3">Segment Settings</h4>
          {(() => {
            const segment = displaySegments.find(s => s.id === selectedSegment)
            if (!segment) return null

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration
                  </label>
                  <input
                    type="number"
                    value={segment.duration.toFixed(1)}
                    onChange={(e) => handleSegmentResize(segment.id, parseFloat(e.target.value))}
                    className="input-field"
                    step="0.1"
                    min="1"
                    max="30"
                  />
                </div>

                {segment.type === SegmentType.MOVIE && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Webcam Overlay
                    </label>
                    <input
                      type="checkbox"
                      checked={segment.webcam_overlay}
                      onChange={(e) => {
                        if (!displaySegments) return
                        const updatedSegments = displaySegments.map(s => 
                          s.id === segment.id 
                            ? { ...s, webcam_overlay: e.target.checked }
                            : s
                        )
                        setSegments(updatedSegments)
                      }}
                      className="rounded border-gray-300"
                    />
                  </div>
                )}

                {segment.type === SegmentType.REACTION && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Blur Strength: {segment.blur_strength.toFixed(1)}
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={segment.blur_strength}
                        onChange={(e) => {
                          if (!displaySegments) return
                          const updatedSegments = displaySegments.map(s => 
                            s.id === segment.id 
                              ? { ...s, blur_strength: parseFloat(e.target.value) }
                              : s
                          )
                          setSegments(updatedSegments)
                        }}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Zoom Factor: {segment.zoom_factor.toFixed(1)}x
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.1"
                        value={segment.zoom_factor}
                        onChange={(e) => {
                          if (!displaySegments) return
                          const updatedSegments = displaySegments.map(s => 
                            s.id === segment.id 
                              ? { ...s, zoom_factor: parseFloat(e.target.value) }
                              : s
                          )
                          setSegments(updatedSegments)
                        }}
                        className="w-full"
                      />
                    </div>
                  </>
                )}
              </div>
            )
          })()}
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-blue-500 rounded border-2 border-blue-600"></div>
          <span className="text-gray-600">Movie Segments</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-500 rounded border-2 border-green-600"></div>
          <span className="text-gray-600">Reaction Segments</span>
        </div>
      </div>
    </div>
  )
}


