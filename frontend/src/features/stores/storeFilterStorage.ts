const STORE_FILTER_STORAGE_KEY = 'inventory.selectedStoreId'

export function readPersistedStoreId(): number | undefined {
  try {
    const raw = window.localStorage.getItem(STORE_FILTER_STORAGE_KEY)
    if (!raw || !/^[1-9]\d*$/.test(raw)) {
      return undefined
    }
    const parsed = Number(raw)
    return Number.isSafeInteger(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}

export function writePersistedStoreId(storeId: number | undefined): void {
  try {
    if (storeId === undefined) {
      window.localStorage.removeItem(STORE_FILTER_STORAGE_KEY)
    } else {
      window.localStorage.setItem(STORE_FILTER_STORAGE_KEY, String(storeId))
    }
  } catch {
    // Ignore storage errors (e.g., private browsing or restricted environments).
  }
}
