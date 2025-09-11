// ================== components/DataProcessor.tsx ==================
'use client'

import { ExtractedData } from '@/types'
import { FileJson, FileSpreadsheet, Download, CheckCircle } from 'lucide-react'
import ExcelJS from 'exceljs'
import { useState } from 'react'

interface DataProcessorProps {
  data: ExtractedData
}

export default function DataProcessor({ data }: DataProcessorProps) {
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const downloadJSON = () => {
    const cleanData = {
      metadata: data.metadata,
      statistics: data.statistics,
      candidates: data.candidates.map(c => ({
        no: c.no,
        registration_number: c.noPeserta,
        education_code: c.kodePendidikan,
        name: c.nama,
        score_twk: c.twk,
        score_tiu: c.tiu,
        score_tkp: c.tkp,
        total_score: c.total,
        status: c.keterangan
      }))
    }
    
    const jsonStr = JSON.stringify(cleanData, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `exam_results_${data.metadata.year}_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    
    setDownloaded('json')
    setTimeout(() => setDownloaded(null), 3000)
  }

  const downloadExcel = async () => {
    setIsGenerating(true)
    
    try {
      const workbook = new ExcelJS.Workbook()
      workbook.creator = 'Exam Results Analyzer'
      workbook.created = new Date()
      
      // Sheet 1: Summary & Metadata
      const summarySheet = workbook.addWorksheet('Summary')
      
      // Title row with styling
      const titleRow = summarySheet.addRow(['EXAMINATION RESULTS SUMMARY'])
      titleRow.getCell(1).font = { size: 16, bold: true, color: { argb: 'FF2563EB' } }
      titleRow.getCell(1).alignment = { horizontal: 'center' }
      summarySheet.mergeCells('A1:B1')
      
      summarySheet.addRow([]) // Empty row
      
      // Metadata section
      const metadataRows = [
        ['Institution', data.metadata.institution],
        ['Year', data.metadata.year],
        ['Program', data.metadata.program],
        ['School', data.metadata.school],
        ['School Code', data.metadata.schoolCode],
        ['Major', data.metadata.major],
        ['Location', data.metadata.location],
        ['Formation Type', data.metadata.formationType],
      ]
      
      metadataRows.forEach(row => {
        const addedRow = summarySheet.addRow(row)
        addedRow.getCell(1).font = { bold: true }
        addedRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } }
      })
      
      summarySheet.addRow([]) // Empty row
      
      // Statistics header
      const statsHeaderRow = summarySheet.addRow(['STATISTICS'])
      statsHeaderRow.getCell(1).font = { size: 14, bold: true, color: { argb: 'FF059669' } }
      
      const statisticsRows = [
        ['Total Formations', data.metadata.totalFormations],
        ['Total Participants', data.metadata.totalParticipants],
        ['Attended', data.metadata.attended],
        ['Not Attended', data.metadata.notAttended],
        ['Passed', data.metadata.passed],
        ['Pass Percentage', `${data.metadata.passedPercentage}%`],
        ['Highest Score', data.metadata.highestScore],
        ['Lowest Score', data.metadata.lowestScore],
      ]
      
      statisticsRows.forEach(row => {
        const addedRow = summarySheet.addRow(row)
        addedRow.getCell(1).font = { bold: true }
        addedRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } }
      })
      
      summarySheet.addRow([]) // Empty row
      
      // Score analysis header
      const analysisHeaderRow = summarySheet.addRow(['SCORE ANALYSIS'])
      analysisHeaderRow.getCell(1).font = { size: 14, bold: true, color: { argb: 'FFDC2626' } }
      
      const analysisRows = [
        ['Average Score', data.statistics.averageScore.toFixed(2)],
        ['Median Score', data.statistics.medianScore.toFixed(2)],
        ['Standard Deviation', data.statistics.standardDeviation.toFixed(2)],
      ]
      
      analysisRows.forEach(row => {
        const addedRow = summarySheet.addRow(row)
        addedRow.getCell(1).font = { bold: true }
        addedRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } }
      })
      
      // Set column widths
      summarySheet.getColumn(1).width = 25
      summarySheet.getColumn(2).width = 30
      
      // Sheet 2: All Candidates
      const candidatesSheet = workbook.addWorksheet('Candidates')
      
      // Header row with styling
      const headers = ['No', 'Registration Number', 'Education Code', 'Full Name', 'TWK Score', 'TIU Score', 'TKP Score', 'Total Score', 'Status', 'Pass/Fail']
      const headerRow = candidatesSheet.addRow(headers)
      
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle' }
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        }
      })
      
      // Add candidate data with conditional formatting
      data.candidates.forEach((candidate, index) => {
        const status = candidate.keterangan === 'P/L' ? 'PASS' : 'FAIL'
        const passFailStatus = candidate.keterangan === 'P/L' ? 'PASS' : 'FAIL'
        
        const row = candidatesSheet.addRow([
          candidate.no,
          candidate.noPeserta,
          candidate.kodePendidikan,
          candidate.nama,
          candidate.twk,
          candidate.tiu,
          candidate.tkp,
          candidate.total,
          status,
          passFailStatus
        ])
        
        // Conditional formatting based on pass/fail
        const bgColor = passFailStatus === 'PASS' ? 'FFF0FDF4' : 'FFFEF2F2'
        row.eachCell((cell, colNumber) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          }
          
          // Center align certain columns
          if ([1, 2, 3, 5, 6, 7, 8, 9, 10].includes(colNumber)) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' }
          }
        })
        
        // Highlight pass/fail status
        const statusCell = row.getCell(10)
        statusCell.font = { 
          bold: true, 
          color: { argb: passFailStatus === 'PASS' ? 'FF059669' : 'FFDC2626' }
        }
      })
      
      // Set column widths
      const candidateColumnWidths = [5, 20, 12, 35, 10, 10, 10, 12, 10, 10]
      candidateColumnWidths.forEach((width, index) => {
        candidatesSheet.getColumn(index + 1).width = width
      })
      
      // Add auto filter
      candidatesSheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: data.candidates.length + 1, column: headers.length }
      }
      
      // Sheet 3: Score Distribution
      const distributionSheet = workbook.addWorksheet('Score Distribution')
      
      // Header
      const distHeaderRow = distributionSheet.addRow(['Score Range', 'Number of Candidates', 'Percentage'])
      distHeaderRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle' }
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        }
      })
      
      // Add distribution data
      data.statistics.scoreDistribution.forEach(d => {
        const row = distributionSheet.addRow([
          d.range,
          d.count,
          `${d.percentage.toFixed(2)}%`
        ])
        
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          }
          cell.alignment = { horizontal: 'center', vertical: 'middle' }
        })
      })
      
      // Set column widths
      distributionSheet.getColumn(1).width = 15
      distributionSheet.getColumn(2).width = 20
      distributionSheet.getColumn(3).width = 15
      
      // Sheet 4: Score Breakdown Analysis
      const breakdownSheet = workbook.addWorksheet('Score Breakdown')
      
      // Header
      const breakdownHeaderRow = breakdownSheet.addRow(['Component', 'Average', 'Minimum', 'Maximum'])
      breakdownHeaderRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle' }
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        }
      })
      
      // Add breakdown data
      const breakdownData = [
        ['TWK', data.statistics.scoreBreakdown.twk.avg.toFixed(2), data.statistics.scoreBreakdown.twk.min, data.statistics.scoreBreakdown.twk.max],
        ['TIU', data.statistics.scoreBreakdown.tiu.avg.toFixed(2), data.statistics.scoreBreakdown.tiu.min, data.statistics.scoreBreakdown.tiu.max],
        ['TKP', data.statistics.scoreBreakdown.tkp.avg.toFixed(2), data.statistics.scoreBreakdown.tkp.min, data.statistics.scoreBreakdown.tkp.max]
      ]
      
      breakdownData.forEach(rowData => {
        const row = breakdownSheet.addRow(rowData)
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          }
          cell.alignment = { horizontal: 'center', vertical: 'middle' }
          
          // Bold first column
          if (colNumber === 1) {
            cell.font = { bold: true }
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }
          }
        })
      })
      
      // Set column widths
      breakdownSheet.getColumn(1).width = 12
      breakdownSheet.getColumn(2).width = 12
      breakdownSheet.getColumn(3).width = 12
      breakdownSheet.getColumn(4).width = 12
      
      // Generate and download file
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `exam_results_${data.metadata.year}_${Date.now()}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      
      setDownloaded('excel')
      setTimeout(() => setDownloaded(null), 3000)
      
    } catch (error) {
      console.error('Error generating Excel file:', error)
      alert('Error generating Excel file. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="mb-8 p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Export Options</h2>
      <p className="text-sm text-gray-600 mb-6">
        Download the extracted data in your preferred format. Excel includes multiple sheets with detailed analysis and professional formatting.
      </p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={downloadJSON}
          className="relative flex items-center justify-center gap-3 px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all transform hover:scale-[1.02]"
        >
          {downloaded === 'json' ? (
            <>
              <CheckCircle className="w-5 h-5" />
              <span>Downloaded!</span>
            </>
          ) : (
            <>
              <FileJson className="w-5 h-5" />
              <span>Download as JSON</span>
              <Download className="w-4 h-4" />
            </>
          )}
        </button>
        
        <button
          onClick={downloadExcel}
          disabled={isGenerating}
          className="relative flex items-center justify-center gap-3 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Generating Excel...</span>
            </>
          ) : downloaded === 'excel' ? (
            <>
              <CheckCircle className="w-5 h-5" />
              <span>Downloaded!</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-5 h-5" />
              <span>Download as Excel</span>
              <Download className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
      
      <div className="mt-4 p-3 bg-white/60 rounded-lg">
        <p className="text-xs text-gray-600">
          <strong>Excel Format:</strong> Contains 4 professionally formatted sheets with colors, borders, filters, and conditional formatting - Summary, All Candidates, Score Distribution, and Score Breakdown Analysis
        </p>
      </div>
    </div>
  )
}