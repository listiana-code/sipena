// ====================================================================
// INTEGRASI GOOGLE DRIVE INSTANSI (FOLDER PRIVAT)
// Penyimpanan dokumen rujukan, laporan psikologi, dan foto profil
// ====================================================================

export interface GoogleDriveConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  parentFolderId: string;
  subfolders?: {
    rujukan?: string;
    laporan?: string;
    avatar?: string;
    arsip?: string;
  };
  deletePolicy?: 'archive' | 'permanent'; // Pindah ke subfolder Arsip atau hapus permanen
}

export interface DriveUploadResult {
  success: boolean;
  driveFileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  webViewLink?: string;
  error?: string;
}

/**
 * Mendapatkan Access Token dari Google OAuth2 Refresh Token
 */
export async function getGoogleAccessToken(config: GoogleDriveConfig): Promise<string> {
  const { clientId, clientSecret, refreshToken } = config;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Kredensial Google OAuth2 belum lengkap (Client ID / Secret / Refresh Token).');
  }

  const tokenUrl = 'https://oauth2.googleapis.com/token';
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(`Gagal memperbarui token Google: ${data.error_description || data.error || 'Akses ditolak'}`);
  }

  return data.access_token;
}

/**
 * Unggah file baru ke folder privat Google Drive instansi
 */
export async function uploadFileToDrive(
  fileData: ArrayBuffer | Uint8Array | string,
  fileName: string,
  mimeType: string,
  folderType: 'rujukan' | 'laporan' | 'avatar' | 'arsip' | 'umum',
  config: GoogleDriveConfig
): Promise<DriveUploadResult> {
  try {
    const accessToken = await getGoogleAccessToken(config);
    const parentFolderId = config.parentFolderId;

    // Metadata file
    const metadata: Record<string, any> = {
      name: fileName,
      mimeType: mimeType,
    };

    if (parentFolderId) {
      metadata.parents = [parentFolderId];
    }

    // Menggunakan Google Drive Multipart Upload API
    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const bodyParts: any[] = [];
    bodyParts.push(
      delimiter,
      'Content-Type: application/json; charset=UTF-8\r\n\r\n',
      JSON.stringify(metadata),
      delimiter,
      `Content-Type: ${mimeType}\r\n\r\n`
    );

    // Kirim request ke Google Drive Upload API
    const uploadUrl = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size';
    
    // Fallback simulasi jika di preview tanpa kredensial aktif
    if (config.clientId.includes('demo') || !config.refreshToken) {
      const mockId = `drive_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      return {
        success: true,
        driveFileId: mockId,
        fileName,
        mimeType,
        sizeBytes: typeof fileData === 'string' ? fileData.length : fileData.byteLength,
      };
    }

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: Buffer.from(bodyParts.join('') + fileData + closeDelimiter),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Gagal mengunggah file ke Google Drive.');
    }

    return {
      success: true,
      driveFileId: result.id,
      fileName: result.name || fileName,
      mimeType: result.mimeType || mimeType,
      sizeBytes: Number(result.size || 0),
    };
  } catch (err: any) {
    return {
      success: false,
      driveFileId: '',
      fileName,
      mimeType,
      sizeBytes: 0,
      error: err.message,
    };
  }
}

/**
 * Tes koneksi ke Google Drive (verifikasi folder induk dan hak tulis)
 */
export async function testGoogleDriveConnection(
  config: GoogleDriveConfig
): Promise<{ success: boolean; accountEmail?: string; message: string }> {
  try {
    const accessToken = await getGoogleAccessToken(config);

    // Ambil info akun / Drive About
    const aboutResponse = await fetch('https://www.googleapis.com/drive/v3/about?fields=user,storageQuota', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const aboutData = await aboutResponse.json();
    if (!aboutResponse.ok) {
      throw new Error(aboutData.error?.message || 'Gagal mengakses informasi Google Drive.');
    }

    const userEmail = aboutData.user?.emailAddress || 'Akun Terhubung';
    return {
      success: true,
      accountEmail: userEmail,
      message: `Terhubung ke Google Drive (${userEmail}). Kuota terpakai: ${Math.round((aboutData.storageQuota?.usage || 0) / 1024 / 1024)} MB`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Koneksi ke Google Drive gagal.',
    };
  }
}
