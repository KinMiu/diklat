import type { Kewenangan } from "@/constants/kewenangan"
import { createAccountForApprovedLemdik, listAccounts } from "@/services/authService"
import { readStorage, STORAGE_KEYS, writeStorage } from "@/storage/localStore"
import type {
  AuthUser,
  Lemdik,
  LemdikRegistration,
  LemdikRegistrationReview,
  StoredAccount,
  StoredFileMeta,
} from "@/types/domain"
import {
  addYearsToIsoDate,
  CERTIFICATE_VALIDITY_YEARS,
  formatYearNow,
  generateId,
} from "@/utils/format"

export function listLemdik(): Lemdik[] {
  return readStorage<Lemdik[]>(STORAGE_KEYS.LEMDIK_LIST, [])
}

export function getLemdikById(id: string): Lemdik | undefined {
  return listLemdik().find((item) => item.id === id)
}

export function listLemdikRegistrations(): LemdikRegistration[] {
  const list = readStorage<LemdikRegistration[]>(STORAGE_KEYS.LEMDIK_REGISTRATIONS, [])
  return [...list].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  )
}

export interface CreateLemdikRegistrationInput {
  namaLemdik: string
  alamat: string
  email: string
  noHp: string
  nib: string
  kewenangan: Kewenangan[]
  sertifikatLemdikFile: StoredFileMeta
  suratPermohonanFile: StoredFileMeta
  paktaIntegritasFile: StoredFileMeta
}

export function submitLemdikRegistration(
  input: CreateLemdikRegistrationInput,
): LemdikRegistration {
  const cleanNib = input.nib.trim()
  const cleanEmail = input.email.trim()
  const normalizedEmail = cleanEmail.toLowerCase()

  const activeLemdik = readStorage<Lemdik[]>(STORAGE_KEYS.LEMDIK_LIST, [])
  const existing = readStorage<LemdikRegistration[]>(
    STORAGE_KEYS.LEMDIK_REGISTRATIONS,
    [],
  )
  const existingAccounts = listAccounts()

  // NIB duplikat: lemdik aktif atau permohonan yang belum ditolak
  const duplicateNib =
    activeLemdik.some((l) => l.nib.trim() === cleanNib) ||
    existing.some((r) => r.status !== "ditolak" && r.nib.trim() === cleanNib)
  if (duplicateNib) {
    throw new Error(
      `NIB ${cleanNib} sudah terdaftar atau sedang dalam proses permohonan akun.`,
    )
  }

  // Email duplikat: lemdik aktif, akun tersimpan, atau permohonan yang belum ditolak
  const duplicateEmail =
    activeLemdik.some((l) => l.email.trim().toLowerCase() === normalizedEmail) ||
    existingAccounts.some((a) => a.email.trim().toLowerCase() === normalizedEmail) ||
    existing.some((r) => r.status !== "ditolak" && r.email.trim().toLowerCase() === normalizedEmail)
  if (duplicateEmail) {
    throw new Error(
      `Email ${cleanEmail} sudah terdaftar atau sedang dalam proses permohonan akun.`,
    )
  }

  const record: LemdikRegistration = {
    id: generateId("reg-lemdik"),
    namaLemdik: input.namaLemdik.trim(),
    alamat: input.alamat.trim(),
    email: cleanEmail,
    noHp: input.noHp.trim(),
    nib: cleanNib,
    kewenangan: [...input.kewenangan],
    sertifikatLemdikFile: input.sertifikatLemdikFile,
    suratPermohonanFile: input.suratPermohonanFile,
    paktaIntegritasFile: input.paktaIntegritasFile,
    status: "menunggu_verifikasi",
    submittedAt: new Date().toISOString(),
  }
  writeStorage(STORAGE_KEYS.LEMDIK_REGISTRATIONS, [record, ...existing])
  return record
}

export interface ReviewLemdikRegistrationInput {
  registrationId: string
  decision: "disetujui" | "ditolak"
  catatan: string
  nomorSertifikatLemdik?: string
  berlakuHingga?: string
}

export interface ReviewLemdikRegistrationResult {
  registration: LemdikRegistration
  issuedAccount?: StoredAccount
  createdLemdik?: Lemdik
}

export function reviewLemdikRegistration(
  inspector: AuthUser,
  input: ReviewLemdikRegistrationInput,
): ReviewLemdikRegistrationResult {
  const registrations = readStorage<LemdikRegistration[]>(
    STORAGE_KEYS.LEMDIK_REGISTRATIONS,
    [],
  )
  const regIdx = registrations.findIndex((r) => r.id === input.registrationId)
  if (regIdx < 0) {
    throw new Error("Data permohonan akun tidak ditemukan.")
  }

  const targetReg = registrations[regIdx]
  if (targetReg.status !== "menunggu_verifikasi") {
    throw new Error("Permohonan ini sudah pernah diproses sebelumnya.")
  }

  const review: LemdikRegistrationReview = {
    verifikatorName: inspector.name,
    reviewedAt: new Date().toISOString(),
    decision: input.decision,
    catatan: input.catatan.trim(),
  }

  if (input.decision === "ditolak") {
    if (!review.catatan) {
      throw new Error("Catatan penolakan wajib diisi.")
    }
    const updatedReg: LemdikRegistration = {
      ...targetReg,
      status: "ditolak",
      review,
    }
    registrations[regIdx] = updatedReg
    writeStorage(STORAGE_KEYS.LEMDIK_REGISTRATIONS, registrations)
    return { registration: updatedReg }
  }

  // Decision === "disetujui"
  const lemdikList = readStorage<Lemdik[]>(STORAGE_KEYS.LEMDIK_LIST, [])
  const newLemdikId = generateId("lemdik")
  const currentYear = formatYearNow()
  const defaultNoCert = `SK-LEMDIK/DKP/${String(lemdikList.length + 1).padStart(3, "0")}/${currentYear}`
  const defaultBerlaku = addYearsToIsoDate(new Date().toISOString(), CERTIFICATE_VALIDITY_YEARS)

  const newLemdik: Lemdik = {
    id: newLemdikId,
    nama: targetReg.namaLemdik,
    nib: targetReg.nib,
    alamat: targetReg.alamat,
    email: targetReg.email,
    noHp: targetReg.noHp,
    kewenangan: [...targetReg.kewenangan],
    status: "aktif",
    sertifikatFile: targetReg.sertifikatLemdikFile,
    nomorSertifikatLemdik: input.nomorSertifikatLemdik?.trim() || defaultNoCert,
    berlakuHingga: input.berlakuHingga?.trim() || defaultBerlaku,
    tanggalTerdaftar: new Date().toISOString().split("T")[0],
  }

  // Tambahkan ke Lemdik List
  writeStorage(STORAGE_KEYS.LEMDIK_LIST, [...lemdikList, newLemdik])

  // Terbitkan akun login otomatis
  const issuedAccount = createAccountForApprovedLemdik(newLemdik)

  const updatedReg: LemdikRegistration = {
    ...targetReg,
    status: "disetujui",
    review,
    approvedLemdikId: newLemdikId,
    issuedAccountEmail: issuedAccount.email,
  }

  registrations[regIdx] = updatedReg
  writeStorage(STORAGE_KEYS.LEMDIK_REGISTRATIONS, registrations)

  return {
    registration: updatedReg,
    issuedAccount,
    createdLemdik: newLemdik,
  }
}
