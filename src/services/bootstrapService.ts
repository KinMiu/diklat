import { buildSeedDataset } from "@/data/seedData"
import { ensureCertificateUuids } from "@/services/personelService"
import { clearAllFiles } from "@/storage/fileStore"
import {
  clearAllAppStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from "@/storage/localStore"

const CURRENT_SEED_VERSION = "v4_demo_tulis_praktik"
let initializedInMemory = false

/**
 * Mendaftarkan generator file demo (lazy IndexedDB) setiap kali aplikasi boot,
 * dan otomatis mereset ke state bersih apabila versi seed berubah.
 */
export function ensureAppInitialized(): void {
  if (initializedInMemory) return
  initializedInMemory = true

  const seed = buildSeedDataset()
  const seededVersion = readStorage<string | boolean>(STORAGE_KEYS.SEEDED, "")

  if (seededVersion !== CURRENT_SEED_VERSION) {
    clearAllAppStorage()
    void clearAllFiles()
    writeStorage(STORAGE_KEYS.ACCOUNTS, [...seed.accounts])
    writeStorage(STORAGE_KEYS.LEMDIK_LIST, seed.lemdikList)
    writeStorage(STORAGE_KEYS.LEMDIK_REGISTRATIONS, seed.lemdikRegistrations)
    writeStorage(STORAGE_KEYS.DIKLAT_LIST, seed.diklatList)
    writeStorage(STORAGE_KEYS.EXAM_REPORTS, seed.examReports)
    writeStorage(STORAGE_KEYS.VERIFIED_CERTIFICATES, seed.verifiedCertificates)
    writeStorage(STORAGE_KEYS.SEEDED, CURRENT_SEED_VERSION)
  } else {
    // Kompatibilitas data lokal existing: pastikan ACCOUNTS terisi dari DEMO_ACCOUNTS
    const accounts = readStorage<unknown[]>(STORAGE_KEYS.ACCOUNTS, [])
    if (!Array.isArray(accounts) || accounts.length === 0) {
      writeStorage(STORAGE_KEYS.ACCOUNTS, [...seed.accounts])
    }
  }

  // Backfill certificateUuid pada record sertifikat lokal yang belum memiliki UUID
  ensureCertificateUuids()
}

/**
 * Mengembalikan seluruh data aplikasi ke kondisi awal yang bersih (localStorage + IndexedDB).
 */
export async function resetDemoData(): Promise<void> {
  clearAllAppStorage()
  await clearAllFiles()
  initializedInMemory = false
  ensureAppInitialized()
}
