// ================== components/LoadingSpinner.tsx ==================
'use client'

import { ProcessingStatus } from '@/types'
import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  status: ProcessingStatus
}

export default function LoadingSpinner({ status }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <Loader2 className="w-16 h-16 text-purple-600 animate-spin mb-4" />
      <h3 className="text-xl font-semibold text-gray-800 mb-2">
        Processing PDF Document
      </h3>
      <p className="text-gray-600 mb-6">{status.message}</p>
      
      {/* Progress Bar */}
      <div className="w-full max-w-md">
        <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-purple-600 to-pink-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${status.progress}%` }}
          />
        </div>
        <p className="text-sm text-gray-500 mt-2 text-center">
          {status.progress}% Complete
        </p>
      </div>
    </div>
  )
}

