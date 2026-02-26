/**
 * AES-256-GCM Encryption / Decryption Utility
 * Uses Node.js built-in 'crypto' module — no external dependency
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12  // 96-bit IV recommended for GCM
const TAG_LENGTH = 16 // 128-bit auth tag

/**
 * Derives a 32-byte key from the ENCRYPTION_KEY env variable
 * Uses scrypt KDF with a fixed salt (consistent derivation)
 */
function getDerivedKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY
  if (!secret) throw new Error('ENCRYPTION_KEY environment variable is not set')
  // Fixed salt — key derivation is deterministic for a given secret
  const salt = Buffer.from('task-mgmt-salt-v1')
  return scryptSync(secret, salt, 32)
}

/**
 * Encrypts a plaintext string using AES-256-GCM
 * @returns base64-encoded string: iv:authTag:ciphertext
 */
export function encrypt(plaintext: string): string {
  const key = getDerivedKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv)

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])
  const authTag = cipher.getAuthTag()

  // Combine iv + authTag + ciphertext and base64-encode
  const combined = Buffer.concat([iv, authTag, encrypted])
  return combined.toString('base64')
}

/**
 * Decrypts an AES-256-GCM encrypted string
 * @param ciphertext base64-encoded string from encrypt()
 */
export function decrypt(ciphertext: string): string {
  const key = getDerivedKey()
  const combined = Buffer.from(ciphertext, 'base64')

  const iv = combined.subarray(0, IV_LENGTH)
  const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH)
  const encrypted = combined.subarray(IV_LENGTH + TAG_LENGTH)

  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])
  return decrypted.toString('utf8')
}
