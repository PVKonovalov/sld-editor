/** A new identity: a lower-case UUID version 7 (a millisecond timestamp, then random bits), the format the backend
 * (slddoc NewMRID) and rdss-dms generate. now is the timestamp in milliseconds. */
export function newMrid(now: number = Date.now()): string {
  const r = crypto.getRandomValues(new Uint8Array(10))
  const hex = (bytes: ArrayLike<number>) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  const stamp = now.toString(16).padStart(12, '0')
  const versioned = `7${(((r[0] & 0x0f) << 8) | r[1]).toString(16).padStart(3, '0')}`
  const variant = hex([0x80 | (r[2] & 0x3f), r[3]])
  return `${stamp.slice(0, 8)}-${stamp.slice(8)}-${versioned}-${variant}-${hex(r.slice(4))}`
}

/** Whether text is a UUID of any version (8-4-4-4-12 hex digits), the only mRID format rdss-dms accepts. */
export function isUuid(text: string): boolean {
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(text)
}
