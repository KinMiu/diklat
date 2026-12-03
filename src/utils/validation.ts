import {
  ALLOWED_IMAGE_MIME,
  ALLOWED_PDF_MIME,
  ALLOWED_PHOTO_OR_PDF_MIME,
  ALLOWED_VIDEO_MIME,
  MAX_IMAGE_SIZE_BYTES,
  MAX_PDF_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from "@/constants/berkas"

export type UploadFileKind = "pdf" | "image" | "image_or_pdf" | "video"

export interface ValidationResult {
  valid: boolean
  error?: string
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "")
  return digits.length >= 9 && digits.length <= 15
}

export function isValidNik(nik: string): boolean {
  return /^\d{16}$/.test(nik.trim())
}

export function isValidNib(nib: string): boolean {
  const clean = nib.trim()
  return /^\d{10,16}$/.test(clean)
}

export function isValidDateRange(startDate: string, endDate: string): boolean {
  if (!startDate || !endDate) return false
  return endDate >= startDate
}

export function isValidScore(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 100
}

function getLowerExtension(filename: string): string {
  const idx = filename.lastIndexOf(".")
  if (idx === -1) return ""
  return filename.slice(idx).toLowerCase()
}

export function validateUploadedFile(file: File, kind: UploadFileKind): ValidationResult {
  const ext = getLowerExtension(file.name)
  const mime = file.type.toLowerCase()

  if (kind === "pdf") {
    const validExt = ext === ".pdf"
    const validMime = (ALLOWED_PDF_MIME as readonly string[]).includes(mime)
    if (!validExt || !validMime) {
      return {
        valid: false,
        error: "File harus berformat PDF (.pdf) dengan MIME type application/pdf.",
      }
    }
    if (file.size > MAX_PDF_SIZE_BYTES) {
      return {
        valid: false,
        error: "Ukuran file PDF maksimal 5 MB.",
      }
    }
    if (file.size === 0) {
      return { valid: false, error: "File PDF kosong atau rusak." }
    }
    return { valid: true }
  }

  if (kind === "image") {
    const validExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext)
    const validMime = (ALLOWED_IMAGE_MIME as readonly string[]).includes(mime)
    if (!validExt || !validMime) {
      return {
        valid: false,
        error: "File harus berupa gambar berformat JPG, PNG, atau WebP.",
      }
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return {
        valid: false,
        error: "Ukuran gambar maksimal 5 MB.",
      }
    }
    if (file.size === 0) {
      return { valid: false, error: "File gambar kosong atau rusak." }
    }
    return { valid: true }
  }

  if (kind === "video") {
    const validExt = [".mp4", ".webm", ".mov"].includes(ext)
    const validMime =
      mime === "" || (ALLOWED_VIDEO_MIME as readonly string[]).includes(mime)
    if (!validExt || !validMime) {
      return {
        valid: false,
        error: "File video harus berformat MP4, WebM, atau MOV.",
      }
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      return {
        valid: false,
        error: "Ukuran file video maksimal 50 MB.",
      }
    }
    if (file.size === 0) {
      return { valid: false, error: "File video kosong atau rusak." }
    }
    return { valid: true }
  }

  // image_or_pdf
  const validExt = [".jpg", ".jpeg", ".png", ".webp", ".pdf"].includes(ext)
  const validMime = (ALLOWED_PHOTO_OR_PDF_MIME as readonly string[]).includes(mime)
  if (!validExt || !validMime) {
    return {
      valid: false,
      error: "File harus berupa gambar (JPG/PNG/WebP) atau dokumen PDF (.pdf).",
    }
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: "Ukuran file maksimal 5 MB.",
    }
  }
  if (file.size === 0) {
    return { valid: false, error: "File kosong atau rusak." }
  }
  return { valid: true }
}
