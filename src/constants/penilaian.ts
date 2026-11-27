export interface AssessmentCriterion {
  id: string
  number: number
  label: string
  shortLabel: string
  description: string
}

/**
 * Daftar 10 kriteria penilaian Ujian Komprehensif.
 * Disimpan dalam satu file konstanta agar mudah disesuaikan dengan regulasi terbaru.
 */
export const KRITERIA_PENILAIAN: readonly AssessmentCriterion[] = [
  {
    id: "k1",
    number: 1,
    label: "Penguasaan Regulasi & Dasar Hukum Penerbangan",
    shortLabel: "Regulasi Penerbangan",
    description: "Pemahaman UU Penerbangan, PM/KP Dirjen, dan ICAO Annex terkait.",
  },
  {
    id: "k2",
    number: 2,
    label: "Standar Operasional Prosedur (SOP) & Keselamatan",
    shortLabel: "SOP & Keselamatan",
    description: "Kepatuhan terhadap prosedur operasi standar dan budaya keselamatan.",
  },
  {
    id: "k3",
    number: 3,
    label: "Pengoperasian Peralatan & Sarana Kerja",
    shortLabel: "Pengoperasian Alat",
    description: "Kecakapan mengoperasikan peralatan sesuai bidang kewenangan.",
  },
  {
    id: "k4",
    number: 4,
    label: "Identifikasi Ancaman, Bahaya & Barang Terlarang",
    shortLabel: "Identifikasi Ancaman",
    description: "Ketepatan deteksi potensi bahaya, prohibited items, dan risiko operasional.",
  },
  {
    id: "k5",
    number: 5,
    label: "Prosedur Pemeriksaan & Pengendalian Akses",
    shortLabel: "Pemeriksaan & Akses",
    description: "Ketelitian verifikasi dokumen, orang, barang, dan area terbatas.",
  },
  {
    id: "k6",
    number: 6,
    label: "Penanganan Keadaan Darurat & Kontinjensi",
    shortLabel: "Keadaan Darurat",
    description: "Kecepatan dan ketepatan respon pada simulasi insiden atau kondisi darurat.",
  },
  {
    id: "k7",
    number: 7,
    label: "Komunikasi, Koordinasi & Pelaporan",
    shortLabel: "Komunikasi & Laporan",
    description: "Kejelasan komunikasi radio/lisan, koordinasi tim, dan dokumentasi laporan.",
  },
  {
    id: "k8",
    number: 8,
    label: "Praktik Lapangan & Simulasi Operasional",
    shortLabel: "Praktik Lapangan",
    description: "Unjuk kerja langsung dalam skenario praktik operasional bandar udara.",
  },
  {
    id: "k9",
    number: 9,
    label: "Kedisiplinan, Sikap Kerja & Etika Profesi",
    shortLabel: "Disiplin & Etika",
    description: "Integritas, kerapian, kepatuhan instruksi, dan profesionalisme kerja.",
  },
  {
    id: "k10",
    number: 10,
    label: "Evaluasi Ujian Teori & Wawancara Komprehensif",
    shortLabel: "Teori & Wawancara",
    description: "Penguasaan menyeluruh pada ujian tertulis dan uji lisan komprehensif.",
  },
] as const

export const PASSING_SCORE_THRESHOLD = 70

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
    const val = Number(scores[item.id] ?? 0)
    total += Number.isFinite(val) ? Math.min(100, Math.max(0, val)) : 0
  }
  return Math.round((total / KRITERIA_PENILAIAN.length) * 100) / 100
}
