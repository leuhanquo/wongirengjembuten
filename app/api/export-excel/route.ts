// ================== app/api/export-excel/route.ts ==================
import { NextRequest, NextResponse } from 'next/server'
import * as ExcelJS from 'exceljs'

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

async function createExcelBuffer(data: ParsedData): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook()
  
  // Set workbook properties
  workbook.creator = 'SSCASN Results Processor'
  workbook.created = new Date()
  workbook.modified = new Date()
  
  // Create metadata worksheet
  const metadataWorksheet = workbook.addWorksheet('Metadata')
  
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
  statisticsWorksheet.getColumn(1).width = 40
  statisticsWorksheet.getColumn(2).width = 15
  statisticsWorksheet.getColumn(3).width = 15
  
  // Convert workbook to buffer
  const buffer = await workbook.xlsx.writeBuffer()
  return buffer as ArrayBuffer
}

// Helper function to get the base URL
function getBaseUrl(request: NextRequest): string {
  const protocol = request.headers.get('x-forwarded-proto') || 'http'
  const host = request.headers.get('host')
  
  if (host) {
    return `${protocol}://${host}`
  }
  
  // Fallback URLs
  return process.env.NEXTAUTH_URL || 
         process.env.VERCEL_URL || 
         'http://localhost:3000'
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload a PDF file.' },
        { status: 400 }
      )
    }

    // Convert file to buffer for processing
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    console.log('Processing PDF file:', file.name, 'Size:', buffer.length)

    // Extract data from PDF using your existing extraction logic
    let extractedData: ParsedData
    
    try {
      // Create a new FormData for the internal API call
      const extractFormData = new FormData()
      const fileBlob = new Blob([buffer], { type: 'application/pdf' })
      const fileObject = new File([fileBlob], file.name, { type: 'application/pdf' })
      extractFormData.append('file', fileObject)

      // Get the correct base URL
      const baseUrl = getBaseUrl(request)
      const extractUrl = `${baseUrl}/api/extract`
      
      console.log('Making internal API call to:', extractUrl)

      // Make internal API call to your existing extract endpoint
      const extractResponse = await fetch(extractUrl, {
        method: 'POST',
        body: extractFormData,
        headers: {
          // Forward some headers from the original request
          'user-agent': request.headers.get('user-agent') || '',
        }
      })

      console.log('Extract API response status:', extractResponse.status)

      if (!extractResponse.ok) {
        const errorText = await extractResponse.text()
        console.error('Extract API error:', errorText)
        throw new Error(`Failed to extract data from PDF: ${extractResponse.status} ${errorText}`)
      }

      extractedData = await extractResponse.json()
      
      console.log('Extracted data preview:', {
        metadataKeys: Object.keys(extractedData.metadata || {}),
        candidatesCount: extractedData.candidates?.length || 0,
        firstCandidate: extractedData.candidates?.[0] || null
      })

      // Validate extracted data
      if (!extractedData || !extractedData.candidates || !Array.isArray(extractedData.candidates)) {
        throw new Error('Invalid extracted data structure - no candidates array found')
      }

      if (extractedData.candidates.length === 0) {
        console.warn('No candidates found in extracted data')
        // Don't throw error, proceed with empty candidate list
      }
      
    } catch (extractionError) {
      console.error('PDF extraction failed:', extractionError)
      return NextResponse.json(
        { 
          error: 'Failed to extract data from PDF. Please ensure the file is a valid SSCASN results PDF.',
          details: extractionError instanceof Error ? extractionError.message : 'Unknown extraction error'
        },
        { status: 400 }
      )
    }

    console.log('Creating Excel buffer with', extractedData.candidates.length, 'candidates')

    // Create Excel file using ExcelJS
    const excelBuffer = await createExcelBuffer(extractedData)
    
    // Generate filename
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `SSCASN_Results_${extractedData.metadata?.school?.replace(/[^a-zA-Z0-9]/g, '_') || 'Export'}_${extractedData.metadata?.year || timestamp}.xlsx`
    
    console.log('Generated Excel file:', filename, 'Size:', excelBuffer.byteLength)

    // Return Excel file as response
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': excelBuffer.byteLength.toString(),
      },
    })

  } catch (error) {
    console.error('Export Excel API error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error occurred while processing the file',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}