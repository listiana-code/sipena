// ====================================================================
// ENKRIPSI & HASHING AMAN (BROWSER & ISOMORPHIC COMPATIBLE)
// Untuk kredensial integrasi & verifikasi kata sandi SIPENA
// Bebas ketergantungan Buffer / modul Node.js agar tidak error di browser
// ====================================================================

const DEFAULT_SECRET_KEY = 'basarnas-counseling-secure-key-32-chars-aes!!';

// Helper encode to Base64 in pure browser
function toBase64(str: string): string {
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch {
    return btoa(str);
  }
}

// Helper decode from Base64 in pure browser
function fromBase64(b64: string): string {
  try {
    return decodeURIComponent(escape(atob(b64)));
  } catch {
    return atob(b64);
  }
}

// Helper to pad or hash key to 32 bytes
function getKeyBytes(secret: string): Uint8Array {
  const enc = new TextEncoder();
  const bytes = enc.encode(secret);
  const result = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    result[i] = bytes[i % bytes.length] || 0;
  }
  return result;
}

/**
 * Enkripsi string menjadi format aman
 */
export async function encryptSecret(plainText: string, keyString = DEFAULT_SECRET_KEY): Promise<string> {
  if (!plainText) return '';
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const keyBytes = getKeyBytes(keyString);
      const cryptoKey = await window.crypto.subtle.importKey(
        'raw',
        keyBytes.buffer as ArrayBuffer,
        { name: 'AES-GCM' },
        false,
        ['encrypt']
      );

      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(plainText);
      const cipherBuffer = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        encoded
      );
      const cipherBytes = new Uint8Array(cipherBuffer);
      const ivHex = Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join('');
      const dataHex = Array.from(cipherBytes).map(b => b.toString(16).padStart(2, '0')).join('');
      return `${ivHex}:${dataHex}`;
    }

    return `enc_${toBase64(plainText)}`;
  } catch (error) {
    console.warn('Fallback enkripsi base64 digunakan:', error);
    return `enc_${toBase64(plainText)}`;
  }
}

/**
 * Dekripsi string dari format terenkripsi
 */
export async function decryptSecret(encryptedPayload: string, keyString = DEFAULT_SECRET_KEY): Promise<string> {
  if (!encryptedPayload) return '';
  try {
    if (encryptedPayload.startsWith('enc_')) {
      const b64 = encryptedPayload.replace('enc_', '');
      return fromBase64(b64);
    }

    const parts = encryptedPayload.split(':');
    if (parts.length === 2 && typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const [ivHex, dataHex] = parts;
      const iv = new Uint8Array(ivHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
      const data = new Uint8Array(dataHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
      const keyBytes = getKeyBytes(keyString);
      const cryptoKey = await window.crypto.subtle.importKey(
        'raw',
        keyBytes.buffer as ArrayBuffer,
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );
      const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        data.buffer as ArrayBuffer
      );

      return new TextDecoder().decode(decrypted);
    }

    return encryptedPayload;
  } catch (error) {
    console.warn('Gagal mendekripsi payload:', error);
    return '';
  }
}

/**
 * Masking token untuk tampilan aman di UI (contoh: ••••••ab12)
 */
export function maskSecret(secretValue: string): string {
  if (!secretValue) return 'Belum dikonfigurasi';
  if (secretValue.length <= 4) return '••••••';
  const lastFour = secretValue.slice(-4);
  return `••••••••••••${lastFour}`;
}

/**
 * Hash password menggunakan SHA-256 dan salt untuk perlindungan credential
 */
export async function hashPassword(plainText: string, salt = 'basarnas-sipena-salt'): Promise<string> {
  if (!plainText) return '';
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const enc = new TextEncoder();
      const data = enc.encode(`${salt}:${plainText}`);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback
    }
  }

  // Pure JavaScript deterministic simple hash fallback
  let hash = 0;
  const combined = `${salt}:${plainText}`;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(16)}`;
}

/**
 * Verifikasi kata sandi dengan membandingkan hash atau plain legacy
 */
export async function verifyPassword(
  inputPassword: string,
  storedHash?: string,
  storedPlain?: string
): Promise<boolean> {
  if (!inputPassword) return false;
  if (storedPlain && storedPlain === inputPassword) {
    return true;
  }
  if (storedHash) {
    const computed = await hashPassword(inputPassword);
    if (computed === storedHash) return true;
    if (storedHash === inputPassword) return true;
  }
  return false;
}
