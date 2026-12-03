export type BerkasCode =
  | "PHOTO"
  | "KTP"
  | "IJZH"
  | "SKSJR"
  | "SKCK"
  | "SKBA"
  | "BRFT"
  | "BRCT"

export interface BerkasRequirement {
  code: BerkasCode
  label: string
  description: string
  required: boolean
  acceptKind: "image_or_pdf" | "pdf"
}

export const PARTICIPANT_BERKAS_LIST: readonly BerkasRequirement[] = [
  {
    code: "PHOTO",
    label: "PHOTO",
    description: "Pas Foto Terbaru (JPG/PNG/WebP atau PDF)",
    required: true,
    acceptKind: "image_or_pdf",
  },
  {
    code: "KTP",
    label: "KTP",
    description: "Kartu Tanda Penduduk (PDF)",
    required: true,
    acceptKind: "pdf",
  },
  {
    code: "IJZH",
    label: "IJZH",
    description: "Ijazah Pendidikan Terakhir (PDF)",
    required: true,
    acceptKind: "pdf",
  },
  {
    code: "SKSJR",
    label: "SKSJR",
    description: "Surat Keterangan Sehat Jasmani & Rohani (PDF)",
    required: true,
    acceptKind: "pdf",
  },
  {
    code: "SKCK",
    label: "SKCK",
    description: "Surat Keterangan Catatan Kepolisian (PDF)",
    required: true,
    acceptKind: "pdf",
  },
  {
    code: "SKBA",
    label: "SKBA",
    description: "Surat Keterangan Bebas Narkoba / Bebas Alkohol (PDF)",
    required: true,
    acceptKind: "pdf",
  },
  {
    code: "BRFT",
    label: "BRFT",
    description: "Berkas Pendukung Tambahan 1 (PDF, Opsional)",
    required: false,
    acceptKind: "pdf",
  },
  {
    code: "BRCT",
    label: "BRCT",
    description: "Berkas Pendukung Tambahan 2 / Sertifikat Recurrent (PDF, Opsional)",
    required: false,
    acceptKind: "pdf",
  },
] as const

export const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

export const ALLOWED_PDF_MIME = ["application/pdf"] as const
export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const
export const ALLOWED_PHOTO_OR_PDF_MIME = [
  ...ALLOWED_IMAGE_MIME,
  ...ALLOWED_PDF_MIME,
] as const
export const ALLOWED_VIDEO_MIME = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const

export const PENDIDIKAN_OPTIONS = [
  "SLTA / SMA / SMK / MA",
  "D1 / Diploma I",
  "D2 / Diploma II",
  "D3 / Diploma III",
  "D4 / Sarjana Terapan",
  "S1 / Sarjana",
  "S2 / Magister",
] as const

export const JENJANG_PENDIDIKAN_OPTIONS = [
  "SD / Sederajat",
  "SMP / Sederajat",
  "SMA / SMK / MA",
  "D1 / D2 / D3",
  "D4 / S1",
  "S2 / S3",
] as const
