// ================== lib/pdfParser.ts ==================
import { Candidate, ExamMetadata } from '@/types'
import pdfParse from 'pdf-parse'

export async function parsePDF(buffer: ArrayBuffer): Promise<{
  metadata: ExamMetadata
  candidates: Candidate[]
}> {
  try {
    // Convert ArrayBuffer to Buffer for pdf-parse
    const pdfBuffer = Buffer.from(buffer)
    
    // Parse PDF using pdf-parse
    const pdfData = await pdfParse(pdfBuffer)
    const fullText = pdfData.text
    const totalPages = pdfData.numpages
    
    console.log('PDF parsed successfully. Pages:', totalPages)
    console.log('Full text sample:', fullText.substring(0, 1000))
    
    const metadata: ExamMetadata = {
      institution: '',
      year: '2023',
      program: '',
      school: '',
      schoolCode: '',
      major: '',
      majorCode: '',
      location: '',
      locationCode: '',
      formationType: '',
      formationCode: '',
      education: [],
      totalFormations: 0,
      totalParticipants: 0,
      attended: 0,
      notAttended: 0,
      passed: 0,
      passedPercentage: 0,
      followUpTest: 0,
      followUpPercentage: 0,
      highestScore: 0,
      lowestScore: 0,
      extractedDate: new Date().toISOString(),
      totalPages: totalPages
    }
    
    const candidates: Candidate[] = []
    
    // Parse metadata from the full text
    console.log('Starting metadata extraction...')
    
    // Extract institution
    if (fullText.includes('PANITIA SELEKSI NASIONAL')) {
      metadata.institution = 'PANITIA SELEKSI NASIONAL'
    }
    
    // Extract program
    if (fullText.includes('CALON MAHASISWA SEKOLAH KEDINASAN')) {
      metadata.program = 'CALON MAHASISWA SEKOLAH KEDINASAN'
    }
    
    // Extract year
    const yearMatch = fullText.match(/(?:KEDINASAN|SELEKSI)\s+(\d{4})/i)
    if (yearMatch) {
      metadata.year = yearMatch[1]
    }
    
    // Extract school information - more specific pattern
    const schoolMatch = fullText.match(/Sekolah\s+(\d+)\s+([^:]+):/i)
    if (schoolMatch) {
      metadata.schoolCode = schoolMatch[1].trim()
      metadata.school = schoolMatch[2].trim()
    }
    
    // Extract major/jurusan information
    const majorMatch = fullText.match(/Jurusan\s+(\d+)\s+([^:]+):/i)
    if (majorMatch) {
      metadata.majorCode = majorMatch[1].trim()
      metadata.major = majorMatch[2].trim()
    }
    
    // Extract formation type
    const formationMatch = fullText.match(/Jenis\s+Formasi\s+([A-Z0-9]+)\s+([^:]+)/i)
    if (formationMatch) {
      metadata.formationCode = formationMatch[1].trim()
      metadata.formationType = formationMatch[2].trim()
    }
    
    // Extract statistics from the statistics section
    const formationCountMatch = fullText.match(/Jumlah\s+Formasi\s+(\d+)/i)
    if (formationCountMatch) {
      metadata.totalFormations = parseInt(formationCountMatch[1])
    }
    
    const participantsMatch = fullText.match(/Jumlah\s+Peserta\s+(\d+)/i)
    if (participantsMatch) {
      metadata.totalParticipants = parseInt(participantsMatch[1])
    }
    
    const attendedMatch = fullText.match(/Hadir\s+(\d+)/i)
    if (attendedMatch) {
      metadata.attended = parseInt(attendedMatch[1])
    }
    
    // Extract scores
    const scoresMatch = fullText.match(/Tertinggi\s+Terendah\s+(\d+)\s+(\d+)/i)
    if (scoresMatch) {
      metadata.highestScore = parseInt(scoresMatch[1])
      metadata.lowestScore = parseInt(scoresMatch[2])
    }
    
    // Extract percentage
    const percentageMatch = fullText.match(/(\d+\.?\d+)%/g)
    if (percentageMatch && percentageMatch.length > 0) {
      metadata.passedPercentage = parseFloat(percentageMatch[0].replace('%', ''))
    }
    
    // Parse candidate data using multiple approaches
    console.log('Starting candidate parsing...')
    
    // Split into lines and process each line
    const lines = fullText.split(/[\n\r]+/)
    let candidateNumber = 0
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      // Skip empty lines and headers
      if (!line || line.length < 20) continue
      if (line.includes('No Peserta') || line.includes('Keterangan') || line.includes('Halaman')) continue
      
      console.log('Processing line:', line)
      
      // Multiple patterns to try for candidate data
      const patterns = [
        // Pattern 1: Standard SSCASN format with spaces
        /^(\d+)\s+(S\d+)\s+(\d+)\s+([A-Z\s'.,\-\/]+?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(P\/L|P|PA\/L|PA|RP\/L|TL|TH)\s*$/i,
        
        // Pattern 2: More flexible spacing
        /(\d+)\s+(S\d+)\s+(\d+)\s+([A-Z][A-Z\s'.,\-\/]+?)\s+(\d{2,3})\s+(\d{2,3})\s+(\d{2,3})\s+(\d{3})\s+(P\/L|P|PA\/L|PA|RP\/L|TL|TH)/i,
        
        // Pattern 3: Handle names with special characters
        /^(\d+)\s+(S\d{13})\s+(\d{7})\s+([A-Z][A-Z\s'.,\-\/]+?)\s+(\d{2,3})\s+(\d{2,3})\s+(\d{2,3})\s+(\d{3})\s+(P\/L|P|PA\/L|PA|RP\/L|TL|TH)$/i,
        
        // Pattern 4: Very specific for the format in your PDF
        /(\d+)\s+S(\d{13})\s+(\d{7})\s+([A-Z][A-Z\s'.,\-\/]+?[A-Z])\s+(\d{2,3})\s+(\d{2,3})\s+(\d{2,3})\s+(\d{3})\s+(P\/L|P|PA\/L|PA|RP\/L|TL|TH)/i
      ]
      
      let match = null
      let patternUsed = -1
      
      for (let p = 0; p < patterns.length; p++) {
        match = line.match(patterns[p])
        if (match) {
          patternUsed = p
          console.log(`Match found with pattern ${p}:`, match)
          break
        }
      }
      
      if (match) {
        candidateNumber++
        
        // Adjust for different pattern structures
        let noPeserta, kodePendidikan, nama, twk, tiu, tkp, total, keterangan
        
        if (patternUsed === 3) {
          // Pattern 4 has different capture groups
          noPeserta = 'S' + match[2]
          kodePendidikan = match[3]
          nama = match[4]
          twk = parseInt(match[5])
          tiu = parseInt(match[6])
          tkp = parseInt(match[7])
          total = parseInt(match[8])
          keterangan = match[9]
        } else {
          // Standard patterns
          noPeserta = match[2]
          kodePendidikan = match[3]
          nama = match[4]
          twk = parseInt(match[5])
          tiu = parseInt(match[6])
          tkp = parseInt(match[7])
          total = parseInt(match[8])
          keterangan = match[9]
        }
        
        // Clean up the name
        nama = nama.trim().replace(/\s+/g, ' ')
        
        // Validate scores
        if (twk >= 0 && twk <= 200 && tiu >= 0 && tiu <= 200 && 
            tkp >= 0 && tkp <= 220 && total >= 100 && total <= 600) {
          
          candidates.push({
            no: candidateNumber,
            noPeserta: noPeserta,
            kodePendidikan: kodePendidikan,
            nama: nama,
            twk: twk,
            tiu: tiu,
            tkp: tkp,
            total: total,
            keterangan: keterangan,
            halaman: 1 // Will be updated if we can determine page numbers
          })
          
          console.log(`Added candidate ${candidateNumber}: ${nama} - ${total}`)
        } else {
          console.log('Invalid scores, skipping:', { twk, tiu, tkp, total })
        }
      }
    }
    
    console.log(`Total candidates found: ${candidates.length}`)
    
    // Calculate derived metadata from actual candidate data
    if (candidates.length > 0) {
      // Update statistics based on actual data
      if (metadata.totalParticipants === 0) {
        metadata.totalParticipants = candidates.length
      }
      
      if (metadata.attended === 0) {
        metadata.attended = candidates.length
      }
      
      // Calculate scores
      const scores = candidates.map(c => c.total)
      metadata.highestScore = Math.max(...scores)
      metadata.lowestScore = Math.min(...scores)
      
      // Count passed candidates
      metadata.passed = candidates.filter(c => 
        c.keterangan === 'P/L' || 
        c.keterangan === 'P' || 
        c.keterangan === 'PA/L' || 
        c.keterangan === 'PA' || 
        c.keterangan === 'RP/L'
      ).length
      
      // Calculate pass percentage
      metadata.passedPercentage = (metadata.passed / candidates.length) * 100
    }
    
    metadata.notAttended = metadata.totalParticipants - metadata.attended
    
    return {
      metadata,
      candidates
    }
    
  } catch (error) {
    console.error('Error parsing PDF:', error)
    throw new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}