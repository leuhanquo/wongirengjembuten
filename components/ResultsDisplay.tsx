// ================== components/ResultsDisplay.tsx ==================
'use client'

import { ExtractedData } from '@/types'
import { RefreshCw, Users, Award, TrendingUp, BarChart3, FileText } from 'lucide-react'
import { useState } from 'react'

interface ResultsDisplayProps {
  data: ExtractedData
  onReset: () => void
}

export default function ResultsDisplay({ data, onReset }: ResultsDisplayProps) {
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const totalPages = Math.ceil(data.candidates.length / itemsPerPage)
  
  const paginatedData = data.candidates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // Safe access to statistics with fallbacks
  const stats = {
    totalCandidates: data.statistics?.totalCandidates || data.candidates.length || 0,
    averageScore: data.statistics?.averageScore || 0,
    medianScore: data.statistics?.medianScore || 0,
    standardDeviation: data.statistics?.standardDeviation || 0,
    scoreDistribution: data.statistics?.scoreDistribution || []
  }

  // Safe access to metadata with fallbacks
  const metadata = {
    attended: data.metadata?.attended || data.candidates.length || 0,
    passed: data.metadata?.passed || 0,
    passedPercentage: data.metadata?.passedPercentage || 0,
    lowestScore: data.metadata?.lowestScore || 0,
    highestScore: data.metadata?.highestScore || 0
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-6 h-6" />}
          title="Total Candidates"
          value={stats.totalCandidates.toLocaleString()}
          subtitle={`${metadata.attended} attended`}
          color="blue"
        />
        <StatCard
          icon={<Award className="w-6 h-6" />}
          title="Passed"
          value={metadata.passed.toLocaleString()}
          subtitle={`${metadata.passedPercentage.toFixed(1)}% pass rate`}
          color="green"
        />
        <StatCard
          icon={<TrendingUp className="w-6 h-6" />}
          title="Average Score"
          value={stats.averageScore > 0 ? stats.averageScore.toFixed(1) : 'N/A'}
          subtitle={`Median: ${stats.medianScore > 0 ? stats.medianScore.toFixed(1) : 'N/A'}`}
          color="purple"
        />
        <StatCard
          icon={<BarChart3 className="w-6 h-6" />}
          title="Score Range"
          value={metadata.lowestScore > 0 && metadata.highestScore > 0 ? `${metadata.lowestScore}-${metadata.highestScore}` : 'N/A'}
          subtitle="Min-Max scores"
          color="orange"
        />
      </div>

      {/* Score Distribution Chart */}
      {stats.scoreDistribution.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Score Distribution</h3>
          <div className="space-y-3">
            {stats.scoreDistribution.map((dist, idx) => (
              <div key={idx} className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-600 w-20">{dist.range}</span>
                <div className="flex-1 bg-gray-200 rounded-full h-8 relative overflow-hidden">
                  <div 
                    className="absolute left-0 top-0 h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-end pr-3"
                    style={{ width: `${Math.max(dist.percentage || 0, 5)}%` }}
                  >
                    <span className="text-xs text-white font-medium">
                      {dist.count || 0} ({(dist.percentage || 0).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Score Distribution</h3>
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Score distribution data not available</p>
            <p className="text-sm">Statistics will be calculated from candidate data</p>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">
            Candidate Results ({data.candidates.length} total)
          </h3>
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
        </div>
        
        {data.candidates.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">No</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Registration</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">TWK</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">TIU</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">TKP</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedData.map((candidate) => (
                    <tr key={candidate.no} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{candidate.no}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 font-mono">{candidate.noPeserta || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{candidate.nama || 'Unknown'}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{candidate.twk || 0}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{candidate.tiu || 0}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{candidate.tkp || 0}</td>
                      <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">{candidate.total || 0}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                          (candidate.keterangan === 'P/L' || candidate.keterangan === 'P')
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {(candidate.keterangan === 'P/L' || candidate.keterangan === 'P') ? 'PASS' : (candidate.keterangan || 'FAIL')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <div className="flex gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = currentPage <= 3 ? i + 1 : currentPage + i - 2
                    if (pageNum > totalPages) return null
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-1 text-sm rounded ${
                          currentPage === pageNum
                            ? 'bg-purple-600 text-white'
                            : 'bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  })}
                </div>
                
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No candidate data found</p>
            <p className="text-sm">Please check if the PDF contains valid candidate information</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <button
          onClick={onReset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
          Process Another File
        </button>
      </div>
    </div>
  )
}

interface StatCardProps {
  icon: React.ReactNode
  title: string
  value: string
  subtitle: string
  color: 'blue' | 'green' | 'purple' | 'orange'
}

function StatCard({ icon, title, value, subtitle, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
    orange: 'bg-orange-50 text-orange-600 border-orange-200',
  }

  return (
    <div className="bg-white rounded-xl p-6 border-2 border-gray-100 hover:shadow-lg transition-shadow">
      <div className={`inline-flex p-3 rounded-lg ${colorClasses[color]} mb-4`}>
        {icon}
      </div>
      <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
    </div>
  )
}