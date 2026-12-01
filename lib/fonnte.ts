// ====================================================================
// INTEGRASI RESMI WHATSAPP FONNTE (docs.fonnte.com)
// Hanya dijalankan dari server / backend untuk keamanan token
// ====================================================================

export interface FonnteConfig {
  token: string;
  baseUrl?: string;
  countryCode?: string;
  delay?: string; // misal '2' atau '5-10'
  typing?: boolean;
  sandboxMode?: boolean;
  sandboxPhone?: string;
  allowedHoursStart?: string; // misal '06:00'
  allowedHoursEnd?: string; // misal '21:00'
  retryMaxAttempts?: number;
  retryIntervalMs?: number;
}

export interface FonnteSendResponse {
  status: boolean;
  target?: string[];
  message?: string;
  process?: string;
  reason?: string;
  detail?: any;
}

export interface FonnteDeviceStatusResponse {
  status: boolean;
  device?: string;
  device_status?: 'connect' | 'disconnect' | string;
  package?: string;
  quota?: string | number;
  expired?: string;
  messages?: number;
}

/**
 * Normalisasi nomor WhatsApp Indonesia ke format internasional tanpa tanda plus (contoh: 6281234567890)
 */
export function normalizePhoneNumber(phone: string, defaultCountryCode = '62'): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = defaultCountryCode + cleaned.substring(1);
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  } else if (!cleaned.startsWith(defaultCountryCode) && cleaned.length >= 9) {
    cleaned = defaultCountryCode + cleaned;
  }
  return cleaned;
}

/**
 * Cek apakah jam saat ini berada dalam rentang jam kirim yang diizinkan (misal 06:00 - 21:00)
 */
export function isWithinAllowedHours(startHour = '06:00', endHour = '21:00'): boolean {
  try {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [sH, sM] = startHour.split(':').map(Number);
    const startMinutes = sH * 60 + (sM || 0);

    const [eH, eM] = endHour.split(':').map(Number);
    const endMinutes = eH * 60 + (eM || 0);

    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  } catch (e) {
    return true; // default izinkan jika gagal parsing
  }
}

/**
 * Validasi dan sanitasi URL endpoint Fonnte untuk mencegah SSRF dan kebocoran token otorisasi
 */
export function getSafeFonnteBaseUrl(rawUrl?: string): string {
  if (!rawUrl) return 'https://api.fonnte.com';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) {
    // Relative endpoint diizinkan untuk reverse proxy internal
    return trimmed.replace(/\/+$/, '');
  }
  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.toLowerCase();
    const ALLOWED_HOSTS = ['api.fonnte.com', 'fonnte.com', 'localhost', '127.0.0.1'];
    if (ALLOWED_HOSTS.includes(hostname)) {
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(/\/+$/, '');
    }
  } catch {}
  return 'https://api.fonnte.com';
}

/**
 * Kirim Pesan WhatsApp via Fonnte API
 */
export async function sendWhatsApp(
  targetPhone: string,
  message: string,
  config: FonnteConfig
): Promise<FonnteSendResponse> {
  const token = (config.token || (typeof process !== 'undefined' ? process.env?.FONNTE_TOKEN : '') || '').trim();
  if (!token) {
    return {
      status: false,
      reason: 'Token Fonnte belum dikonfigurasi. Silakan isi di Pengaturan > Integrasi.',
    };
  }

  // Cek mode uji / sandbox
  let finalTarget = normalizePhoneNumber(targetPhone, config.countryCode || '62');
  if (config.sandboxMode && config.sandboxPhone) {
    const sandboxNormalized = normalizePhoneNumber(config.sandboxPhone, config.countryCode || '62');
    message = `[MODE UJI SANDBOX - Tujuan Asli: ${finalTarget}]\n\n${message}`;
    finalTarget = sandboxNormalized;
  }

  const safeBase = getSafeFonnteBaseUrl(config.baseUrl).replace(/\/send\/?$/, '');
  const candidateUrls = [
    `${safeBase}/send`,
    '/api/fonnte/send',
  ];

  const payload: Record<string, any> = {
    target: finalTarget,
    message: message,
    countryCode: config.countryCode || '62',
  };

  if (config.delay) {
    payload.delay = config.delay;
  }
  if (config.typing !== undefined) {
    payload.typing = config.typing;
  }

  let lastErrorReason = '';

  for (const url of candidateUrls) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      // Fonnte mengembalikan { status: true, ... } jika sukses
      if (data.status) {
        return {
          status: true,
          target: [finalTarget],
          process: data.process || 'sent',
          message: data.message || 'Pesan berhasil dikirim',
          detail: data,
        };
      }

      // Jika Fonnte membalas dengan status false (misal device disconnect, invalid token)
      return {
        status: false,
        reason: data.reason || data.message || 'Fonnte menolak pengiriman pesan.',
        detail: data,
      };
    } catch (err: any) {
      lastErrorReason = err.message || 'Kesalahan jaringan saat menghubungi server Fonnte.';
      // Try next candidate URL (e.g. proxy)
      continue;
    }
  }

  return {
    status: false,
    reason: lastErrorReason || 'Gagal menghubungi server WhatsApp Fonnte.',
  };
}

/**
 * Cek status perangkat WhatsApp (terhubung / terputus / kuota)
 */
export async function checkDeviceStatus(token: string, baseUrl = 'https://api.fonnte.com'): Promise<FonnteDeviceStatusResponse> {
  const cleanToken = (token || '').trim();
  if (!cleanToken) {
    return { status: false, device_status: 'Belum dikonfigurasi' };
  }

  const safeBase = getSafeFonnteBaseUrl(baseUrl).replace(/\/send\/?$/, '').replace(/\/device\/?$/, '');
  const candidateUrls = [
    `${safeBase}/device`,
    '/api/fonnte/device',
  ];

  for (const url of candidateUrls) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: cleanToken,
        },
      });
      const data = await response.json();
      return {
        status: data.status,
        device: data.device,
        device_status: data.device_status,
        package: data.package,
        quota: data.quota,
        expired: data.expired,
        messages: data.messages,
      };
    } catch {
      continue;
    }
  }

  return {
    status: false,
    device_status: 'error',
    package: 'Tidak dapat terhubung ke server Fonnte',
  };
}

/**
 * Validasi apakah suatu nomor terdaftar di WhatsApp
 */
export async function validateWhatsAppNumber(
  phone: string,
  token: string,
  baseUrl = 'https://api.fonnte.com'
): Promise<{ status: boolean; registered: boolean; formatted: string }> {
  const formatted = normalizePhoneNumber(phone);
  if (!token) return { status: false, registered: true, formatted };

  const safeBase = getSafeFonnteBaseUrl(baseUrl).replace(/\/+$/, '');
  try {
    const response = await fetch(`${safeBase}/validate`, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ target: formatted, countryCode: '62' }),
    });
    const data = await response.json();
    return {
      status: data.status,
      registered: data.registered ?? true,
      formatted,
    };
  } catch {
    return { status: true, registered: true, formatted };
  }
}
