const STORAGE_KEY = 'file-press-access-token'

export function configuredAccessPin(): string | null {
  const raw = import.meta.env.VITE_ACCESS_PIN?.trim() ?? ''
  if (!raw) return null
  if (!/^\d{4,6}$/.test(raw)) {
    if (import.meta.env.DEV) {
      console.warn(
        '[File Editor] VITE_ACCESS_PIN must be 4–6 digits. Access lock disabled.',
      )
    }
    return null
  }
  return raw
}

export function isAccessLockEnabled(): boolean {
  return configuredAccessPin() !== null
}

async function tokenForPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`file-press:v1:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function isAccessGranted(): Promise<boolean> {
  const pin = configuredAccessPin()
  if (!pin) return true
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return false
    const expected = await tokenForPin(pin)
    return stored === expected
  } catch {
    return false
  }
}

export async function verifyAndStoreAccess(pin: string): Promise<boolean> {
  const configured = configuredAccessPin()
  if (!configured) return true
  if (pin !== configured) return false
  const token = await tokenForPin(pin)
  localStorage.setItem(STORAGE_KEY, token)
  return true
}

export function clearStoredAccess(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}