'use client'

import { useState } from 'react'
import { Download, Settings, Monitor, Zap, Film } from 'lucide-react'
import { useVideoStore } from '@/store/videoStore'
import { exportVideo, downloadVideo, downloadFile } from '@/lib/api'
import { ExportSettings } from '@/types'
import toast from 'react-hot-toast'

export function ExportControls() {
  const { currentJob, isProcessing } = useVideoStore()
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [isDownloading, setIsDownloading] = useState(false)
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false)
  
  const [settings, setSettings] = useState<ExportSettings>({
    resolution: '1080p',
    bitrate: 'medium',
    webcam_overlay_size: 0.2,
    blur_strength: 0.7,
    zoom_factor: 1.5,
    movie_segment_duration: [5.0, 8.0],
    reaction_segment_duration: [3.0, 6.0]
  })

  const handleExport = async () => {
    if (!currentJob) return
    
    setIsExporting(true)
    setExportProgress(0)
    
    try {
      await exportVideo(currentJob.id, settings)
      toast.success('Export started! This may take several minutes.')
      
      // In a real app, you'd poll for export status
      // For now, we'll simulate progress
      const interval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval)
            setIsExporting(false)
            toast.success('Export completed!')
            return 100
          }
          return prev + 10
        })
      }, 1000)
      
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Export failed')
      setIsExporting(false)
    }
  }

  const handleDownload = async () => {
    if (!currentJob) return
    
    setIsDownloading(true)
    
    try {
      const blob = await downloadVideo(currentJob.id)
      downloadFile(blob, `reaction_edit_${currentJob.filename}`)
      toast.success('Download started!')
    } catch (error) {
      console.error('Download error:', error)
      toast.error('Download failed')
    } finally {
      setIsDownloading(false)
    }
  }

  const updateSetting = <K extends keyof ExportSettings>(
    key: K, 
    value: ExportSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  if (!currentJob) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-gray-600">No video to export</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Export Status */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Export Status</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
              className="btn-secondary text-sm"
            >
              <Settings className="w-4 h-4 mr-2" />
              {showAdvancedSettings ? 'Hide' : 'Show'} Advanced
            </button>
          </div>
        </div>

        {isExporting ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Film className="w-8 h-8 text-blue-600 animate-pulse-slow" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Exporting Video...</h4>
            <p className="text-gray-600 mb-4">Creating your final ABAB reaction edit</p>
            
            <div className="w-full max-w-md mx-auto">
              <div className="progress-bar">
                <div 
                  className="progress-fill bg-blue-600" 
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 mt-2">{exportProgress}% complete</p>
            </div>
          </div>
        ) : currentJob.status === 'exported' ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Download className="w-8 h-8 text-green-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Export Complete!</h4>
            <p className="text-gray-600 mb-4">Your video is ready for download</p>
            
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="btn-primary text-lg px-8 py-3"
            >
              {isDownloading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 mr-2" />
                  Download Video
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Film className="w-8 h-8 text-gray-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Ready to Export</h4>
            <p className="text-gray-600 mb-4">Configure your settings and export your video</p>
            
            <button
              onClick={handleExport}
              disabled={isProcessing}
              className="btn-primary text-lg px-8 py-3"
            >
              <Film className="w-5 h-5 mr-2" />
              Start Export
            </button>
          </div>
        )}
      </div>

      {/* Export Settings */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Settings */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 flex items-center">
              <Monitor className="w-4 h-4 mr-2" />
              Basic Settings
            </h4>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resolution
              </label>
              <select
                value={settings.resolution}
                onChange={(e) => updateSetting('resolution', e.target.value as any)}
                className="input-field"
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="4k">4K Ultra HD</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quality
              </label>
              <select
                value={settings.bitrate}
                onChange={(e) => updateSetting('bitrate', e.target.value as any)}
                className="input-field"
              >
                <option value="low">Low (1 Mbps)</option>
                <option value="medium">Medium (2.5 Mbps)</option>
                <option value="high">High (5 Mbps)</option>
              </select>
            </div>
          </div>

          {/* Advanced Settings */}
          {showAdvancedSettings && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900 flex items-center">
                <Zap className="w-4 h-4 mr-2" />
                Advanced Settings
              </h4>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webcam Overlay Size: {Math.round(settings.webcam_overlay_size * 100)}%
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.5"
                  step="0.05"
                  value={settings.webcam_overlay_size}
                  onChange={(e) => updateSetting('webcam_overlay_size', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Blur Strength: {Math.round(settings.blur_strength * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings.blur_strength}
                  onChange={(e) => updateSetting('blur_strength', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Zoom Factor: {settings.zoom_factor.toFixed(1)}x
                </label>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={settings.zoom_factor}
                  onChange={(e) => updateSetting('zoom_factor', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Movie Segment Duration
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      value={settings.movie_segment_duration[0]}
                      onChange={(e) => updateSetting('movie_segment_duration', [
                        parseFloat(e.target.value),
                        settings.movie_segment_duration[1]
                      ])}
                      className="input-field"
                      step="0.5"
                      min="3"
                      max="15"
                    />
                    <input
                      type="number"
                      value={settings.movie_segment_duration[1]}
                      onChange={(e) => updateSetting('movie_segment_duration', [
                        settings.movie_segment_duration[0],
                        parseFloat(e.target.value)
                      ])}
                      className="input-field"
                      step="0.5"
                      min="3"
                      max="15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reaction Segment Duration
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      value={settings.reaction_segment_duration[0]}
                      onChange={(e) => updateSetting('reaction_segment_duration', [
                        parseFloat(e.target.value),
                        settings.reaction_segment_duration[1]
                      ])}
                      className="input-field"
                      step="0.5"
                      min="2"
                      max="10"
                    />
                    <input
                      type="number"
                      value={settings.reaction_segment_duration[1]}
                      onChange={(e) => updateSetting('reaction_segment_duration', [
                        settings.reaction_segment_duration[0],
                        parseFloat(e.target.value)
                      ])}
                      className="input-field"
                      step="0.5"
                      min="2"
                      max="10"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export Summary */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Summary</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Video Settings</h4>
            <p><strong>Resolution:</strong> {settings.resolution}</p>
            <p><strong>Quality:</strong> {settings.bitrate}</p>
            <p><strong>Format:</strong> MP4 (H.264/AAC)</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Effects</h4>
            <p><strong>Webcam Overlay:</strong> {Math.round(settings.webcam_overlay_size * 100)}%</p>
            <p><strong>Blur Strength:</strong> {Math.round(settings.blur_strength * 100)}%</p>
            <p><strong>Zoom Factor:</strong> {settings.zoom_factor.toFixed(1)}x</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Segments</h4>
            <p><strong>Movie Duration:</strong> {settings.movie_segment_duration[0]}-{settings.movie_segment_duration[1]}s</p>
            <p><strong>Reaction Duration:</strong> {settings.reaction_segment_duration[0]}-{settings.reaction_segment_duration[1]}s</p>
            <p><strong>Pattern:</strong> ABAB Auto</p>
          </div>
        </div>
      </div>
    </div>
  )
}


