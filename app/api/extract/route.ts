// ================== app/api/extract/route.ts ==================
import { NextRequest, NextResponse } from 'next/server'
import pdf from 'pdf-parse'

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

// Extract text from PDF using pdf-parse
async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    const data = await pdf(buffer)
    return data.text
  } catch (error) {
    console.error('Error extracting text from PDF:', error)
    throw new Error('Failed to extract text from PDF')
  }
}

// Parse candidate from a single line
function parseCandidateFromLine(line: string): Candidate | null {
  // Pattern for lines like: 1S23300501200003923000006P/LMEILATIFAH SHALSAJIANI140165195500
  // Structure: {no}{participantId}{educationCode}{status}{name}{scores}
  
  // First, try the standard pattern with name inline
  const candidateRegex = /^(\d+)(S\d+)(\d{7})(P\/L|P|PA\/L|PA|RP\/L|TL|TH)([A-Z\s]+?)(\d{3})(\d{3})(\d{3})(\d{3})$/
  
  let match = line.match(candidateRegex)
  
  if (match) {
    const [, no, noPeserta, kodePendidikan, keterangan, nama, twk, tiu, tkp, total] = match
    
    return {
      no: parseInt(no),
      noPeserta: noPeserta,
      kodePendidikan: kodePendidikan,
      nama: nama.trim(),
      twk: parseInt(twk),
      tiu: parseInt(tiu), 
      tkp: parseInt(tkp),
      total: parseInt(total),
      keterangan: keterangan,
      halaman: 1 // You might need to track page numbers separately
    }
  }
  
  // Try alternative pattern for split lines (like line 83 in your log)
  const splitLineRegex = /^(\d+)(S\d+)(\d{7})(P\/L|P|PA\/L|PA|RP\/L|TL|TH)$/
  match = line.match(splitLineRegex)
  
  if (match) {
    // This indicates the name is on the next line, return partial data
    return {
      no: parseInt(match[1]),
      noPeserta: match[2],
      kodePendidikan: match[3],
      nama: '', // To be filled from next line
      twk: 0,
      tiu: 0,
      tkp: 0,
      total: 0,
      keterangan: match[4],
      halaman: 1
    }
  }
  
  return null
}

// Parse all candidates from lines, handling split lines
function parseAllCandidates(lines: string[]): Candidate[] {
  const candidates: Candidate[] = []
  let pendingCandidate: Candidate | null = null
  
  console.log('Starting candidate parsing...')
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    
    console.log(`Processing line: ${line}`)
    
    // Skip empty lines and headers
    if (!line || 
        line.includes('PANITIA SELEKSI NASIONAL') ||
        line.includes('CALON MAHASISWA') ||
        line.includes('Seleksi Kompetensi Dasar') ||
        line.includes('P/L = Lulus PG') ||
        line.includes('Laporan digenerate') ||
        line.startsWith('Jurusan') ||
        line.startsWith('Sekolah') ||
        line.startsWith('Reguler') ||
        line.startsWith('Jenis Formasi') ||
        line.includes('REKAP HASIL') ||
        line.includes('STATISTIK') ||
        line.includes('RINCIAN')) {
      continue
    }
    
    // If we have a pending candidate (from split line), try to complete it
    if (pendingCandidate && pendingCandidate.nama === '') {
      // Check if this line is a name followed by scores
      const nameWithScoresMatch = line.match(/^([A-Z\s]+?)(\d{3})(\d{3})(\d{3})(\d{3})$/)
      if (nameWithScoresMatch) {
        pendingCandidate.nama = nameWithScoresMatch[1].trim()
        pendingCandidate.twk = parseInt(nameWithScoresMatch[2])
        pendingCandidate.tiu = parseInt(nameWithScoresMatch[3])
        pendingCandidate.tkp = parseInt(nameWithScoresMatch[4])
        pendingCandidate.total = parseInt(nameWithScoresMatch[5])
        
        console.log('Completed split candidate:', pendingCandidate)
        candidates.push(pendingCandidate)
        pendingCandidate = null
        continue
      }
      
      // Check if this line is just a name (scores might be on next line)
      if (/^[A-Z\s]+$/.test(line) && !line.match(/^\d/)) {
        pendingCandidate.nama = line.trim()
        // Look for scores in the next line
        if (i < lines.length - 1) {
          const nextLine = lines[i + 1].trim()
          const scoresMatch = nextLine.match(/^(\d{3})(\d{3})(\d{3})(\d{3})/)
          if (scoresMatch) {
            pendingCandidate.twk = parseInt(scoresMatch[1])
            pendingCandidate.tiu = parseInt(scoresMatch[2])
            pendingCandidate.tkp = parseInt(scoresMatch[3])
            pendingCandidate.total = parseInt(scoresMatch[4])
            i++ // Skip the scores line
          }
        }
        
        console.log('Completed split candidate:', pendingCandidate)
        candidates.push(pendingCandidate)
        pendingCandidate = null
        continue
      }
    }
    
    // Try to parse as a complete candidate line
    const candidate = parseCandidateFromLine(line)
    
    if (candidate) {
      if (candidate.nama === '') {
        // This is a split line candidate, store for completion
        console.log('Found split candidate:', candidate)
        pendingCandidate = candidate
      } else {
        // Complete candidate, add to list
        console.log('Found complete candidate:', candidate)
        candidates.push(candidate)
      }
    }
  }
  
  console.log(`Total candidates found: ${candidates.length}`)
  return candidates
}

