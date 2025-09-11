// ================== app/page.tsx ==================
'use client'

import { useState } from 'react'
import FileUploader from '@/components/FileUploader'
import DataProcessor from '@/components/DataProcessor'
import ResultsDisplay from '@/components/ResultsDisplay'
import LoadingSpinner from '@/components/LoadingSpinner'

import { ExtractedData, ProcessingStatus } from '@/types'
import { FileText, CheckCircle, AlertCircle, Settings } from 'lucide-react'
import PDFToExcelConverter from '@/components/ExcelComponent'

type AppMode = 'processor' | 'converter'

export default function Home() {
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null)
  const [status, setStatus] = useState<ProcessingStatus>({
    stage: 'idle',
    progress: 0,
    message: ''
  })
  const [appMode, setAppMode] = useState<AppMode>('processor')

  const handleFileUpload = async (file: File) => {
    setStatus({ stage: 'uploading', progress: 10, message: 'Uploading file...' })
    
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      setStatus({ stage: 'parsing', progress: 30, message: 'Parsing PDF content...' })
      
      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData,
      })
      
      if (!response.ok) {
        throw new Error('Failed to process PDF')
      }
      
      setStatus({ stage: 'processing', progress: 70, message: 'Structuring data...' })
      
      const data = await response.json()
      setExtractedData(data)
      
      setStatus({ stage: 'complete', progress: 100, message: 'Processing complete!' })
    } catch (err) {
      setStatus({ 
        stage: 'error', 
        progress: 0, 
        message: err instanceof Error ? err.message : 'An error occurred' 
      })
    }
  }

  const handleReset = () => {
    setExtractedData(null)
    setStatus({ stage: 'idle', progress: 0, message: '' })
  }

  const handleModeChange = (mode: AppMode) => {
    setAppMode(mode)
    handleReset() // Reset state when switching modes
  }

  return (
    <main className="min-h-screen gradient-bg p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4">
            <FileText className="w-8 h-8 text-purple-600" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">
            PDF Data Extractor
          </h1>
          <p className="text-white/90 text-lg">
            Convert examination results from PDF to structured Excel format
          </p>
          
          {/* Mode Toggle */}
          <div className="flex justify-center mt-6">
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-1 flex space-x-1">
              <button
                onClick={() => handleModeChange('processor')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  appMode === 'processor'
                    ? 'bg-white text-purple-600 shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Settings className="w-4 h-4 inline mr-2" />
                Advanced Processor
              </button>
              <button
                onClick={() => handleModeChange('converter')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  appMode === 'converter'
                    ? 'bg-white text-purple-600 shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <FileText className="w-4 h-4 inline mr-2" />
                Simple Converter
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
          {appMode === 'converter' ? (
            // Simple PDF to Excel Converter Mode
            <PDFToExcelConverter />
          ) : (
            // Advanced Data Processor Mode
            <>
              {status.stage === 'idle' && !extractedData && (
                <FileUploader onFileUpload={handleFileUpload} />
              )}

              {(status.stage === 'uploading' || status.stage === 'parsing' || status.stage === 'processing') && (
                <LoadingSpinner status={status} />
              )}

              {status.stage === 'error' && (
                <div className="text-center py-12">
                  <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Processing Failed</h3>
                  <p className="text-gray-600 mb-6">{status.message}</p>
                  <button
                    onClick={handleReset}
                    className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {status.stage === 'complete' && extractedData && (
                <>
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-green-700">
                      Successfully extracted {extractedData.candidates.length} records from PDF
                    </span>
                  </div>
                  
                  <DataProcessor data={extractedData} />
                  <ResultsDisplay data={extractedData} onReset={handleReset} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  )
}