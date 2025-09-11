
// ================== lib/dataFormatter.ts ==================
import { ExtractedData, Candidate, ExamMetadata } from '@/types'

export function formatExtractedData(
  metadata: ExamMetadata,
  candidates: Candidate[]
): ExtractedData {
  // Calculate statistics
  const scores = candidates.map(c => c.total)
  const twkScores = candidates.map(c => c.twk)
  const tiuScores = candidates.map(c => c.tiu)
  const tkpScores = candidates.map(c => c.tkp)
  
  const average = scores.reduce((a, b) => a + b, 0) / scores.length
  const sorted = [...scores].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  
  // Calculate standard deviation
  const squaredDiffs = scores.map(score => Math.pow(score - average, 2))
  const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / scores.length
  const standardDeviation = Math.sqrt(avgSquaredDiff)
  
  // Calculate score distribution
  const ranges = [
    { min: 250, max: 300, label: '250-300' },
    { min: 300, max: 350, label: '300-350' },
    { min: 350, max: 400, label: '350-400' },
    { min: 400, max: 450, label: '400-450' },
    { min: 450, max: 500, label: '450-500' }
  ]
  
  const distribution = ranges.map(range => {
    const count = scores.filter(s => s >= range.min && s < range.max).length
    return {
      range: range.label,
      count,
      percentage: (count / scores.length) * 100
    }
  })
  
  return {
    metadata,
    candidates,
    statistics: {
      totalCandidates: candidates.length,
      averageScore: average,
      medianScore: median,
      standardDeviation,
      scoreDistribution: distribution,
      passingRate: (candidates.filter(c => c.keterangan === 'P/L').length / candidates.length) * 100,
      scoreBreakdown: {
        twk: {
          avg: twkScores.reduce((a, b) => a + b, 0) / twkScores.length,
          min: Math.min(...twkScores),
          max: Math.max(...twkScores)
        },
        tiu: {
          avg: tiuScores.reduce((a, b) => a + b, 0) / tiuScores.length,
          min: Math.min(...tiuScores),
          max: Math.max(...tiuScores)
        },
        tkp: {
          avg: tkpScores.reduce((a, b) => a + b, 0) / tkpScores.length,
          min: Math.min(...tkpScores),
          max: Math.max(...tkpScores)
        }
      }
    }
  }
}