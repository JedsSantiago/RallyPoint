export type KV = Pick<Storage, 'getItem' | 'setItem'>

/** JSON from storage; anything missing, corrupt or of the wrong shape counts as the fallback, so it can't break the page. */
export function read<T extends object>(store: KV, key: string, fallback: T): T {
  try {
    const v = JSON.parse(store.getItem(key) ?? 'null')
    return v && typeof v === 'object' && Array.isArray(v) === Array.isArray(fallback) ? v : fallback
  } catch {
    return fallback
  }
}

/** Other tabs hear about every write from the browser; `notify` also refreshes the page that made it. */
export function write(store: KV, key: string, value: unknown, notify: boolean) {
  store.setItem(key, JSON.stringify(value))
  if (notify && typeof window !== 'undefined') window.dispatchEvent(new Event('storage'))
}
