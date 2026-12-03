import { deleteFile, listStoredFileIds } from "@/storage/fileStore"
import { readStorage, STORAGE_KEYS } from "@/storage/localStore"
import type {
  DiklatClass,
  ExamReport,
  Lemdik,
  LemdikRegistration,
  StoredFileMeta,
  VerifiedCertificateRecord,
} from "@/types/domain"

function addFileMetaId(set: Set<string>, meta?: StoredFileMeta): void {
  if (meta?.id) {
    set.add(meta.id)
  }
}

function collectActiveFileIds(): Set<string> {
  const active = new Set<string>()

  const lemdikList = readStorage<Lemdik[]>(STORAGE_KEYS.LEMDIK_LIST, [])
  for (const l of lemdikList) {
    addFileMetaId(active, l.sertifikatFile)
  }

  const registrations = readStorage<LemdikRegistration[]>(
    STORAGE_KEYS.LEMDIK_REGISTRATIONS,
    [],
  )
  for (const reg of registrations) {
    addFileMetaId(active, reg.sertifikatLemdikFile)
    addFileMetaId(active, reg.suratPermohonanFile)
    addFileMetaId(active, reg.paktaIntegritasFile)
  }

  const diklatList = readStorage<DiklatClass[]>(STORAGE_KEYS.DIKLAT_LIST, [])
  for (const cls of diklatList) {
    addFileMetaId(active, cls.suratPemberitahuan?.file)
    for (const p of cls.peserta ?? []) {
      for (const doc of Object.values(p.berkas ?? {})) {
        addFileMetaId(active, doc)
      }
    }
  }

  const examReports = readStorage<ExamReport[]>(STORAGE_KEYS.EXAM_REPORTS, [])
  for (const rep of examReports) {
    for (const photo of rep.fotoDokumentasi ?? []) {
      addFileMetaId(active, photo)
    }
    for (const hasil of rep.hasilPeserta ?? []) {
      addFileMetaId(active, hasil.evidenFile)
      addFileMetaId(active, hasil.videoPraktikFile)
      addFileMetaId(active, hasil.sertifikatFile)
    }
  }

  const verifiedCerts = readStorage<VerifiedCertificateRecord[]>(
    STORAGE_KEYS.VERIFIED_CERTIFICATES,
    [],
  )
  for (const cert of verifiedCerts) {
    addFileMetaId(active, cert.evidenFile)
    addFileMetaId(active, cert.videoPraktikFile)
    addFileMetaId(active, cert.sertifikatFile)
    for (const doc of Object.values(cert.berkas ?? {})) {
      addFileMetaId(active, doc)
    }
  }

  return active
}

/**
 * Menghapus file yatim (orphaned files) di IndexedDB yang tidak lagi direferensikan
 * pada koleksi localStorage mana pun, tanpa menyentuh file bawaan seed (`seed-*`).
 */
export async function pruneOrphanedFiles(): Promise<void> {
  try {
    const activeIds = collectActiveFileIds()
    const storedIds = await listStoredFileIds()
    for (const id of storedIds) {
      if (id.startsWith("seed-")) continue
      if (!activeIds.has(id)) {
        await deleteFile(id)
      }
    }
  } catch {
    // Abaikan kegagalan GC agar tidak mengganggu alur utama pengguna
  }
}
