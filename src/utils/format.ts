import { BULAN_INDONESIA } from "@/constants/status"

export function formatDateId(dateStr?: string): string {
  if (!dateStr) return "-"
  const parsed = parseDateSafe(dateStr)
  if (!parsed) return dateStr
  const day = String(parsed.getDate()).padStart(2, "0")
  const monthMeta = BULAN_INDONESIA[parsed.getMonth()]
  const monthShort = monthMeta ? monthMeta.short : ""
  return `${day} ${monthShort} ${parsed.getFullYear()}`
}

export function formatDateRangeId(start?: string, end?: string): string {
  if (!start && !end) return "-"
  return `${formatDateId(start)} s.d ${formatDateId(end)}`
}

export function formatDateTimeId(isoStr?: string): string {
  if (!isoStr) return "-"
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return isoStr
  const datePart = formatDateId(isoStr)
  const hh = String(d.getHours()).padStart(2, "0")
  const mm = String(d.getMinutes()).padStart(2, "0")
  return `${datePart}, ${hh}:${mm} WIB`
}

export function parseDateSafe(dateStr: string): Date | null {
  if (!dateStr) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split("-").map(Number)
    return new Date(y, m - 1, d)
  }
  const d = new Date(dateStr)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatYearNow(): number {
  return new Date().getFullYear()
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function generateNomorPermohonan(indexSeed?: number): string {
  const now = new Date()
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`
  const rand =
    indexSeed !== undefined
      ? String(indexSeed).padStart(4, "0")
      : String(Math.floor(1000 + Math.random() * 9000))
  return `REQ-${ym}-${rand}`
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const UUID_MATCH_REGEX =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i

/**
 * Menghasilkan UUID v4 acak yang valid.
 */
export function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function buildCertificateQrValue(certificateIdentifier: string): string {
  const clean = certificateIdentifier.trim()
  if (typeof window === "undefined") return clean
  return `${window.location.origin}${window.location.pathname}#/cek-sertifikat?id=${encodeURIComponent(clean)}`
}

/**
 * Mengekstrak identifier sertifikat (UUID v4 atau nomor sertifikat) dari payload QR Code:
 * - URL penuh / HashRouter URL (misal https://.../#/cek-sertifikat?id=<UUID> atau ?nomor=CERT-...)
 * - JSON string (misal {"id":"...", "certificateUuid":"...", "nomorSertifikat":"..."})
 * - String UUID v4 langsung
 * - String nomor sertifikat langsung (misal CERT-AVSEC-2026-0001)
 */
export function extractCertificateIdentifierFromQr(rawValue: string): string {
  const trimmed = rawValue.trim()
  if (!trimmed) return ""

  // Cek format JSON
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      const candidate =
        parsed.id ??
        parsed.certificateUuid ??
        parsed.uuid ??
        parsed.nomorSertifikat ??
        parsed.nomor ??
        parsed.certificateNumber ??
        parsed.cert
      if (typeof candidate === "string" && candidate.trim()) {
        return candidate.trim()
      }
    } catch {
      // Lanjut ke parsing URL / plain text
    }
  }

  // Cek query param baik sebelum maupun setelah hash (#/cek-sertifikat?id=... atau ?nomor=...)
  const queryIndex = trimmed.indexOf("?")
  if (queryIndex !== -1) {
    const queryStr = trimmed.slice(queryIndex + 1)
    const params = new URLSearchParams(queryStr)
    const fromParam =
      params.get("id") ??
      params.get("uuid") ??
      params.get("certificateUuid") ??
      params.get("nomor") ??
      params.get("cert") ??
      params.get("nomorSertifikat") ??
      params.get("no")
    if (fromParam && fromParam.trim()) {
      return fromParam.trim()
    }
  }

  // Cek apakah mengandung pola UUID
  const uuidMatch = trimmed.match(UUID_MATCH_REGEX)
  if (uuidMatch) {
    return uuidMatch[0].toLowerCase()
  }

  // Cek pola nomor sertifikat standar di dalam teks
  const certMatch = trimmed.match(/CERT-[A-Z0-9-]+/i)
  if (certMatch) {
    return certMatch[0].toUpperCase()
  }

  return trimmed
}

// Alias backward-compatible
export const extractCertificateNumberFromQr = extractCertificateIdentifierFromQr

export function getMonthYearFromDate(dateStr: string): { month: number; year: number } | null {
  const parsed = parseDateSafe(dateStr)
  if (!parsed) return null
  return { month: parsed.getMonth() + 1, year: parsed.getFullYear() }
}

