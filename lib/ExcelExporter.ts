// ================== lib/excelExporter.ts ==================
import { Candidate, ExamMetadata } from '@/types'
import * as ExcelJS from 'exceljs'

export interface ExcelExportData {
  metadata: ExamMetadata
  candidates: Candidate[]
}

export async function createExcelBuffer(data: ExcelExportData): Promise<ArrayBuffer> {
  // Create a new workbook
  const workbook = new ExcelJS.Workbook()
  
  // Set workbook properties
  workbook.creator = 'SSCASN Results Processor'
  workbook.created = new Date()
  workbook.modified = new Date()
  
  // Create metadata worksheet
  const metadataWorksheet = workbook.addWorksheet('Metadata')
  
  // Add metadata data
  const metadataData = [
    ['Field', 'Value'],
    ['Institution', data.metadata.institution],
    ['Program', data.metadata.program],
    ['Year', data.metadata.year],
    ['School Code', data.metadata.schoolCode],
    ['School', data.metadata.school],
    ['Major Code', data.metadata.majorCode],
    ['Major', data.metadata.major],
    ['Formation Type', data.metadata.formationType],
    ['Formation Code', data.metadata.formationCode],
    ['Location', data.metadata.location],
    ['Location Code', data.metadata.locationCode],
    ['Total Formations', data.metadata.totalFormations],
    ['Total Participants', data.metadata.totalParticipants],
    ['Attended', data.metadata.attended],
    ['Not Attended', data.metadata.notAttended],
    ['Passed', data.metadata.passed],
    ['Pass Percentage', `${data.metadata.passedPercentage.toFixed(2)}%`],
    ['Follow-up Test', data.metadata.followUpTest],
    ['Follow-up Percentage', `${data.metadata.followUpPercentage.toFixed(2)}%`],
    ['Highest Score', data.metadata.highestScore],
    ['Lowest Score', data.metadata.lowestScore],
    ['Total Pages', data.metadata.totalPages],
    ['Extracted Date', data.metadata.extractedDate],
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
  
  // Set column widths for metadata sheet
  metadataWorksheet.getColumn(1).width = 25 // Field column
  metadataWorksheet.getColumn(2).width = 40 // Value column
  
  // Create candidates worksheet
  const candidatesWorksheet = workbook.addWorksheet('Candidates')
  
  const candidatesHeaders = [
    'No',
    'No Peserta',
    'Kode Pendidikan',
    'Nama',
    'TWK',
    'TIU',
    'TKP',
    'Total',
    'Keterangan',
    'Halaman'
  ]
  
  // Add headers
  const headerRow = candidatesWorksheet.getRow(1)
  headerRow.values = candidatesHeaders
  
  // Style header row
  headerRow.font = { bold: true }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  }
  headerRow.alignment = { horizontal: 'center' }
  
  // Add candidate data
  data.candidates.forEach((candidate, index) => {
    const row = candidatesWorksheet.getRow(index + 2)
    row.values = [
      candidate.no,
      candidate.noPeserta,
      candidate.kodePendidikan,
      candidate.nama,
      candidate.twk,
      candidate.tiu,
      candidate.tkp,
      candidate.total,
      candidate.keterangan,
      candidate.halaman
    ]
    
    // Add conditional formatting based on status
    if (candidate.keterangan === 'P/L' || candidate.keterangan === 'P' || 
        candidate.keterangan === 'PA/L' || candidate.keterangan === 'PA' || 
        candidate.keterangan === 'RP/L') {
      row.getCell(9).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD4EDDA' } // Light green for passed
      }
    } else if (candidate.keterangan === 'TL' || candidate.keterangan === 'TH') {
      row.getCell(9).fill = {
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
  
  const passedCandidates = data.candidates.filter(c => 
    c.keterangan === 'P/L' || c.keterangan === 'P' || c.keterangan === 'PA/L' || 
    c.keterangan === 'PA' || c.keterangan === 'RP/L'
  )
  
  const notPassedCandidates = data.candidates.filter(c => 
    c.keterangan === 'TL' || c.keterangan === 'TH'
  )
  
  // Calculate score statistics
  const scores = data.candidates.map(c => c.total)
  const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b) / scores.length : 0
  
  const statisticsData = [
    ['Statistic', 'Value'],
    ['Total Candidates', data.candidates.length],
    ['Passed (P/L, P, PA/L, PA, RP/L)', passedCandidates.length],
    ['Not Passed (TL, TH)', notPassedCandidates.length],
    ['Pass Rate', `${data.candidates.length > 0 ? ((passedCandidates.length / data.candidates.length) * 100).toFixed(2) : 0}%`],
    ['Average Score', averageScore.toFixed(2)],
    ['Highest Score', data.metadata.highestScore],
    ['Lowest Score', data.metadata.lowestScore],
    [],
    ['Score Distribution by Status', ''],
    ['Status', 'Count', 'Percentage'],
    ['P/L (Lulus PG dan Ikut Seleksi Lanjutan)', data.candidates.filter(c => c.keterangan === 'P/L').length, `${((data.candidates.filter(c => c.keterangan === 'P/L').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['P (Lulus PG)', data.candidates.filter(c => c.keterangan === 'P').length, `${((data.candidates.filter(c => c.keterangan === 'P').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['PA/L (Lulus PG Afirmasi dan Ikut Seleksi Lanjutan)', data.candidates.filter(c => c.keterangan === 'PA/L').length, `${((data.candidates.filter(c => c.keterangan === 'PA/L').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['PA (Lulus PG Afirmasi)', data.candidates.filter(c => c.keterangan === 'PA').length, `${((data.candidates.filter(c => c.keterangan === 'PA').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['RP/L (Ikut Seleksi Lanjutan Berdasarkan Ranking)', data.candidates.filter(c => c.keterangan === 'RP/L').length, `${((data.candidates.filter(c => c.keterangan === 'RP/L').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['TL (Tidak Lulus)', data.candidates.filter(c => c.keterangan === 'TL').length, `${((data.candidates.filter(c => c.keterangan === 'TL').length / data.candidates.length) * 100).toFixed(2)}%`],
    ['TH (Tidak Hadir)', data.candidates.filter(c => c.keterangan === 'TH').length, `${((data.candidates.filter(c => c.keterangan === 'TH').length / data.candidates.length) * 100).toFixed(2)}%`],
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
  statisticsWorksheet.getColumn(1).width = 40 // Statistic/Status column
  statisticsWorksheet.getColumn(2).width = 15 // Value/Count column
  statisticsWorksheet.getColumn(3).width = 15 // Percentage column
  
  // Convert workbook to buffer
  const buffer = await workbook.xlsx.writeBuffer()
  return buffer as ArrayBuffer
}

export async function downloadExcel(data: ExcelExportData, filename?: string): Promise<void> {
  const buffer = await createExcelBuffer(data)
  
  // Create blob and download link
  const blob = new Blob([buffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  })
  
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  
  const defaultFilename = `SSCASN_Results_${data.metadata.school || 'Export'}_${data.metadata.year || new Date().getFullYear()}.xlsx`
  link.href = url
  link.download = filename || defaultFilename
  
  document.body.appendChild(link)
  link.click()
  
  // Clean up
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Function to create Excel from raw processing lines (for debugging)
export async function createExcelFromProcessingLines(lines: string[], filename?: string): Promise<void> {
  // Filter out non-candidate lines
  const candidateLines = lines.filter(line => {
    const trimmedLine = line.trim()
    if (!trimmedLine || trimmedLine.length < 10) return false
    if (trimmedLine.includes('Processing line:')) return false
    if (trimmedLine.includes('No Peserta') || trimmedLine.includes('Keterangan') || trimmedLine.includes('Halaman')) return false
    if (trimmedLine.includes('P/L = Lulus PG')) return false
    if (trimmedLine.includes('Laporan digenerate')) return false
    if (trimmedLine.includes('PANITIA SELEKSI') || trimmedLine.includes('CALON MAHASISWA') || trimmedLine.includes('Seleksi Kompetensi')) return false
    
    // Check if it looks like candidate data (starts with number + S + numbers)
    return /^\d+S\d+/.test(trimmedLine)
  })
  
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Processing Lines')
  
  // Add header row
  const headerRow = worksheet.getRow(1)
  headerRow.values = ['Line Number', 'Content']
  headerRow.font = { bold: true }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  }
  headerRow.alignment = { horizontal: 'center' }
  
  // Add data rows
  candidateLines.forEach((line, index) => {
    const row = worksheet.getRow(index + 2)
    row.values = [index + 1, line]
  })
  
  // Set column widths
  worksheet.getColumn(1).width = 12 // Line Number
  worksheet.getColumn(2).width = 80 // Content
  
  // Convert to buffer and download
  const buffer = await workbook.xlsx.writeBuffer()
  
  const blob = new Blob([buffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  })
  
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  
  link.href = url
  link.download = filename || `Processing_Lines_${new Date().toISOString().split('T')[0]}.xlsx`
  
  document.body.appendChild(link)
  link.click()
  
  // Clean up
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}