import { DEMO_ACCOUNTS } from "@/data/seedData"
import {
  readStorage,
  removeStorage,
  STORAGE_KEYS,
  writeStorage,
} from "@/storage/localStore"
import type {
  AuthUser,
  DemoAccount,
  Lemdik,
  LemdikRegistration,
  StoredAccount,
} from "@/types/domain"

export const DEFAULT_LEMDIK_PASSWORD = "lemdik123"

export type LoginErrorCode =
  | "INVALID_CREDENTIALS"
  | "LEMDIK_INACTIVE"
  | "PENDING_APPROVAL"
  | "REJECTED"

export interface LoginResultSuccess {
  ok: true
  user: AuthUser
}

export interface LoginResultFailure {
  ok: false
  code: LoginErrorCode
  message: string
  note?: string
}

export type LoginResult = LoginResultSuccess | LoginResultFailure

export function listAccounts(): StoredAccount[] {
  const accounts = readStorage<StoredAccount[]>(STORAGE_KEYS.ACCOUNTS, [])
  if (!Array.isArray(accounts) || accounts.length === 0) {
    writeStorage(STORAGE_KEYS.ACCOUNTS, [...DEMO_ACCOUNTS])
    return [...DEMO_ACCOUNTS]
  }
  return accounts
}

export function saveAccounts(accounts: StoredAccount[]): void {
  writeStorage(STORAGE_KEYS.ACCOUNTS, accounts)
}

export function getDemoAccounts(): readonly DemoAccount[] {
  return DEMO_ACCOUNTS
}

export function getCurrentUser(): AuthUser | null {
  const user = readStorage<AuthUser | null>(STORAGE_KEYS.SESSION, null)
  if (!user || typeof user !== "object") return null
  if (!user.id || !user.email || (user.role !== "direktorat" && user.role !== "lemdik")) {
    return null
  }
  if (user.role === "lemdik" && !user.lemdikId) {
    return null
  }
  return user
}

export function loginWithCredentials(
  email: string,
  password: string,
): LoginResult {
  const normalizedEmail = email.trim().toLowerCase()
  const accounts = listAccounts()
  const matched = accounts.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === password,
  )

  if (!matched) {
    // Cek apakah email terdaftar di permohonan registrasi
    const registrations = readStorage<LemdikRegistration[]>(
      STORAGE_KEYS.LEMDIK_REGISTRATIONS,
      [],
    )
    const matchingReg = registrations.find(
      (r) => r.email.trim().toLowerCase() === normalizedEmail,
    )

    if (matchingReg) {
      if (matchingReg.status === "menunggu_verifikasi") {
        return {
          ok: false,
          code: "PENDING_APPROVAL",
          message:
            "Permohonan akun Lembaga Diklat Anda sedang dalam proses verifikasi oleh Inspektor Direktorat. Akun login belum aktif.",
        }
      }
      if (matchingReg.status === "ditolak") {
        return {
          ok: false,
          code: "REJECTED",
          message: "Permohonan akun Lembaga Diklat Anda ditolak oleh Inspektor Direktorat.",
          note: matchingReg.review?.catatan,
        }
      }
    }

    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: "Email atau password salah. Silakan periksa kembali data Anda.",
    }
  }

  // Jika role lemdik, pastikan status lemdik aktif
  if (matched.role === "lemdik") {
    const lemdikList = readStorage<Lemdik[]>(STORAGE_KEYS.LEMDIK_LIST, [])
    const lemdik = lemdikList.find((l) => l.id === matched.lemdikId)
    if (lemdik && lemdik.status === "nonaktif") {
      return {
        ok: false,
        code: "LEMDIK_INACTIVE",
        message: "Status Lembaga Diklat ini sedang nonaktif. Silakan hubungi Direktorat.",
      }
    }
  }

  const sessionUser: AuthUser = {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    role: matched.role,
    jabatan: matched.jabatan,
    lemdikId: matched.lemdikId,
    lemdikName: matched.lemdikName,
  }
  writeStorage(STORAGE_KEYS.SESSION, sessionUser)
  return { ok: true, user: sessionUser }
}

export function logoutSession(): void {
  removeStorage(STORAGE_KEYS.SESSION)
}

export function getDefaultRouteForRole(role: AuthUser["role"]): string {
  return role === "direktorat"
    ? "/direktorat/dashboard"
    : "/lemdik/dashboard"
}

export function createAccountForApprovedLemdik(lemdik: Lemdik): StoredAccount {
  const accounts = listAccounts()
  const existingIdx = accounts.findIndex(
    (a) => a.email.toLowerCase() === lemdik.email.toLowerCase(),
  )

  const newAccount: StoredAccount = {
    id: `usr-${lemdik.id}`,
    name: `Admin ${lemdik.nama}`,
    email: lemdik.email,
    password: DEFAULT_LEMDIK_PASSWORD,
    role: "lemdik",
    jabatan: "Admin Lembaga Diklat",
    lemdikId: lemdik.id,
    lemdikName: lemdik.nama,
    mustChangePassword: true,
    createdAt: new Date().toISOString(),
  }

  if (existingIdx >= 0) {
    accounts[existingIdx] = newAccount
  } else {
    accounts.push(newAccount)
  }

  saveAccounts(accounts)
  return newAccount
}

export function changeCurrentUserPassword(
  currentPass: string,
  newPass: string,
  confirmPass: string,
): { ok: boolean; message: string } {
  const currentUser = getCurrentUser()
  if (!currentUser) {
    return { ok: false, message: "Sesi tidak valid. Silakan login kembali." }
  }

  const cleanCurrent = currentPass.trim()
  const cleanNew = newPass.trim()
  const cleanConfirm = confirmPass.trim()

  if (!cleanCurrent || !cleanNew || !cleanConfirm) {
    return { ok: false, message: "Semua kolom password wajib diisi." }
  }

  if (cleanNew.length < 6) {
    return { ok: false, message: "Password baru minimal 6 karakter." }
  }

  if (cleanNew !== cleanConfirm) {
    return { ok: false, message: "Konfirmasi password baru tidak cocok." }
  }

  if (cleanNew === cleanCurrent) {
    return { ok: false, message: "Password baru tidak boleh sama dengan password saat ini." }
  }

  const accounts = listAccounts()
  const idx = accounts.findIndex((a) => a.id === currentUser.id)
  if (idx < 0) {
    return { ok: false, message: "Data akun tidak ditemukan." }
  }

  if (accounts[idx].password !== cleanCurrent) {
    return { ok: false, message: "Password saat ini salah." }
  }

  accounts[idx] = {
    ...accounts[idx],
    password: cleanNew,
    mustChangePassword: false,
    passwordUpdatedAt: new Date().toISOString(),
  }

  saveAccounts(accounts)
  return { ok: true, message: "Password berhasil diperbarui." }
}

export function isCurrentUserUsingDefaultPassword(): boolean {
  const currentUser = getCurrentUser()
  if (!currentUser) return false
  const accounts = listAccounts()
  const matched = accounts.find((a) => a.id === currentUser.id)
  if (!matched) return false
  if (matched.mustChangePassword) return true
  if (matched.role === "lemdik" && matched.password === DEFAULT_LEMDIK_PASSWORD) {
    return true
  }
  return false
}
