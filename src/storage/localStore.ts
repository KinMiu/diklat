export const STORAGE_PREFIX = "diklat_app_v1_"

export const STORAGE_KEYS = {
  SEEDED: `${STORAGE_PREFIX}seeded`,
  SESSION: `${STORAGE_PREFIX}session`,
  ACCOUNTS: `${STORAGE_PREFIX}accounts`,
  LEMDIK_LIST: `${STORAGE_PREFIX}lemdik_list`,
  LEMDIK_REGISTRATIONS: `${STORAGE_PREFIX}lemdik_registrations`,
  DIKLAT_LIST: `${STORAGE_PREFIX}diklat_list`,
  EXAM_REPORTS: `${STORAGE_PREFIX}exam_reports`,
  VERIFIED_CERTIFICATES: `${STORAGE_PREFIX}verified_certificates`,
} as const

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Abaikan jika storage tidak dapat diakses
  }
}

export function clearAllAppStorage(): void {
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(k)
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k)
    }
  } catch {
    // Abaikan jika storage tidak dapat diakses
  }
}