// Parse metadata from lines
function parseMetadata(lines: string[]): ExamMetadata {
  console.log('Starting metadata extraction...')
  
  let institution = 'PANITIA SELEKSI NASIONAL'
  let year = '2023'
  let program = 'CALON MAHASISWA SEKOLAH KEDINASAN'
  let school = ''
  let schoolCode = ''
  let major = ''
  let majorCode = ''
  let location = ''
  let locationCode = ''
  let formationType = ''
  let formationCode = ''
  let education: string[] = []
  
  for (const line of lines) {
    // Extract school info
    const schoolMatch = line.match(/Sekolah(\d+)(.+?):-/)
    if (schoolMatch) {
      schoolCode = schoolMatch[1]
      school = schoolMatch[2].trim()
    }
    
    // Extract major info  
    const majorMatch = line.match(/Jurusan(\d+)(.+?):-/)
    if (majorMatch) {
      majorCode = majorMatch[1]
      major = majorMatch[2].trim()
    }
    
    // Extract formation info
    const formationMatch = line.match(/Jenis Formasi(\w+)(.+)/)
    if (formationMatch) {
      formationCode = formationMatch[1]
      formationType = formationMatch[2].trim()
    }
    
    // Extract location info
    const locationMatch = line.match(/(\d+)Lokasi Formasi:-/)
    if (locationMatch) {
      locationCode = locationMatch[1]
    }
    
    // Extract education types
    const educationMatch = line.match(/\((\d+)\)\s*([^/]+)/)
    if (educationMatch) {
      education.push(`${educationMatch[1]}: ${educationMatch[2].trim()}`)
    }
  }
  
  return {
    institution,
    year,
    program,
    school,
    schoolCode,
    major,
    majorCode,
    location,
    locationCode,
    formationType,
    formationCode,
    education,
    totalFormations: 1,
    totalParticipants: 0, // Will be calculated from candidates
    attended: 0, // Will be calculated from candidates
    notAttended: 0, // Will be calculated from candidates
    passed: 0, // Will be calculated from candidates
    passedPercentage: 0, // Will be calculated from candidates
    followUpTest: 0, // Will be calculated from candidates
    followUpPercentage: 0, // Will be calculated from candidates
    highestScore: 0, // Will be calculated from candidates
    lowestScore: 0, // Will be calculated from candidates
    extractedDate: new Date().toISOString(),
    totalPages: 1 // You might want to extract this from PDF
  }
}

// Calculate statistics from candidates
function calculateStatistics(metadata: ExamMetadata, candidates: Candidate[]): ExamMetadata {
  const totalParticipants = candidates.length
  const attended = candidates.filter(c => c.keterangan !== 'TH').length
  const notAttended = candidates.filter(c => c.keterangan === 'TH').length
  
  const passedStatuses = ['P/L', 'P', 'PA/L', 'PA', 'RP/L']
  const passed = candidates.filter(c => passedStatuses.includes(c.keterangan)).length
  const followUpTest = candidates.filter(c => ['P/L', 'PA/L', 'RP/L'].includes(c.keterangan)).length
  
  const scores = candidates.map(c => c.total).filter(s => s > 0)
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0
  
  const passedPercentage = totalParticipants > 0 ? (passed / totalParticipants) * 100 : 0
  const followUpPercentage = totalParticipants > 0 ? (followUpTest / totalParticipants) * 100 : 0
  
  return {
    ...metadata,
    totalParticipants,
    attended,
    notAttended,
    passed,
    passedPercentage,
    followUpTest,
    followUpPercentage,
    highestScore,
    lowestScore
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('Extract API called')
    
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

    console.log('Processing PDF file:', file.name)

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    
    // Extract text from PDF
    const textContent = await extractTextFromPDF(buffer)
    console.log('Extracted text length:', textContent.length)
    
    // Split into lines
    const lines = textContent.split('\n').map(line => line.trim()).filter(line => line.length > 0)
    console.log('Total lines:', lines.length)
    
    // Parse candidates
    const candidates = parseAllCandidates(lines)
    console.log('Parsed candidates:', candidates.length)
    
    // Parse metadata
    let metadata = parseMetadata(lines)
    
    // Calculate statistics
    metadata = calculateStatistics(metadata, candidates)
    
    const result: ParsedData = {
      metadata,
      candidates
    }
    
    console.log('Final result:', {
      candidatesCount: result.candidates.length,
      metadataKeys: Object.keys(result.metadata)
    })
    
    return NextResponse.json(result)

  } catch (error) {
    console.error('Extract API error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to extract data from PDF',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}