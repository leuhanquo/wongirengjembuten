// ================== types/index.ts ==================
export interface Candidate {
  no: number
  noPeserta: string
  kodePendidikan: string
  nama: string
  twk: number
  tiu: number
  tkp: number
  total: number
  keterangan: string
  halaman?: number
}

export interface ExamMetadata {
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

export interface ExtractedData {
  metadata: ExamMetadata
  candidates: Candidate[]
  statistics: {
    totalCandidates: number
    averageScore: number
    medianScore: number
    standardDeviation: number
    scoreDistribution: {
      range: string
      count: number
      percentage: number
    }[]
    passingRate: number
    scoreBreakdown: {
      twk: { avg: number; min: number; max: number }
      tiu: { avg: number; min: number; max: number }
      tkp: { avg: number; min: number; max: number }
    }
  }
}

export interface ProcessingStatus {
  stage: 'idle' | 'uploading' | 'parsing' | 'processing' | 'complete' | 'error'
  progress: number
  message: string
}