export function toIsoDateInput(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export const CERTIFICATE_VALIDITY_YEARS = 2
export const CERTIFICATE_EXPIRING_SOON_DAYS = 90

/**
 * Mengonversi Date atau ISO string menjadi format YYYY-MM-DD sesuai tanggal lokal.
 */
export function toLocalIsoDate(dateInput: Date | string): string {
  if (dateInput instanceof Date) {
    return toIsoDateInput(dateInput)
  }
  const parsed = parseDateSafe(dateInput)
  if (!parsed) {
    // Jika tidak dapat di-parse, cek regex sederhana atau fallback
    const match = /^\d{4}-\d{2}-\d{2}/.exec(dateInput)
    if (match) return match[0]
    return toIsoDateInput(new Date())
  }
  return toIsoDateInput(parsed)
}

/**
 * Menambahkan sejumlah tahun ke string tanggal (YYYY-MM-DD atau ISO).
 * Aman menangani tahun kabisat (29 Feb -> 28 Feb pada tahun non-kabisat).
 */
export function addYearsToIsoDate(
  baseDateStr: string,
  years = CERTIFICATE_VALIDITY_YEARS,
): string {
  const parsed = parseDateSafe(baseDateStr) || new Date()
  const origYear = parsed.getFullYear()
  const origMonth = parsed.getMonth() // 0-based
  const origDay = parsed.getDate()

  const targetYear = origYear + years

  // Cek jika 29 Februari
  const isFeb29 = origMonth === 1 && origDay === 29
  let targetDay = origDay
  if (isFeb29) {
    // Tahun kabisat jika habis dibagi 4 dan (tidak habis 100 atau habis 400)
    const isTargetLeap =
      (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0
    if (!isTargetLeap) {
      targetDay = 28
    }
  }

  const resultDate = new Date(targetYear, origMonth, targetDay)
  return toIsoDateInput(resultDate)
}

/**
 * Menghitung tanggal terbit dan tanggal berlaku hingga dengan fallback otomatis (+2 tahun).
 */
export function resolveCertificateDates(cert: {
  tanggalTerbit?: string
  berlakuHingga?: string
  verifiedAt: string
}): { tanggalTerbit: string; berlakuHingga: string } {
  const tanggalTerbit = cert.tanggalTerbit || toLocalIsoDate(cert.verifiedAt)
  const berlakuHingga =
    cert.berlakuHingga || addYearsToIsoDate(tanggalTerbit, CERTIFICATE_VALIDITY_YEARS)

  return { tanggalTerbit, berlakuHingga }
}

export type CertificateValidityStatus = "aktif" | "akan_berakhir" | "kedaluwarsa"

export interface CertificateValidityInfo {
  status: CertificateValidityStatus
  label: string
  daysRemaining: number
}

/**
 * Menghitung status masa berlaku sertifikat berdasarkan tanggal berlakuHingga lokal.
 */
export function getCertificateValidity(
  berlakuHingga?: string,
): CertificateValidityInfo {
  if (!berlakuHingga) {
    return {
      status: "kedaluwarsa",
      label: "Kedaluwarsa",
      daysRemaining: -1,
    }
  }

  const expDate = parseDateSafe(berlakuHingga)
  if (!expDate) {
    return {
      status: "kedaluwarsa",
      label: "Kedaluwarsa",
      daysRemaining: -1,
    }
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const expDay = new Date(expDate.getFullYear(), expDate.getMonth(), expDate.getDate())

  const diffMs = expDay.getTime() - today.getTime()
  const daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24))

  if (daysRemaining < 0) {
    return {
      status: "kedaluwarsa",
      label: "Kedaluwarsa",
      daysRemaining,
    }
  }

  if (daysRemaining <= CERTIFICATE_EXPIRING_SOON_DAYS) {
    return {
      status: "akan_berakhir",
      label: "Akan Berakhir",
      daysRemaining,
    }
  }

  return {
    status: "aktif",
    label: "Aktif",
    daysRemaining,
  }
}

/**
 * Menyamarkan digit tengah NIK untuk tampilan publik (perlindungan data pribadi).
 * Contoh: 3173011508950001 -> 317301******0001
 */
export function maskNik(nik: string): string {
  const clean = nik.trim()
  if (!clean) return "-"
  if (clean.length >= 10) {
    const head = clean.slice(0, 6)
    const tail = clean.slice(-4)
    const maskedMiddle = "*".repeat(clean.length - 10)
    return `${head}${maskedMiddle}${tail}`
  }
  if (clean.length >= 4) {
    const head = clean.slice(0, 2)
    const tail = clean.slice(-2)
    return `${head}${"*".repeat(clean.length - 4)}${tail}`
  }
  return "*".repeat(clean.length)
}
