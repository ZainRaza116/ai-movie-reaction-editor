'use client'

import { useState, useEffect } from 'react'
import { VideoUpload } from '@/components/VideoUpload'
import { Timeline } from '@/components/Timeline'
import { VideoPreview } from '@/components/VideoPreview'
import { ExportControls } from '@/components/ExportControls'
import { useVideoStore } from '@/store/videoStore'
import { Header } from '@/components/Header'

export default function Home() {
  const { currentJob, isProcessing } = useVideoStore()
  const [activeTab, setActiveTab] = useState<'upload' | 'edit' | 'export'>('upload')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const renderContent = () => {
    if (!currentJob) {
      return <VideoUpload />
    }

    switch (activeTab) {
      case 'upload':
        return <VideoUpload />
      case 'edit':
        return (
          <div className="space-y-6">
            <VideoPreview />
            <Timeline />
          </div>
        )
      case 'export':
        return <ExportControls />
      default:
        return <VideoUpload />
    }
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {currentJob && (
          <div className="mb-8">
            <nav className="flex space-x-1 bg-gray-200 p-1 rounded-lg w-fit">
              <button
                onClick={() => setActiveTab('upload')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'upload'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Upload
              </button>
              <button
                onClick={() => setActiveTab('edit')}
                disabled={currentJob.status !== 'completed'}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'edit'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                Edit
              </button>
              <button
                onClick={() => setActiveTab('export')}
                disabled={currentJob.status !== 'completed'}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'export'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                Export
              </button>
            </nav>
          </div>
        )}

        {renderContent()}
      </main>
    </div>
  )
}


