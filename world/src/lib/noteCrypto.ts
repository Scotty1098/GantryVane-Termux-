const encoder = new TextEncoder()
const decoder = new TextDecoder()
const ITERATIONS = 210_000

export type EncryptedNote = {
  id: string
  title: string
  salt: string
  iv: string
  ciphertext: string
  createdAt: number
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptNote(title: string, plaintext: string, passphrase: string): Promise<EncryptedNote> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(plaintext))
  return {
    id: `enc-${Date.now().toString(36)}`,
    title,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(cipher)),
    createdAt: Date.now(),
  }
}

export async function decryptNote(note: EncryptedNote, passphrase: string): Promise<string> {
  const key = await deriveKey(passphrase, fromBase64(note.salt))
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(note.iv) },
    key,
    fromBase64(note.ciphertext),
  )
  return decoder.decode(plain)
}
