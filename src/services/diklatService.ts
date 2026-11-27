import type { Kewenangan } from "@/constants/kewenangan"
import { getLemdikById } from "@/services/lemdikService"
import { pruneOrphanedFiles } from "@/storage/fileGarbageCollector"
import { readStorage, STORAGE_KEYS, writeStorage } from "@/storage/localStore"
import type {
  AuthUser,
  DiklatClass,
  DiklatParticipant,
  ExamReport,
  SuratPemberitahuan,
  VerificationDecision,
} from "@/types/domain"
import { generateId } from "@/utils/format"
import { isValidDateRange, isValidNik } from "@/utils/validation"

export interface SaveDiklatInput {
  namaAngkatan: string
  programDiklat: Kewenangan
  alamatPenyelenggaraan: string
  jumlahPesertaRencana: number
  tanggalMulai: string
  tanggalBerakhir: string
  suratPemberitahuan: SuratPemberitahuan
  peserta: DiklatParticipant[]
}

export function listDiklatAll(): DiklatClass[] {
  const list = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

export function listDiklatByLemdik(lemdikId: string): DiklatClass[] {
  return listDiklatAll().filter((item) => item.lemdikId === lemdikId)
}

export function getDiklatById(id: string, scopedLemdikId?: string): DiklatClass | undefined {
  const found = listDiklatAll().find((item) => item.id === id)
  if (!found) return undefined
  if (scopedLemdikId && found.lemdikId !== scopedLemdikId) return undefined
  return found
}

function validateDiklatInput(lemdikId: string, input: SaveDiklatInput): void {
  const lemdik = getLemdikById(lemdikId)
  if (!lemdik) {
    throw new Error("Data Lembaga Diklat tidak ditemukan.")
  }
  if (!lemdik.kewenangan.includes(input.programDiklat)) {
    throw new Error(
      `Program "${input.programDiklat}" tidak termasuk dalam kewenangan resmi ${lemdik.nama}.`,
    )
  }
  if (!input.namaAngkatan.trim()) {
    throw new Error("Nama Angkatan / Batch wajib diisi.")
  }
  if (!isValidDateRange(input.tanggalMulai, input.tanggalBerakhir)) {
    throw new Error("Tanggal berakhir harus sama dengan atau setelah tanggal mulai.")
  }
  if (input.peserta.length === 0) {
    throw new Error("Minimal harus ada 1 peserta dalam kelas diklat.")
  }

  const seenNik = new Set<string>()
  for (const p of input.peserta) {
    if (!isValidNik(p.nik)) {
      throw new Error(`NIK peserta "${p.namaLengkap}" harus terdiri dari 16 digit numerik.`)
    }
    if (seenNik.has(p.nik)) {
      throw new Error(`Terdapat duplikasi NIK (${p.nik}) di dalam kelas yang sama.`)
    }
    seenNik.add(p.nik)
  }
}

export function createDiklat(user: AuthUser, input: SaveDiklatInput): DiklatClass {
  if (user.role !== "lemdik" || !user.lemdikId) {
    throw new Error("Akses ditolak: hanya Admin Lembaga Diklat yang dapat mengajukan kelas.")
  }
  validateDiklatInput(user.lemdikId, input)
  const lemdik = getLemdikById(user.lemdikId)!
  const now = new Date().toISOString()

  const record: DiklatClass = {
    id: generateId("diklat"),
    lemdikId: lemdik.id,
    lemdikName: lemdik.nama,
    namaAngkatan: input.namaAngkatan.trim(),
    programDiklat: input.programDiklat,
    alamatPenyelenggaraan: input.alamatPenyelenggaraan.trim(),
    jumlahPesertaRencana: Math.max(input.jumlahPesertaRencana, input.peserta.length),
    tanggalMulai: input.tanggalMulai,
    tanggalBerakhir: input.tanggalBerakhir,
    suratPemberitahuan: input.suratPemberitahuan,
    peserta: input.peserta,
    status: "menunggu_verifikasi",
    submittedByName: user.name,
    submittedAt: now,
    updatedAt: now,
  }

  const all = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  writeStorage(STORAGE_KEYS.DIKLAT_LIST, [record, ...all])
  return record
}

export function updateAndResubmitDiklat(
  user: AuthUser,
  diklatId: string,
  input: SaveDiklatInput,
): DiklatClass {
  if (user.role !== "lemdik" || !user.lemdikId) {
    throw new Error("Akses ditolak.")
  }
  const all = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  const idx = all.findIndex((d) => d.id === diklatId)
  if (idx === -1) {
    throw new Error("Data penyelenggaraan diklat tidak ditemukan.")
  }
  const existing = all[idx]
  if (existing.lemdikId !== user.lemdikId) {
    throw new Error("Akses ditolak: Anda hanya dapat mengubah data milik lembaga Anda.")
  }
  if (existing.status !== "dikembalikan" && existing.status !== "menunggu_verifikasi") {
    throw new Error("Pengajuan yang sudah terverifikasi tidak dapat diubah.")
  }

  validateDiklatInput(user.lemdikId, input)
  const now = new Date().toISOString()

  const updated: DiklatClass = {
    ...existing,
    namaAngkatan: input.namaAngkatan.trim(),
    programDiklat: input.programDiklat,
    alamatPenyelenggaraan: input.alamatPenyelenggaraan.trim(),
    jumlahPesertaRencana: Math.max(input.jumlahPesertaRencana, input.peserta.length),
    tanggalMulai: input.tanggalMulai,
    tanggalBerakhir: input.tanggalBerakhir,
    suratPemberitahuan: input.suratPemberitahuan,
    peserta: input.peserta,
    status: "menunggu_verifikasi",
    submittedByName: user.name,
    submittedAt: now,
    updatedAt: now,
  }

  const next = [...all]
  next[idx] = updated
  writeStorage(STORAGE_KEYS.DIKLAT_LIST, next)
  void pruneOrphanedFiles()
  return updated
}

export function deleteDiklat(user: AuthUser, diklatId: string): void {
  if (user.role !== "lemdik" || !user.lemdikId) {
    throw new Error("Akses ditolak.")
  }
  const all = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  const target = all.find((d) => d.id === diklatId)
  if (!target || target.lemdikId !== user.lemdikId) {
    throw new Error("Data diklat tidak ditemukan.")
  }
  if (target.status === "terverifikasi" || target.status === "selesai") {
    throw new Error("Kelas yang telah terverifikasi tidak dapat dihapus.")
  }
  writeStorage(
    STORAGE_KEYS.DIKLAT_LIST,
    all.filter((d) => d.id !== diklatId),
  )
  void pruneOrphanedFiles()
}

export function verifyDiklatClass(
  inspector: AuthUser,
  diklatId: string,
  decision: VerificationDecision,
  catatan: string,
): DiklatClass {
  if (inspector.role !== "direktorat") {
    throw new Error("Akses ditolak: hanya Inspektor Direktorat yang dapat memverifikasi.")
  }
  const trimmedNote = catatan.trim()
  if (decision === "dikembalikan" && !trimmedNote) {
    throw new Error("Catatan Verifikasi wajib diisi apabila memilih status Dikembalikan.")
  }

  const all = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  const idx = all.findIndex((d) => d.id === diklatId)
  if (idx === -1) {
    throw new Error("Data pengajuan diklat tidak ditemukan.")
  }

  const existing = all[idx]
  if (existing.status === "terverifikasi" || existing.status === "selesai") {
    throw new Error(
      "Keputusan verifikasi penyelenggaraan diklat yang sudah disetujui bersifat final dan tidak dapat diubah kembali.",
    )
  }

  const examReports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  if (examReports.some((r) => r.diklatId === diklatId)) {
    throw new Error(
      "Status penyelenggaraan diklat tidak dapat diubah karena laporan ujian komprehensif sudah dibuat untuk kelas ini.",
    )
  }

  const now = new Date().toISOString()
  const updated: DiklatClass = {
    ...existing,
    status: decision,
    updatedAt: now,
    verifikasi: {
      verifikatorName: inspector.name,
      verifiedAt: now,
      decision,
      catatan: trimmedNote,
    },
  }

  const next = [...all]
  next[idx] = updated
  writeStorage(STORAGE_KEYS.DIKLAT_LIST, next)
  return updated
}
