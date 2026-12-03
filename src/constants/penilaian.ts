export interface AssessmentCriterion {
  id: string
  number: number
  label: string
  shortLabel: string
  description: string
}

/**
 * Daftar 2 komponen penilaian Ujian Komprehensif:
 * 1. Ujian Tulis (50%)
 * 2. Ujian Praktik (50%)
 */
export const KRITERIA_PENILAIAN: readonly AssessmentCriterion[] = [
  {
    id: "ujian_tulis",
    number: 1,
    label: "Nilai Ujian Tulis",
    shortLabel: "Ujian Tulis",
    description: "Penilaian evaluasi teori / ujian tertulis komprehensif (bobot 50%, skala 0–100).",
  },
  {
    id: "ujian_praktik",
    number: 2,
    label: "Nilai Ujian Praktik",
    shortLabel: "Ujian Praktik",
    description: "Penilaian unjuk kerja / ujian praktik lapangan (bobot 50%, skala 0–100).",
  },
] as const

export const PASSING_SCORE_THRESHOLD = 70

function clampScore(raw: unknown): number {
  const val = Number(raw ?? 0)
  return Number.isFinite(val) ? Math.min(100, Math.max(0, val)) : 0
}

export function createDefaultScores(initialValue = 0): Record<string, number> {
  const result: Record<string, number> = {}
  for (const item of KRITERIA_PENILAIAN) {
    result[item.id] = initialValue
  }
  return result
}

export function calculateAverageScore(scores: Record<string, number>): number {
  if (KRITERIA_PENILAIAN.length === 0) return 0
  let total = 0
  for (const item of KRITERIA_PENILAIAN) {
    total += clampScore(scores[item.id])
  }
  return Math.round((total / KRITERIA_PENILAIAN.length) * 100) / 100
}

export interface ExamScoreBreakdown {
  ujianTulis: number
  ujianPraktik: number
  nilaiAkhir: number
}

export function getExamScoreBreakdown(scores: Record<string, number>): ExamScoreBreakdown {
  if (scores.ujian_tulis !== undefined || scores.ujian_praktik !== undefined) {
    const ujianTulis = clampScore(scores.ujian_tulis)
    const ujianPraktik = clampScore(scores.ujian_praktik)
    const nilaiAkhir = Math.round(((ujianTulis + ujianPraktik) / 2) * 100) / 100
    return { ujianTulis, ujianPraktik, nilaiAkhir }
  }

  // Fallback aman untuk data lama berformat k1..k10
  const legacyValues = Object.entries(scores)
    .filter(([key]) => /^k\d+$/i.test(key))
    .map(([, val]) => clampScore(val))

  if (legacyValues.length > 0) {
    const avg =
      Math.round((legacyValues.reduce((sum, v) => sum + v, 0) / legacyValues.length) * 100) / 100
    return {
      ujianTulis: avg,
      ujianPraktik: avg,
      nilaiAkhir: avg,
    }
  }

  return {
    ujianTulis: 0,
    ujianPraktik: 0,
    nilaiAkhir: 0,
  }
}
