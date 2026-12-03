import { calculateAverageScore, KRITERIA_PENILAIAN } from "@/constants/penilaian"
import { pruneOrphanedFiles } from "@/storage/fileGarbageCollector"
import { readStorage, STORAGE_KEYS, writeStorage } from "@/storage/localStore"
import type {
  AuthUser,
  DiklatClass,
  ExamReport,
  InstrukturItem,
  ParticipantExamResult,
  StoredFileMeta,
  VerificationDecision,
  VerifiedCertificateRecord,
} from "@/types/domain"
import {
  addYearsToIsoDate,
  CERTIFICATE_VALIDITY_YEARS,
  generateId,
  generateUuidV4,
  toLocalIsoDate,
} from "@/utils/format"
import { isValidScore } from "@/utils/validation"

export interface SaveExamReportInput {
  instruktur: InstrukturItem[]
  fotoDokumentasi: StoredFileMeta[]
  hasilPeserta: ParticipantExamResult[]
}

export function listExamReportsAll(): ExamReport[] {
  const list = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

export function listExamReportsByLemdik(lemdikId: string): ExamReport[] {
  return listExamReportsAll().filter((r) => r.lemdikId === lemdikId)
}

export function getExamReportByDiklatId(diklatId: string): ExamReport | undefined {
  return listExamReportsAll().find((r) => r.diklatId === diklatId)
}

export function getExamReportById(id: string): ExamReport | undefined {
  return listExamReportsAll().find((r) => r.id === id)
}

function normalizeResults(results: ParticipantExamResult[]): ParticipantExamResult[] {
  return results.map((item) => ({
    ...item,
    nilaiAkhir: calculateAverageScore(item.scores),
    nomorSertifikat: item.nomorSertifikat?.trim() || undefined,
  }))
}

function collectUsedCertificateNumbers(excludeDiklatId: string): Set<string> {
  const used = new Set<string>()

  const verifiedCerts = readStorage<VerifiedCertificateRecord[]>(
    STORAGE_KEYS.VERIFIED_CERTIFICATES,
    [],
  )
  for (const cert of verifiedCerts) {
    if (cert.diklatId !== excludeDiklatId && cert.nomorSertifikat?.trim()) {
      used.add(cert.nomorSertifikat.trim().toUpperCase())
    }
  }

  const reports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  for (const report of reports) {
    if (report.diklatId === excludeDiklatId) continue
    for (const p of report.hasilPeserta) {
      if (p.statusKelulusan === "lulus" && p.nomorSertifikat?.trim()) {
        used.add(p.nomorSertifikat.trim().toUpperCase())
      }
    }
  }

  return used
}

function validateBeforeSubmit(input: SaveExamReportInput, diklatId: string): void {
  const validInstruktur = input.instruktur.filter((i) => i.nama.trim().length > 0)
  if (validInstruktur.length === 0) {
    throw new Error("Minimal 1 nama instruktur wajib diisi sebelum mengirim pelaporan.")
  }
  if (input.fotoDokumentasi.length === 0) {
    throw new Error("Minimal 1 foto dokumentasi pelaksanaan diklat wajib diunggah.")
  }
  if (input.hasilPeserta.length === 0) {
    throw new Error("Data hasil peserta tidak boleh kosong.")
  }

  const usedInClass = new Set<string>()
  const usedElsewhere = collectUsedCertificateNumbers(diklatId)

  for (const p of input.hasilPeserta) {
    for (const criterion of KRITERIA_PENILAIAN) {
      const score = Number(p.scores[criterion.id])
      if (!isValidScore(score)) {
        throw new Error(
          `Nilai kriteria "${criterion.shortLabel}" untuk ${p.namaLengkap} harus antara 0 hingga 100.`,
        )
      }
    }
    if (!p.evidenFile) {
      throw new Error(
        `File Eviden Ujian Tulis (PDF) untuk peserta ${p.namaLengkap} wajib diunggah.`,
      )
    }
    if (!p.videoPraktikFile) {
      throw new Error(
        `File Video Ujian Praktik untuk peserta ${p.namaLengkap} wajib diunggah.`,
      )
    }
    if (p.statusKelulusan === "lulus") {
      if (!p.nomorSertifikat?.trim()) {
        throw new Error(
          `Nomor Sertifikat Kompetensi wajib diisi untuk peserta lulus: ${p.namaLengkap}.`,
        )
      }
      if (!p.sertifikatFile) {
        throw new Error(
          `File Sertifikat Kompetensi (PDF) wajib diunggah untuk peserta lulus: ${p.namaLengkap}.`,
        )
      }
      const normCert = p.nomorSertifikat.trim().toUpperCase()
      if (usedInClass.has(normCert)) {
        throw new Error(`Nomor sertifikat ${normCert} duplikat pada kelas ini.`)
      }
      if (usedElsewhere.has(normCert)) {
        throw new Error(
          `Nomor sertifikat ${normCert} sudah terdaftar pada kelas diklat lain.`,
        )
      }
      usedInClass.add(normCert)
    }
  }
}

export function saveExamReport(
  user: AuthUser,
  diklatId: string,
  input: SaveExamReportInput,
  submitToDirektorat: boolean,
): ExamReport {
  if (user.role !== "lemdik" || !user.lemdikId) {
    throw new Error("Akses ditolak.")
  }

  const allDiklat = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  const diklat = allDiklat.find((d) => d.id === diklatId)
  if (!diklat || diklat.lemdikId !== user.lemdikId) {
    throw new Error("Data kelas diklat tidak ditemukan.")
  }
  if (diklat.status !== "terverifikasi" && diklat.status !== "selesai") {
    throw new Error(
      "Hanya kelas yang sudah Terverifikasi oleh Inspektor yang dapat dilaporkan ujian komprehensifnya.",
    )
  }

  const normalizedResults = normalizeResults(input.hasilPeserta)
  const cleanedInstruktur = input.instruktur
    .map((item) => ({
      ...item,
      nama: item.nama.trim(),
      bidang: item.bidang.trim(),
    }))
    .filter((item) => item.nama.length > 0)

  const sanitizedInput: SaveExamReportInput = {
    instruktur: cleanedInstruktur,
    fotoDokumentasi: input.fotoDokumentasi,
    hasilPeserta: normalizedResults,
  }

  if (submitToDirektorat) {
    validateBeforeSubmit(sanitizedInput, diklatId)
  }

  const allReports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  const existingIdx = allReports.findIndex((r) => r.diklatId === diklatId)
  if (existingIdx !== -1 && allReports[existingIdx].status === "terverifikasi") {
    throw new Error("Pelaporan ujian yang telah terverifikasi tidak dapat diubah.")
  }

  const now = new Date().toISOString()
  const existing = existingIdx !== -1 ? allReports[existingIdx] : undefined

  const record: ExamReport = {
    id: existing?.id ?? generateId("exam"),
    diklatId: diklat.id,
    lemdikId: diklat.lemdikId,
    lemdikName: diklat.lemdikName,
    instruktur: sanitizedInput.instruktur,
    fotoDokumentasi: sanitizedInput.fotoDokumentasi,
    hasilPeserta: sanitizedInput.hasilPeserta,
    status: submitToDirektorat ? "menunggu_verifikasi" : "draft",
    submittedByName: user.name,
    submittedAt: submitToDirektorat ? now : existing?.submittedAt,
    updatedAt: now,
    verifikasi: existing?.verifikasi,
  }

  const nextReports = [...allReports]
  if (existingIdx !== -1) {
    nextReports[existingIdx] = record
  } else {
    nextReports.unshift(record)
  }
  writeStorage(STORAGE_KEYS.EXAM_REPORTS, nextReports)
  void pruneOrphanedFiles()
  return record
}

export function verifyExamReport(
  inspector: AuthUser,
  examReportId: string,
  decision: VerificationDecision,
  catatan: string,
): ExamReport {
  if (inspector.role !== "direktorat") {
    throw new Error("Akses ditolak: hanya Inspektor Direktorat yang dapat memverifikasi.")
  }
  const trimmedNote = catatan.trim()
  if (decision === "dikembalikan" && !trimmedNote) {
    throw new Error("Catatan Verifikasi wajib diisi apabila memilih status Dikembalikan.")
  }

  const allReports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  const idx = allReports.findIndex((r) => r.id === examReportId)
  if (idx === -1) {
    throw new Error("Data pelaporan ujian komprehensif tidak ditemukan.")
  }

  const existingReport = allReports[idx]
  if (existingReport.status === "terverifikasi") {
    throw new Error(
      "Pelaporan ujian komprehensif yang telah terverifikasi bersifat final dan tidak dapat diubah kembali.",
    )
  }
  if (existingReport.status === "draft") {
    throw new Error(
      "Laporan ujian yang masih berstatus Draft belum dapat diverifikasi oleh Inspektor.",
    )
  }

  // Defense in depth: validasi keunikan nomor sertifikat sebelum menerbitkan ke Daftar Personil
  if (decision === "terverifikasi") {
    const usedElsewhere = collectUsedCertificateNumbers(existingReport.diklatId)
    const seenInReport = new Set<string>()
    for (const hasil of existingReport.hasilPeserta) {
      if (hasil.statusKelulusan !== "lulus" || !hasil.nomorSertifikat?.trim()) continue
      const normCert = hasil.nomorSertifikat.trim().toUpperCase()
      if (seenInReport.has(normCert)) {
        throw new Error(
          `Verifikasi dibatalkan: nomor sertifikat ${normCert} duplikat di dalam laporan ini.`,
        )
      }
      if (usedElsewhere.has(normCert)) {
        throw new Error(
          `Verifikasi dibatalkan: nomor sertifikat ${normCert} sudah terdaftar pada kelas diklat lain.`,
        )
      }
      seenInReport.add(normCert)
    }
  }

  const now = new Date().toISOString()
  const updatedReport: ExamReport = {
    ...existingReport,
    status: decision,
    updatedAt: now,
    verifikasi: {
      verifikatorName: inspector.name,
      verifiedAt: now,
      decision,
      catatan: trimmedNote,
    },
  }

  const nextReports = [...allReports]
  nextReports[idx] = updatedReport
  writeStorage(STORAGE_KEYS.EXAM_REPORTS, nextReports)

  // Sinkronisasi ke Daftar Personil & status kelas diklat saat Terverifikasi
  if (decision === "terverifikasi") {
    const allDiklat = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
    const diklatIdx = allDiklat.findIndex((d) => d.id === updatedReport.diklatId)
    const diklat = diklatIdx !== -1 ? allDiklat[diklatIdx] : undefined

    if (diklat) {
      const nextDiklat = [...allDiklat]
      nextDiklat[diklatIdx] = { ...diklat, status: "selesai", updatedAt: now }
      writeStorage(STORAGE_KEYS.DIKLAT_LIST, nextDiklat)

      const existingCerts = readStorage<VerifiedCertificateRecord[]>(
        STORAGE_KEYS.VERIFIED_CERTIFICATES,
        [],
      )
      // Hapus record lama dari examReport yang sama agar idempotent
      const filteredCerts = existingCerts.filter((c) => c.examReportId !== updatedReport.id)
      const newCerts: VerifiedCertificateRecord[] = []

      for (const hasil of updatedReport.hasilPeserta) {
        if (hasil.statusKelulusan !== "lulus" || !hasil.nomorSertifikat?.trim()) continue
        const participant = diklat.peserta.find(
          (p) => p.id === hasil.participantId || p.nik === hasil.nik,
        )
        if (!participant) continue

        const tanggalTerbit = toLocalIsoDate(now)
        const berlakuHingga = addYearsToIsoDate(now, CERTIFICATE_VALIDITY_YEARS)

        newCerts.push({
          id: generateId("vcert"),
          certificateUuid: generateUuidV4(),
          nomorSertifikat: hasil.nomorSertifikat.trim(),
          nik: participant.nik,
          namaLengkap: participant.namaLengkap,
          tempatLahir: participant.tempatLahir,
          tanggalLahir: participant.tanggalLahir,
          alamat: participant.alamat,
          noHp: participant.noHp,
          email: participant.email,
          pendidikanTerakhir: participant.pendidikanTerakhir,
          riwayatPendidikan: participant.riwayatPendidikan,
          riwayatKeluarga: participant.riwayatKeluarga,
          riwayatDiklat: participant.riwayatDiklat,
          riwayatPekerjaan: participant.riwayatPekerjaan ?? [],
          riwayatOrganisasi: participant.riwayatOrganisasi ?? [],
          berkas: participant.berkas,
          lemdikId: diklat.lemdikId,
          lemdikName: diklat.lemdikName,
          diklatId: diklat.id,
          examReportId: updatedReport.id,
          namaAngkatan: diklat.namaAngkatan,
          programDiklat: diklat.programDiklat,
          tanggalMulai: diklat.tanggalMulai,
          tanggalBerakhir: diklat.tanggalBerakhir,
          scores: hasil.scores,
          nilaiAkhir: hasil.nilaiAkhir,
          statusKelulusan: "lulus",
          evidenFile: hasil.evidenFile,
          videoPraktikFile: hasil.videoPraktikFile,
          sertifikatFile: hasil.sertifikatFile,
          tanggalTerbit,
          berlakuHingga,
          verifiedAt: now,
          verifiedBy: inspector.name,
        })
      }

      writeStorage(STORAGE_KEYS.VERIFIED_CERTIFICATES, [...newCerts, ...filteredCerts])
    }
  }

  return updatedReport
}
