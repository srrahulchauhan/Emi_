const PBKDF2_ITERATIONS = 210_000
const encoder = new TextEncoder()

function toHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

function fromHex(value) {
  return Uint8Array.from(value.match(/.{2}/g), byte => parseInt(byte, 16))
}

function getCrypto() {
  if (!globalThis.crypto?.subtle) {
    throw new Error('App lock requires Web Crypto support in a secure context.')
  }
  return globalThis.crypto
}

async function derivePinHash(pin, salt, iterations) {
  const cryptoProvider = getCrypto()
  const key = await cryptoProvider.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const result = await cryptoProvider.subtle.deriveBits({
    name: 'PBKDF2',
    salt: fromHex(salt),
    iterations,
    hash: 'SHA-256'
  }, key, 256)
  return toHex(new Uint8Array(result))
}

export async function createAppPinRecord(pin) {
  if (!/^\d{4,6}$/.test(pin)) throw new Error('Choose a PIN with 4 to 6 digits.')
  const salt = toHex(getCrypto().getRandomValues(new Uint8Array(16)))
  return {
    version: 1,
    iterations: PBKDF2_ITERATIONS,
    salt,
    hash: await derivePinHash(pin, salt, PBKDF2_ITERATIONS)
  }
}

export async function verifyAppPin(pin, record) {
  if (!/^\d{4,6}$/.test(pin) || !record || !/^[a-f\d]{32}$/i.test(record.salt) ||
      !/^[a-f\d]{64}$/i.test(record.hash) || !Number.isInteger(record.iterations)) {
    return false
  }
  const actual = await derivePinHash(pin, record.salt, record.iterations)
  if (actual.length !== record.hash.length) return false
  let difference = 0
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual.charCodeAt(index) ^ record.hash.toLowerCase().charCodeAt(index)
  }
  return difference === 0
}
