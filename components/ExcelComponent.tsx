// ================== components/PDFToExcelConverter.tsx ==================
import React, { useState, useRef } from 'react'
import { Upload, Download, FileText, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import * as ExcelJS from 'exceljs'

// Use your existing types - adjust the import path as needed
// import { ExtractedData } from '@/types'

// Or define the interfaces here if you prefer (matching your existing structure)
interface Candidate {
  no: number
  noPeserta: string
  kodePendidikan: string
  nama: string
  twk: number
  tiu: number
  tkp: number
  total: number
  keterangan: string
  halaman: number
}

interface ExamMetadata {
  institution: string
  year: string
  program: string
  school: string
  schoolCode: string
  major: string
  majorCode: string
  location: string
  locationCode: string
  formationType: string
  formationCode: string
  education: string[]
  totalFormations: number
  totalParticipants: number
  attended: number
  notAttended: number
  passed: number
  passedPercentage: number
  followUpTest: number
  followUpPercentage: number
  highestScore: number
  lowestScore: number
  extractedDate: string
  totalPages: number
}

interface ParsedData {
  metadata: ExamMetadata
  candidates: Candidate[]
}

const PDFToExcelConverter: React.FC = () => {
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [parsedData, setParsedData] = useState<ParsedData | null>(null)
  const [error, setError] = useState<string>('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf') {
      setError('Please select a PDF file')
      return
    }
    
    if (selectedFile.size > 10 * 1024 * 1024) { // 10MB limit
      setError('File size must be less than 10MB')
      return
    }
    
    setFile(selectedFile)
    setError('')
    setParsedData(null)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    const droppedFiles = Array.from(e.dataTransfer.files)
    if (droppedFiles.length > 0) {
      handleFileSelect(droppedFiles[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      handleFileSelect(selectedFile)
    }
  }

  const processPDF = async () => {
    if (!file) return

    setIsProcessing(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      // Use your existing extract API endpoint
      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to process PDF')
      }

      const data = await response.json()
      setParsedData(data)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF')
    } finally {
      setIsProcessing(false)
    }
  }

  const downloadExcel = async () => {
    if (!parsedData) return

    try {
      // Create workbook using ExcelJS
      const workbook = new ExcelJS.Workbook()
      
      // Set workbook properties
      workbook.creator = 'SSCASN Results Processor'
      workbook.created = new Date()
      workbook.modified = new Date()

      // Create metadata worksheet
      const metadataWorksheet = workbook.addWorksheet('Metadata')
      
      const metadataData = [
        ['Field', 'Value'],
        ['Institution', parsedData.metadata.institution || 'N/A'],
        ['Program', parsedData.metadata.program || 'N/A'],
        ['Year', parsedData.metadata.year || 'N/A'],
        ['School Code', parsedData.metadata.schoolCode || 'N/A'],
        ['School', parsedData.metadata.school || 'N/A'],
        ['Major Code', parsedData.metadata.majorCode || 'N/A'],
        ['Major', parsedData.metadata.major || 'N/A'],
        ['Formation Type', parsedData.metadata.formationType || 'N/A'],
        ['Formation Code', parsedData.metadata.formationCode || 'N/A'],
        ['Location', parsedData.metadata.location || 'N/A'],
        ['Location Code', parsedData.metadata.locationCode || 'N/A'],
        ['Total Formations', parsedData.metadata.totalFormations || 0],
        ['Total Participants', parsedData.metadata.totalParticipants || parsedData.candidates.length],
        ['Attended', parsedData.metadata.attended || parsedData.candidates.length],
        ['Not Attended', parsedData.metadata.notAttended || 0],
        ['Passed', parsedData.metadata.passed || 0],
        ['Pass Percentage', `${(parsedData.metadata.passedPercentage || 0).toFixed(2)}%`],
        ['Follow-up Test', parsedData.metadata.followUpTest || 0],
        ['Follow-up Percentage', `${(parsedData.metadata.followUpPercentage || 0).toFixed(2)}%`],
        ['Highest Score', parsedData.metadata.highestScore || Math.max(...parsedData.candidates.map(c => c.total))],
        ['Lowest Score', parsedData.metadata.lowestScore || Math.min(...parsedData.candidates.map(c => c.total))],
        ['Total Pages', parsedData.metadata.totalPages || 0],
        ['Extracted Date', parsedData.metadata.extractedDate || new Date().toISOString()],
      ]

      metadataData.forEach((row, rowIndex) => {
        const excelRow = metadataWorksheet.getRow(rowIndex + 1)
        excelRow.values = row
        
        // Style header row
        if (rowIndex === 0) {
          excelRow.font = { bold: true }
          excelRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE6E6E6' }
          }
          excelRow.alignment = { horizontal: 'center' }
        }
      })

      // Set column widths
      metadataWorksheet.getColumn(1).width = 25
      metadataWorksheet.getColumn(2).width = 40

      // Create candidates worksheet
      const candidatesWorksheet = workbook.addWorksheet('Candidates')
      
      const candidatesHeaders = [
        'No', 'No Peserta', 'Kode Pendidikan', 'Nama', 'TWK', 'TIU', 'TKP', 'Total', 'Keterangan', 'Halaman'
      ]

      // Add headers
      const headerRow = candidatesWorksheet.getRow(1)
      headerRow.values = candidatesHeaders
      headerRow.font = { bold: true }
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE6E6E6' }
      }
      headerRow.alignment = { horizontal: 'center' }

      // Add candidate data with conditional formatting
      parsedData.candidates.forEach((candidate, index) => {
        const row = candidatesWorksheet.getRow(index + 2)
        row.values = [
          candidate.no,
          candidate.noPeserta,
          candidate.kodePendidikan || '',
          candidate.nama,
          candidate.twk,
          candidate.tiu,
          candidate.tkp,
          candidate.total,
          candidate.keterangan,
          candidate.halaman
        ]
        
        // Add conditional formatting based on status
        const statusCell = row.getCell(9)
        if (candidate.keterangan === 'P/L' || candidate.keterangan === 'P' || 
            candidate.keterangan === 'PA/L' || candidate.keterangan === 'PA' || 
            candidate.keterangan === 'RP/L') {
          statusCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD4EDDA' } // Light green for passed
          }
        } else if (candidate.keterangan === 'TL' || candidate.keterangan === 'TH') {
          statusCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8D7DA' } // Light red for not passed
          }
        }
      })

      // Set column widths for candidates sheet
      candidatesWorksheet.getColumn(1).width = 5   // No
      candidatesWorksheet.getColumn(2).width = 18  // No Peserta
      candidatesWorksheet.getColumn(3).width = 15  // Kode Pendidikan
      candidatesWorksheet.getColumn(4).width = 35  // Nama
      candidatesWorksheet.getColumn(5).width = 8   // TWK
      candidatesWorksheet.getColumn(6).width = 8   // TIU
      candidatesWorksheet.getColumn(7).width = 8   // TKP
      candidatesWorksheet.getColumn(8).width = 8   // Total
      candidatesWorksheet.getColumn(9).width = 12  // Keterangan
      candidatesWorksheet.getColumn(10).width = 8  // Halaman

      // Create statistics worksheet
      const statisticsWorksheet = workbook.addWorksheet('Statistics')
      
      const passedCandidates = parsedData.candidates.filter(c => 
        c.keterangan === 'P/L' || c.keterangan === 'P' || c.keterangan === 'PA/L' || 
        c.keterangan === 'PA' || c.keterangan === 'RP/L'
      )
      
      const notPassedCandidates = parsedData.candidates.filter(c => 
        c.keterangan === 'TL' || c.keterangan === 'TH'
      )
      
      const scores = parsedData.candidates.map(c => c.total)
      const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b) / scores.length : 0
      
      const statisticsData = [
        ['Statistic', 'Value'],
        ['Total Candidates', parsedData.candidates.length],
        ['Passed (P/L, P, PA/L, PA, RP/L)', passedCandidates.length],
        ['Not Passed (TL, TH)', notPassedCandidates.length],
        ['Pass Rate', `${parsedData.candidates.length > 0 ? ((passedCandidates.length / parsedData.candidates.length) * 100).toFixed(2) : 0}%`],
        ['Average Score', averageScore.toFixed(2)],
        ['Highest Score', Math.max(...scores)],
        ['Lowest Score', Math.min(...scores)],
        [],
        ['Score Distribution by Status', ''],
        ['Status', 'Count', 'Percentage'],
        ...Object.entries({
          'P/L': 'Lulus PG dan Ikut Seleksi Lanjutan',
          'P': 'Lulus PG',
          'PA/L': 'Lulus PG Afirmasi dan Ikut Seleksi Lanjutan',
          'PA': 'Lulus PG Afirmasi',
          'RP/L': 'Ikut Seleksi Lanjutan Berdasarkan Ranking',
          'TL': 'Tidak Lulus',
          'TH': 'Tidak Hadir'
        }).map(([status, description]) => {
          const count = parsedData.candidates.filter(c => c.keterangan === status).length
          const percentage = parsedData.candidates.length > 0 ? ((count / parsedData.candidates.length) * 100).toFixed(2) : '0.00'
          return [`${status} (${description})`, count, `${percentage}%`]
        })
      ]

      statisticsData.forEach((row, rowIndex) => {
        const excelRow = statisticsWorksheet.getRow(rowIndex + 1)
        excelRow.values = row
        
        // Style header rows
        if (rowIndex === 0 || rowIndex === 10) {
          excelRow.font = { bold: true }
          excelRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE6E6E6' }
          }
          excelRow.alignment = { horizontal: 'center' }
        }
        
        // Style section header
        if (rowIndex === 9) {
          excelRow.font = { bold: true, italic: true }
        }
      })

      // Set column widths for statistics sheet
      statisticsWorksheet.getColumn(1).width = 40
      statisticsWorksheet.getColumn(2).width = 15
      statisticsWorksheet.getColumn(3).width = 15

      // Generate and download file
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      })
      
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      
      const filename = `SSCASN_Results_${parsedData.metadata.school || 'Export'}_${parsedData.metadata.year || new Date().getFullYear()}.xlsx`
      link.href = url
      link.download = filename
      
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
    } catch (err) {
      console.error('Excel generation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate Excel file')
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          PDF to Excel Converter
        </h1>
        <p className="text-gray-600">
          Convert SSCASN PDF results to Excel format
        </p>
      </div>

      {/* File Upload Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragOver
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="space-y-4">
          <div className="mx-auto w-16 h-16 text-gray-400">
            <Upload className="w-full h-full" />
          </div>
          
          {file ? (
            <div className="space-y-2">
              <div className="flex items-center justify-center space-x-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-gray-900">{file.name}</span>
              </div>
              <p className="text-xs text-gray-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-lg font-medium text-gray-700">
                Drop your PDF file here, or{' '}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-blue-600 hover:text-blue-700 underline"
                >
                  browse
                </button>
              </p>
              <p className="text-sm text-gray-500">
                Supports PDF files up to 10MB
              </p>
            </div>
          )}
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileInputChange}
          className="hidden"
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center space-x-2 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Process Button */}
      {file && !parsedData && (
        <div className="text-center">
          <button
            onClick={processPDF}
            disabled={isProcessing}
            className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-5 h-5" />
                <span>Convert to Excel</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Success Message & Results */}
      {parsedData && (
        <div className="space-y-6">
          <div className="flex items-center space-x-2 p-4 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-green-800">
              PDF processed successfully! {parsedData.candidates.length} candidates found.
            </p>
          </div>

          {/* Download Excel Button */}
          <div className="text-center">
            <button
              onClick={downloadExcel}
              className="inline-flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              <span>Download Excel File</span>
            </button>
          </div>

          {/* Sample Data Preview */}
          {parsedData.candidates.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">
                Preview (First 5 candidates)
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="bg-gray-200">
                      <th className="px-2 py-1 text-left">No</th>
                      <th className="px-2 py-1 text-left">No Peserta</th>
                      <th className="px-2 py-1 text-left">Nama</th>
                      <th className="px-2 py-1 text-left">TWK</th>
                      <th className="px-2 py-1 text-left">TIU</th>
                      <th className="px-2 py-1 text-left">TKP</th>
                      <th className="px-2 py-1 text-left">Total</th>
                      <th className="px-2 py-1 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.candidates.slice(0, 5).map((candidate) => (
                      <tr key={candidate.no} className="border-t border-gray-300">
                        <td className="px-2 py-1">{candidate.no}</td>
                        <td className="px-2 py-1 font-mono text-xs">
                          {candidate.noPeserta}
                        </td>
                        <td className="px-2 py-1">{candidate.nama}</td>
                        <td className="px-2 py-1">{candidate.twk}</td>
                        <td className="px-2 py-1">{candidate.tiu}</td>
                        <td className="px-2 py-1">{candidate.tkp}</td>
                        <td className="px-2 py-1 font-semibold">{candidate.total}</td>
                        <td className="px-2 py-1">
                          <span className={`px-2 py-1 rounded text-xs ${
                            candidate.keterangan.includes('P') 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {candidate.keterangan}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.candidates.length > 5 && (
                <p className="text-xs text-gray-500 mt-2">
                  ... and {parsedData.candidates.length - 5} more candidates
                </p>
              )}
            </div>
          )}

          {/* Reset Button */}
          <div className="text-center">
            <button
              onClick={() => {
                setFile(null)
                setParsedData(null)
                setError('')
                if (fileInputRef.current) {
                  fileInputRef.current.value = ''
                }
              }}
              className="text-gray-600 hover:text-gray-800 underline"
            >
              Process Another File
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default PDFToExcelConverter