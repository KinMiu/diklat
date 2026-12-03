import type { StoredFileMeta } from "@/types/domain"
import { generateId } from "@/utils/format"
import { generateDummyAssetBlob, type DummyAssetSpec } from "./dummyPdfGenerator"

const DB_NAME = "diklat_app_files_v1"
const STORE_NAME = "files"
const DB_VERSION = 1

interface StoredFileRecord {
  id: string
  blob: Blob
  name: string
  mimeType: string
  size: number
  uploadedAt: string
}

const memoryFallback = new Map<string, Blob>()
const seedSpecRegistry = new Map<string, { spec: DummyAssetSpec; name: string }>()

let dbPromise: Promise<IDBDatabase | null> | null = null

function openFileDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null)
  }
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })

  return dbPromise
}

export function registerSeedFileSpec(
  id: string,
  name: string,
  spec: DummyAssetSpec,
): void {
  seedSpecRegistry.set(id, { spec, name })
}

export async function saveBlob(
  id: string,
  blob: Blob,
  name: string,
  mimeType: string,
  uploadedAt = new Date().toISOString(),
): Promise<StoredFileMeta> {
  const meta: StoredFileMeta = {
    id,
    name,
    mimeType: mimeType || blob.type || "application/octet-stream",
    size: blob.size,
    uploadedAt,
  }

  memoryFallback.set(id, blob)

  const db = await openFileDb()
  if (!db) return meta

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const record: StoredFileRecord = { ...meta, blob }
      store.put(record)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    } catch {
      resolve()
    }
  })

  return meta
}

export async function saveFile(file: File, customId?: string): Promise<StoredFileMeta> {
  const id = customId ?? generateId("file")
  return saveBlob(id, file, file.name, file.type)
}

export async function getFileBlob(id: string): Promise<Blob | null> {
  if (!id) return null

  const db = await openFileDb()
  if (db) {
    const found = await new Promise<StoredFileRecord | undefined>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly")
        const store = tx.objectStore(STORE_NAME)
        const req = store.get(id)
        req.onsuccess = () => resolve(req.result as StoredFileRecord | undefined)
        req.onerror = () => resolve(undefined)
      } catch {
        resolve(undefined)
      }
    })
    if (found?.blob) {
      return found.blob
    }
  }

  const fromMem = memoryFallback.get(id)
  if (fromMem) return fromMem

  // Lazy-generate & cache jika ID merupakan file demo terdaftar
  const seedEntry = seedSpecRegistry.get(id)
  if (seedEntry) {
    const blob = await generateDummyAssetBlob(seedEntry.spec)
    const mimeType =
      seedEntry.spec.kind === "pdf"
        ? "application/pdf"
        : seedEntry.spec.kind === "video"
          ? blob.type || "video/webm"
          : "image/png"
    await saveBlob(id, blob, seedEntry.name, mimeType)
    return blob
  }

  return null
}

export async function deleteFile(id: string): Promise<void> {
  memoryFallback.delete(id)
  const db = await openFileDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite")
      tx.objectStore(STORE_NAME).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

export async function listStoredFileIds(): Promise<string[]> {
  const ids = new Set<string>(memoryFallback.keys())
  const db = await openFileDb()
  if (!db) return Array.from(ids)

  const dbKeys = await new Promise<string[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly")
      const req = tx.objectStore(STORE_NAME).getAllKeys()
      req.onsuccess = () => {
        const result = Array.isArray(req.result)
          ? req.result.map((k) => String(k))
          : []
        resolve(result)
      }
      req.onerror = () => resolve([])
    } catch {
      resolve([])
    }
  })

  for (const key of dbKeys) {
    ids.add(key)
  }
  return Array.from(ids)
}

export async function clearAllFiles(): Promise<void> {
  memoryFallback.clear()
  const db = await openFileDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite")
      tx.objectStore(STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}
