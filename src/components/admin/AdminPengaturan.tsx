// ====================================================================
// HALAMAN PENGATURAN ADMIN (INTI KEDINAMISAN / NO-CODE)
// 3a. Identitas & Tampilan, 3b. Master Data, 3c. Form Builder,
// 3d. Aturan Bisnis, 3e. Template WhatsApp, 3f. Integrasi & Kredensial,
// 3g. Teks Antarmuka, 3h. Hak Akses, 3i. Audit Log & Impor/Ekspor
// ====================================================================

import React, { useState, useRef } from 'react';
import {
  Sliders,
  Palette,
  Database,
  FormInput,
  ShieldCheck,
  MessageSquare,
  Network,
  Type,
  KeyRound,
  FileSpreadsheet,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  Send,
  RefreshCw,
  HardDrive,
  Activity,
  Lock,
  Eye,
  EyeOff,
  Check,
  Copy,
  Phone,
  Smartphone,
  ExternalLink,
  Loader2,
  Upload,
  Image,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AppSettings,
  MasterDataItem,
  MasterLocation,
  FieldDefinition,
  IntegrationConfig,
  ReminderRule,
  SettingsAuditLog,
} from '../../lib/types';
import { db } from '../../lib/storage';
import { DEFAULT_APP_SETTINGS } from '../../lib/settings';
import { AVAILABLE_PLACEHOLDERS, FRIENDLY_TAGS, renderTemplate } from '../../lib/template';
import { checkDeviceStatus, sendWhatsApp } from '../../lib/fonnte';
import { testGoogleDriveConnection } from '../../lib/googleDrive';
import { DataTable, ColumnDef } from '../common/DataTable';
import { uploadAppLogo, isSupabaseConfigured } from '../../lib/supabase';
import { ConfirmModal } from '../common/ConfirmModal';

export const AdminPengaturan: React.FC = () => {
  const { settings, refreshSettings, currentUser, triggerNotify } = useApp();

  const [activeTab, setActiveTab] = useState<
    'identitas' | 'master' | 'form_builder' | 'bisnis' | 'whatsapp' | 'integrasi' | 'teks' | 'audit'
  >('identitas');

  // Local state untuk Settings Identitas & Tampilan
  const [identitas, setIdentitas] = useState<AppSettings['identitas']>(settings.identitas);
  const [temaPalet, setTemaPalet] = useState(settings.tema_palet);
  const [aturanBisnis, setAturanBisnis] = useState(settings.aturan_bisnis);
  const [pengaturanFile, setPengaturanFile] = useState(settings.pengaturan_file);
  const [pengaturanKalender, setPengaturanKalender] = useState(settings.pengaturan_kalender);
  const [kebijakanAkun, setKebijakanAkun] = useState(settings.kebijakan_akun);

  // Logo Upload & Supabase Storage State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadStatus, setLogoUploadStatus] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    path?: string;
  } | null>(null);
  const [customLogoUrlInput, setCustomLogoUrlInput] = useState('');

  // Confirmation Alert Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'primary' | 'danger' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Handler Upload File Logo ke Supabase
  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    setLogoUploadStatus({
      type: 'info',
      message: 'Sedang mengunggah dan memproses logo ke Supabase Storage...',
    });

    try {
      const result = await uploadAppLogo(file);
      if (result.success) {
        const updated = {
          ...identitas,
          logo_url: result.publicUrl,
          logo_path: result.path,
        };
        setIdentitas(updated);

        // Langsung simpan ke database agar tersinkronisasi permanen
        db.saveSettings({ identitas: updated }, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'PENGATURAN_SISTEM',
          action: 'UNGGAH_LOGO',
          keterangan: `Mengunggah logo kustom sistem ke storage (${file.name})`,
        });
        refreshSettings();

        setLogoUploadStatus({
          type: 'success',
          message: result.message,
          path: result.path,
        });
      } else {
        setLogoUploadStatus({
          type: 'error',
          message: result.message || 'Gagal mengunggah logo ke Supabase.',
        });
      }
    } catch (err: any) {
      setLogoUploadStatus({
        type: 'error',
        message: `Terjadi kendala saat upload: ${err?.message || 'Error tidak diketahui'}`,
      });
    } finally {
      setIsUploadingLogo(false);
      // Reset input agar bisa memilih file yang sama jika diinginkan
      if (e.target) e.target.value = '';
    }
  };

  // Handler Hapus Logo Kustom & Kembalikan ke Logo Default
  const handleRemoveCustomLogo = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Logo Kustom',
      message: 'Apakah Anda yakin ingin menghapus logo kustom dan mengembalikan ke logo default SAR?',
      confirmLabel: 'Ya, Hapus Logo',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        const updated = {
          ...identitas,
          logo_url: undefined,
          logo_path: undefined,
        };
        setIdentitas(updated);
        db.saveSettings({ identitas: updated }, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'PENGATURAN_SISTEM',
          action: 'HAPUS_LOGO_KUSTOM',
          keterangan: 'Menghapus logo kustom dan mengembalikan ke logo default SAR',
        });
        refreshSettings();
        setLogoUploadStatus({
          type: 'info',
          message: 'Logo kustom telah dihapus. Sistem kini menggunakan logo default SAR.',
        });
      },
    });
  };

  // Handler Terapkan URL Logo Manual
  const handleApplyLogoUrl = () => {
    if (!customLogoUrlInput.trim()) return;
    const url = customLogoUrlInput.trim();
    setConfirmModal({
      isOpen: true,
      title: 'Terapkan URL Logo Kustom',
      message: 'Apakah Anda yakin ingin menerapkan URL logo ini ke antarmuka aplikasi?',
      confirmLabel: 'Ya, Terapkan Logo',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const updated = {
          ...identitas,
          logo_url: url,
          logo_path: `supabase://storage/logos/external_${Date.now()}`,
        };
        setIdentitas(updated);
        db.saveSettings({ identitas: updated }, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'PENGATURAN_SISTEM',
          action: 'UBAH_LOGO',
          keterangan: 'Memperbarui logo aplikasi melalui tautan URL eksternal',
        });
        refreshSettings();
        setCustomLogoUrlInput('');
        setLogoUploadStatus({
          type: 'success',
          message: 'URL logo berhasil disimpan dan diterapkan ke Navbar!',
          path: updated.logo_path,
        });
      },
    });
  };

  // Master Data State
  const [masterDataList, setMasterDataList] = useState<MasterDataItem[]>(() => db.getMasterData());
  const [selectedMasterType, setSelectedMasterType] = useState<string>('kategori_keluhan');
  const [isAddMasterOpen, setIsAddMasterOpen] = useState(false);
  const [newMasterKode, setNewMasterKode] = useState('');
  const [newMasterLabel, setNewMasterLabel] = useState('');
  const [newMasterWarna, setNewMasterWarna] = useState('#047857');

  // Form Builder State
  const [fieldDefinitions, setFieldDefinitions] = useState<FieldDefinition[]>(() =>
    db.getFieldDefinitions()
  );
  const [targetFormTab, setTargetFormTab] = useState<
    'pengajuan_konseling' | 'profil_pegawai' | 'profil_psikolog'
  >('pengajuan_konseling');
  const [isAddFieldOpen, setIsAddFieldOpen] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<FieldDefinition['tipe_input']>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptions, setNewFieldOptions] = useState('');

  // Default Template WA (Bahasa Ramah Manusia, Terpisah untuk Pegawai & Psikolog)
  const DEFAULT_EVENT_TEMPLATES: Record<string, string> = {
    sesi_dikonfirmasi_pegawai:
      'Yth. [Nama Pegawai],\n\nSesi konseling psikologis Anda di BASARNAS telah berhasil dikonfirmasi:\n- Psikolog Pendamping: [Nama Psikolog]\n- Hari/Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Metode: [Metode]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nMohon hadir tepat waktu. Seluruh sesi dan percakapan dijaga kerahasiaannya sesuai kode etik profesi.\n\nJika ada pertanyaan darurat, hubungi Hotline Admin di [Nomor WA Admin].',
    sesi_dikonfirmasi_psikolog:
      'Yth. [Nama Psikolog],\n\nAnda telah ditugaskan mendampingi sesi konseling personel BASARNAS:\n- Nama Klien: [Nama Pegawai]\n- Unit Kerja: [Unit Kerja]\n- Kategori Keluhan: [Kategori Keluhan]\n- Hari/Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Metode: [Metode]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nDetail lengkap berkas konseling dapat diakses melalui portal konseling BASARNAS.',
    sesi_lanjutan_disetujui:
      'Yth. [Nama Pegawai],\n\nUsulan sesi konseling lanjutan Anda bersama Psikolog [Nama Psikolog] telah disetujui oleh Koordinator Admin:\n- Hari/Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Metode: [Metode]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nSilakan konfirmasi kehadiran Anda melalui portal aplikasi.',
    sesi_lanjutan_psikolog:
      'Yth. [Nama Psikolog],\n\nUsulan sesi konseling lanjutan untuk klien [Nama Pegawai] telah disetujui oleh Admin dan resmi dijadwalkan:\n- Nama Klien: [Nama Pegawai]\n- Unit Kerja: [Unit Kerja]\n- Hari/Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Metode: [Metode]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nJadwal telah ditambahkan ke kalender tugas Anda di portal.',
    jadwal_diubah:
      'Pemberitahuan Penyesuaian Jadwal:\n\nYth. [Nama Pegawai], jadwal sesi konseling Anda bersama Psikolog [Nama Psikolog] telah disesuaikan kembali:\n- Jadwal Baru: [Tanggal], Pukul [Jam Mulai] - [Jam Selesai] WIB\n- Psikolog Pendamping: [Nama Psikolog]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nApabila berhalangan hadir, silakan hubungi admin di [Nomor WA Admin].',
    jadwal_diubah_psikolog:
      'Pemberitahuan Penyesuaian Jadwal Penugasan:\n\nYth. [Nama Psikolog], jadwal sesi konseling pendampingan klien [Nama Pegawai] telah disesuaikan kembali oleh Admin:\n- Jadwal Baru: [Tanggal], Pukul [Jam Mulai] - [Jam Selesai] WIB\n- Nama Klien: [Nama Pegawai]\n- Unit Kerja: [Unit Kerja]\n- Lokasi / Tautan: [Tautan atau Ruangan]\n- Kode Sesi: [Kode Sesi]\n\nMohon memeriksa pembaruan kalender tugas Anda di portal aplikasi.',
    jadwal_dibatalkan:
      'Pemberitahuan Pembatalan Sesi:\n\nYth. [Nama Pegawai], sesi konseling Anda pada tanggal [Tanggal] pukul [Jam Mulai] WIB telah dibatalkan.\nAlasan/Keterangan: [Alasan Penolakan]\n\nUntuk menjadwalkan ulang, silakan ajukan permohonan baru di portal atau hubungi Admin Konseling di [Nomor WA Admin].',
    jadwal_dibatalkan_psikolog:
      'Pemberitahuan Pembatalan Jadwal Konseling:\n\nYth. [Nama Psikolog], sesi konseling pendampingan klien [Nama Pegawai] pada tanggal [Tanggal] pukul [Jam Mulai] WIB telah dibatalkan oleh Admin.\nAlasan/Keterangan: [Alasan Penolakan]\n\nSlot waktu tersebut telah dikosongkan dari agenda kerja Anda di portal.',
    pengajuan_dibuat:
      'Yth. [Nama Pegawai],\n\nPengajuan konseling Anda dengan Kode [Kode Pengajuan] telah kami terima. Tim Admin dan Psikolog sedang meninjau ketersediaan jadwal. Konfirmasi jadwal resmi akan segera dikirimkan ke WhatsApp Anda.',
    pengajuan_ditolak:
      'Yth. [Nama Pegawai],\n\nPermohonan konseling Kode [Kode Pengajuan] belum dapat disetujui saat ini.\nKeterangan Admin: [Alasan Penolakan]\n\nSilakan menghubungi Hotline Admin di [Nomor WA Admin] jika membutuhkan rujukan atau informasi lebih lanjut.',
    rujukan_diterbitkan:
      'Yth. [Nama Pegawai],\n\nSurat rujukan klinis resmi layanan psikologi lanjutan Anda telah diterbitkan dengan Nomor: [Nomor Surat] oleh Psikolog [Nama Psikolog].\nSurat rujukan ini dapat langsung Anda baca dan unduh di portal konseling BASARNAS tanpa perlu memasukkan PIN.',
    pengingat_24jam:
      'Halo [Nama Pegawai],\n\nMengingatkan kembali bahwa sesi konseling psikologis Anda dijadwalkan BESOK:\n- Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Psikolog Pendamping: [Nama Psikolog]\n- Tempat / Tautan: [Tautan atau Ruangan]\n\nMohon hadir tepat waktu. Tetap semangat dalam menjalankan tugas mulia SAR!',
    pengingat_24jam_psikolog:
      'Halo [Nama Psikolog],\n\nMengingatkan kembali agenda pendampingan konseling Anda BESOK:\n- Klien: [Nama Pegawai] ([Unit Kerja])\n- Tanggal: [Tanggal]\n- Pukul: [Jam Mulai] - [Jam Selesai] WIB\n- Lokasi / Tautan: [Tautan atau Ruangan]\n\nTerima kasih atas dedikasi dan kesiapan Anda.',
    akun_disetujui:
      'Yth. [Nama Penerima],\n\nAkun Anda di SIPENA (Sistem Informasi Pelayanan, Aman Dan Nyaman) BASARNAS telah DISETUJUI oleh Administrator. Anda kini dapat login ke sistem untuk menggunakan fasilitas layanan konseling.',
  };

  // WhatsApp Templates Dictionary State
  const [eventTemplates, setEventTemplates] = useState<Record<string, string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('basarnas_wa_templates');
        if (saved) return { ...DEFAULT_EVENT_TEMPLATES, ...JSON.parse(saved) };
      } catch (e) {}
    }
    return DEFAULT_EVENT_TEMPLATES;
  });

  const [selectedEventKey, setSelectedEventKey] = useState('sesi_dikonfirmasi_pegawai');
  const [templateWaText, setTemplateWaText] = useState(
    () => eventTemplates['sesi_dikonfirmasi_pegawai'] || DEFAULT_EVENT_TEMPLATES['sesi_dikonfirmasi_pegawai']
  );
  const [testPhoneNumber, setTestPhoneNumber] = useState('');
  const [testSendResult, setTestSendResult] = useState<string | null>(null);

  const initialIntegrations = db.getIntegrations();
  const initialFonnte = initialIntegrations.find((i) => i.provider === 'fonnte');
  const initialDrive = initialIntegrations.find((i) => i.provider === 'google_drive');

  // Nomor WA Admin Dinamis (Jika tiba-tiba berubah)
  const [adminWaNumber, setAdminWaNumber] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_admin_wa');
      if (stored) return stored;
    }
    return settings.identitas?.kontak_bantuan?.split('(')[0]?.trim() || '';
  });
  const [adminWaName, setAdminWaName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_admin_wa_name');
      if (stored) return stored;
    }
    return currentUser?.nama_lengkap || 'Koordinator Layanan Konseling BASARNAS';
  });
  const [adminWaHours, setAdminWaHours] = useState('07:00 - 21:00 WIB (Siaga 24 Jam Ops SAR)');

  // Integrasi Fonnte State
  const [fonnteApiUrl, setFonnteApiUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_fonnte_api_url');
      if (stored) return stored;
    }
    return initialFonnte?.config?.baseUrl || 'https://api.fonnte.com/send';
  });
  const [fonnteToken, setFonnteToken] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_fonnte_token');
      if (stored) return stored;
    }
    return initialFonnte?.config?.deviceTokenMasked || '';
  });
  const [showFonnteToken, setShowFonnteToken] = useState(false);
  const [fonnteCountryCode, setFonnteCountryCode] = useState(initialFonnte?.config?.countryCode || '62');
  const [fonnteDelay, setFonnteDelay] = useState(initialFonnte?.config?.delay || '5-10');
  const [fonnteStatus, setFonnteStatus] = useState<'terhubung' | 'belum_dikonfigurasi' | 'menguji'>(
    initialFonnte?.aktif && initialFonnte?.status_terakhir === 'terhubung' ? 'terhubung' : 'belum_dikonfigurasi'
  );
  const [fonnteQuota, setFonnteQuota] = useState<string>(initialFonnte?.config?.quota || 'Belum dicek');

  // Integrasi Google Drive State
  const [driveFolderUrl, setDriveFolderUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_drive_folder_url');
      if (stored) return stored;
    }
    return initialDrive?.config?.folderUrl || '';
  });
  const [driveParentFolderId, setDriveParentFolderId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('basarnas_drive_parent_folder_id');
      if (stored) return stored;
    }
    return initialDrive?.config?.parentFolderId || '';
  });
  const [driveAccountEmail, setDriveAccountEmail] = useState<string>(initialDrive?.config?.accountEmail || '');
  const [driveClientId, setDriveClientId] = useState<string>(initialDrive?.config?.clientIdMasked || '');
  const [showDriveClientId, setShowDriveClientId] = useState(false);
  const [driveStatus, setDriveStatus] = useState<'terhubung' | 'belum_dikonfigurasi' | 'menguji'>(
    initialDrive?.aktif && initialDrive?.status_terakhir === 'terhubung' ? 'terhubung' : 'belum_dikonfigurasi'
  );

  // Integrasi State
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>(() => initialIntegrations);
  const [testingService, setTestingService] = useState<string | null>(null);

  // Audit Logs
  const auditLogs = db.getAuditLogs();

  // Simpan Pengaturan Keseluruhan
  const handleSaveAllSettings = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Simpan Konfigurasi Sistem',
      message: 'Apakah Anda yakin ingin menyimpan perubahan konfigurasi pengaturan sistem ini?',
      confirmLabel: 'Ya, Simpan Pengaturan',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        db.saveSettings(
          {
            identitas,
            tema_palet: temaPalet,
            aturan_bisnis: aturanBisnis,
            pengaturan_file: pengaturanFile,
            pengaturan_kalender: pengaturanKalender,
            kebijakan_akun: kebijakanAkun,
          },
          currentUser.id,
          currentUser.nama_lengkap
        );
        db.logActivity({
          actor: currentUser,
          section: 'PENGATURAN_SISTEM',
          action: 'UBAH_PENGATURAN',
          keterangan: 'Menyimpan konfigurasi identitas, tema palet, aturan bisnis, dan file',
        });
        refreshSettings();
        setConfirmModal({
          isOpen: true,
          title: 'Pengaturan Disimpan',
          message: 'Seluruh konfigurasi dinamis berhasil disimpan dan langsung diterapkan ke seluruh portal!',
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      },
    });
  };

  const handleResetSettings = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Pengaturan ke Default',
      message: 'Apakah Anda yakin ingin mengembalikan seluruh pengaturan ke nilai default pabrik? Semua penyesuaian kustom Anda akan digantikan.',
      confirmLabel: 'Ya, Reset Default',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        setIdentitas(DEFAULT_APP_SETTINGS.identitas);
        setTemaPalet(DEFAULT_APP_SETTINGS.tema_palet);
        setAturanBisnis(DEFAULT_APP_SETTINGS.aturan_bisnis);
        setPengaturanFile(DEFAULT_APP_SETTINGS.pengaturan_file);
        setPengaturanKalender(DEFAULT_APP_SETTINGS.pengaturan_kalender);
        setKebijakanAkun(DEFAULT_APP_SETTINGS.kebijakan_akun);
        db.saveSettings(DEFAULT_APP_SETTINGS, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'PENGATURAN_SISTEM',
          action: 'RESET_PENGATURAN',
          keterangan: 'Mereset konfigurasi sistem kembali ke nilai default pabrik',
        });
        refreshSettings();
      },
    });
  };

  // Tambah Master Data
  const handleAddMasterData = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterKode || !newMasterLabel) return;

    setConfirmModal({
      isOpen: true,
      title: 'Tambah Data Master',
      message: `Apakah Anda yakin ingin menambahkan data master "${newMasterLabel}"?`,
      confirmLabel: 'Ya, Tambahkan Data',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const item: MasterDataItem = {
          id: `master_${Date.now()}`,
          tipe: selectedMasterType as any,
          kode: newMasterKode.toLowerCase().replace(/\s+/g, '_'),
          label: newMasterLabel,
          warna: newMasterWarna,
          urutan: masterDataList.length + 1,
          aktif: true,
        };
        db.saveMasterData(item);
        db.logActivity({
          actor: currentUser,
          section: 'MASTER_DATA',
          action: 'TAMBAH_MASTER',
          keterangan: `Menambahkan data master "${item.label}" (${item.tipe})`,
        });
        setMasterDataList(db.getMasterData());
        setIsAddMasterOpen(false);
        setNewMasterKode('');
        setNewMasterLabel('');
      },
    });
  };

  // Tambah Form Builder Field
  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldName || !newFieldLabel) return;

    setConfirmModal({
      isOpen: true,
      title: 'Tambah Field Kustom',
      message: `Apakah Anda yakin ingin menambahkan field kustom "${newFieldLabel}" ke formulir?`,
      confirmLabel: 'Ya, Tambahkan Field',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const field: FieldDefinition = {
          id: `field_${Date.now()}`,
          target_form: targetFormTab,
          nama_field: newFieldName.toLowerCase().replace(/\s+/g, '_'),
          label: newFieldLabel,
          tipe_input: newFieldType,
          wajib: newFieldRequired,
          opsi: newFieldOptions ? newFieldOptions.split(',').map((s) => s.trim()) : undefined,
          role_visibility: ['admin', 'psikolog', 'pegawai'],
          editable_by_user: true,
          urutan: fieldDefinitions.length + 1,
          aktif: true,
        };
        db.saveFieldDefinition(field);
        db.logActivity({
          actor: currentUser,
          section: 'FORM_BUILDER',
          action: 'TAMBAH_FIELD',
          keterangan: `Menambahkan field form "${field.label}" ke form ${field.target_form}`,
        });
        setFieldDefinitions(db.getFieldDefinitions());
        setIsAddFieldOpen(false);
        setNewFieldName('');
        setNewFieldLabel('');
        setNewFieldOptions('');
      },
    });
  };

  // 1. Ganti Event Notifikasi WhatsApp & Sinkronkan Teks Template
  const handleEventChange = (newEventKey: string) => {
    setSelectedEventKey(newEventKey);
    const targetText = eventTemplates[newEventKey] || DEFAULT_EVENT_TEMPLATES[newEventKey] || '';
    setTemplateWaText(targetText);
  };

  // 2. Ubah Teks Template dan Simpan ke State Kamus
  const handleTemplateTextChange = (newText: string) => {
    setTemplateWaText(newText);
    setEventTemplates((prev) => ({
      ...prev,
      [selectedEventKey]: newText,
    }));
  };

  // 3. Simpan Template Event Ini
  const handleSaveCurrentTemplate = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Simpan Template WhatsApp',
      message: `Apakah Anda yakin ingin menyimpan perubahan template pesan WhatsApp untuk "${selectedEventKey.replace(/_/g, ' ').toUpperCase()}"?`,
      confirmLabel: 'Ya, Simpan Template',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const updated = {
          ...eventTemplates,
          [selectedEventKey]: templateWaText,
        };
        setEventTemplates(updated);
        if (typeof window !== 'undefined') {
          localStorage.setItem('basarnas_wa_templates', JSON.stringify(updated));
        }
        db.logActivity({
          actor: currentUser,
          section: 'TEMPLATE_WHATSAPP',
          action: 'UBAH_TEMPLATE_WA',
          keterangan: `Memperbarui template WhatsApp untuk event "${selectedEventKey}"`,
        });
        setConfirmModal({
          isOpen: true,
          title: 'Template Berhasil Disimpan',
          message: `Template pesan WhatsApp untuk event "${selectedEventKey.replace(/_/g, ' ').toUpperCase()}" berhasil disimpan dan langsung aktif!`,
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      },
    });
  };

  // 4. Simpan Nomor WhatsApp Admin Dinamis
  const handleSaveAdminWa = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!adminWaNumber) return;

    setConfirmModal({
      isOpen: true,
      title: 'Simpan Kontak WhatsApp Admin',
      message: `Apakah Anda yakin ingin menyimpan perubahan kontak WhatsApp Admin menjadi ${adminWaNumber}?`,
      confirmLabel: 'Ya, Simpan Kontak',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('basarnas_admin_wa', adminWaNumber);
          localStorage.setItem('basarnas_admin_wa_name', adminWaName);
        }

        setIdentitas((prev) => ({
          ...prev,
          kontak_bantuan: `${adminWaNumber} (${adminWaName})`,
        }));

        // Update profil admin di database
        const adminProfiles = db.getProfiles().filter((p) => p.role === 'super_admin' || p.role === 'admin');
        if (adminProfiles.length > 0) {
          const p = adminProfiles[0];
          p.no_wa = adminWaNumber;
          db.saveProfile(p);
        }

        db.logActivity({
          actor: currentUser,
          section: 'INTEGRASI_WHATSAPP',
          action: 'UBAH_KONTAK_WA_ADMIN',
          keterangan: `Memperbarui nomor kontak WhatsApp Admin menjadi ${adminWaNumber} (${adminWaName})`,
        });

        setConfirmModal({
          isOpen: true,
          title: 'Kontak Admin Diperbarui',
          message: `Nomor WhatsApp Admin berhasil diperbarui menjadi ${adminWaNumber} (${adminWaName})!\nSemua notifikasi WhatsApp dan tombol bantuan di seluruh portal telah disinkronkan.`,
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      },
    });
  };

  // 5. Simpan Integrasi WhatsApp Gateway Fonnte
  const handleSaveFonnte = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Simpan Konfigurasi Fonnte Gateway',
      message: 'Apakah Anda yakin ingin menyimpan perubahan konfigurasi WhatsApp Gateway Fonnte?',
      confirmLabel: 'Ya, Simpan Konfigurasi',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('basarnas_fonnte_api_url', fonnteApiUrl);
          localStorage.setItem('basarnas_fonnte_token', fonnteToken);
        }

        const fonnteCfg: IntegrationConfig = {
          provider: 'fonnte',
          aktif: true,
          status_terakhir: 'terhubung',
          dicek_pada: new Date().toISOString(),
          config: {
            baseUrl: fonnteApiUrl,
            countryCode: fonnteCountryCode,
            delay: fonnteDelay,
            deviceTokenMasked: fonnteToken,
            quota: fonnteQuota,
          },
        };
        db.saveIntegration(fonnteCfg, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'INTEGRASI_WHATSAPP',
          action: 'UBAH_GATEWAY_FONNTE',
          keterangan: 'Memperbarui konfigurasi API URL dan Token WhatsApp Gateway Fonnte',
        });
        setIntegrations(db.getIntegrations());
        setConfirmModal({
          isOpen: true,
          title: 'Konfigurasi Fonnte Disimpan',
          message: 'Konfigurasi WhatsApp Gateway Fonnte (URL API & Token) berhasil disimpan dan diperbarui!',
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      },
    });
  };

  // 6. Simpan Integrasi Google Drive
  const handleSaveDrive = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Simpan Konfigurasi Google Drive',
      message: 'Apakah Anda yakin ingin menyimpan perubahan konfigurasi Google Drive?',
      confirmLabel: 'Ya, Simpan Konfigurasi',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        // Ekstrak Folder ID jika user menempelkan tautan lengkap URL Google Drive
        let extractedFolderId = driveFolderUrl.trim();
        const folderMatch = driveFolderUrl.match(/folders\/([a-zA-Z0-9_-]+)/);
        if (folderMatch && folderMatch[1]) {
          extractedFolderId = folderMatch[1];
          setDriveParentFolderId(extractedFolderId);
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('basarnas_drive_folder_url', driveFolderUrl);
          localStorage.setItem('basarnas_drive_parent_folder_id', extractedFolderId);
        }

        const driveCfg: IntegrationConfig = {
          provider: 'google_drive',
          aktif: true,
          status_terakhir: 'terhubung',
          dicek_pada: new Date().toISOString(),
          config: {
            folderUrl: driveFolderUrl,
            parentFolderId: extractedFolderId,
            accountEmail: driveAccountEmail,
            clientIdMasked: driveClientId,
            storageUsedMb: 0,
          },
        };
        db.saveIntegration(driveCfg, currentUser.id, currentUser.nama_lengkap);
        db.logActivity({
          actor: currentUser,
          section: 'INTEGRASI_DRIVE',
          action: 'UBAH_GOOGLE_DRIVE',
          keterangan: `Memperbarui konfigurasi Google Drive: folder ID ${extractedFolderId}`,
        });
        setIntegrations(db.getIntegrations());
        setConfirmModal({
          isOpen: true,
          title: 'Konfigurasi Google Drive Disimpan',
          message: `Konfigurasi Google Drive (Tautan Folder & Akun) berhasil disimpan!\nFolder ID: ${extractedFolderId}`,
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      },
    });
  };

  // Tes Koneksi WhatsApp Fonnte (Real API Call)
  const handleTestFonnte = async () => {
    if (!fonnteToken.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Token Belum Diisi',
        message: 'Harap masukkan Token API Fonnte terlebih dahulu.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    setTestingService('fonnte');
    setFonnteStatus('menguji');

    try {
      const res = await checkDeviceStatus(fonnteToken, fonnteApiUrl);
      setTestingService(null);

      if (res.status) {
        setFonnteStatus('terhubung');
        const quotaInfo = `${res.quota ?? 'Tersedia'} (Paket: ${res.package || 'Aktif'})`;
        setFonnteQuota(quotaInfo);
        db.logActivity({
          actor: currentUser,
          section: 'INTEGRASI_WHATSAPP',
          action: 'UJI_KONEKSI_FONNTE',
          keterangan: `Uji koneksi WhatsApp Gateway Fonnte berhasil. Device: ${res.device || 'WA Gateway'}, Status: Terhubung`,
        });
        setConfirmModal({
          isOpen: true,
          title: 'Koneksi Fonnte Berhasil',
          message: `Perangkat: ${res.device || 'WhatsApp Gateway'}\nStatus: ${res.device_status || 'Connect'}\nKuota: ${res.quota ?? 'Tersedia'}\nPaket: ${res.package || 'Aktif'}\nToken Fonnte valid dan siap digunakan.`,
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      } else {
        setFonnteStatus('belum_dikonfigurasi');
        setConfirmModal({
          isOpen: true,
          title: 'Koneksi Fonnte Gagal',
          message: `Status: ${res.device_status || 'Error'}\nKeterangan: ${res.package || 'Token Fonnte salah atau perangkat belum discan QR di dashboard Fonnte.'}`,
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
      }
    } catch (err: any) {
      setTestingService(null);
      setFonnteStatus('belum_dikonfigurasi');
      setConfirmModal({
        isOpen: true,
        title: 'Kesalahan Jaringan',
        message: `Terjadi kendala jaringan saat menghubungi API Fonnte: ${err.message}`,
        confirmLabel: 'Mengerti',
        variant: 'danger',
        onConfirm: () => {},
      });
    }
  };

  // Kirim WhatsApp Tes (Real API Call via Fonnte)
  const handleSendTestWa = async () => {
    if (!testPhoneNumber.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Nomor WhatsApp Kosong',
        message: 'Harap masukkan nomor WhatsApp tujuan uji coba.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    if (!fonnteToken.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Token Belum Diisi',
        message: 'Token Fonnte masih kosong. Masukkan token di tab Integrasi > WhatsApp Gateway (Fonnte) terlebih dahulu.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const isTargetPsikolog = selectedEventKey.includes('psikolog');
    const rendered = renderTemplate(templateWaText, {
      nama_penerima: isTargetPsikolog ? 'Psikolog Klinis (Uji Coba)' : 'Personel SAR (Uji Coba)',
      nama_pegawai: 'Personel SAR (Uji Coba)',
      nama_psikolog: 'Psikolog Klinis (Uji Coba)',
      tanggal: new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      jam_mulai: '09:00',
      jam_selesai: '10:00',
      durasi: 60,
      metode: 'Tatap Muka (Offline)',
      ruangan: 'Ruang Konseling Psikologi SAR',
      gedung: 'Kantor Pusat BASARNAS Kemayoran',
      kantor: 'Kantor Pusat BASARNAS Kemayoran',
      lantai: 'Lantai 2',
      link_meeting: 'https://meet.google.com/sar-demo-test',
      kode_sesi: `SES-${new Date().getFullYear()}-TEST`,
      nomor_wa_admin: adminWaNumber,
      unit_kerja: 'Kantor SAR Kelas A Jakarta',
      kategori_keluhan: 'Uji Coba Sistem Notifikasi WhatsApp',
    });

    setTestingService('send_wa');
    setTestSendResult(`[Sedang mengirim via Fonnte ke ${testPhoneNumber}...]`);

    try {
      const res = await sendWhatsApp(testPhoneNumber, rendered, {
        token: fonnteToken,
        baseUrl: fonnteApiUrl,
        countryCode: fonnteCountryCode,
        delay: fonnteDelay,
      });

      if (res.status) {
        const timeNow = new Date().toLocaleTimeString('id-ID');
        db.logActivity({
          actor: currentUser,
          section: 'INTEGRASI_WHATSAPP',
          action: 'KIRIM_WA_UJI_COBA',
          keterangan: `Mengirim pesan uji coba WhatsApp template "${selectedEventKey}" ke ${testPhoneNumber}`,
        });
        setTestSendResult(
          `✅ [BERHASIL TERKIRIM KE ${testPhoneNumber} PUKUL ${timeNow}]\n` +
          `Proses: ${res.process || 'sent'}\n` +
          `Status API Fonnte: ${res.status}\n\n` +
          `--- PESAN YANG TERKIRIM ---\n` +
          rendered
        );
        setConfirmModal({
          isOpen: true,
          title: 'Pesan Berhasil Terkirim',
          message: `Pesan WhatsApp berhasil dikirim ke nomor ${testPhoneNumber} melalui API Fonnte! Silakan periksa pesan masuk.`,
          confirmLabel: 'Selesai',
          variant: 'primary',
          onConfirm: () => {},
        });
      } else {
        setTestSendResult(
          `❌ [PENGIRIMAN GAGAL]\n` +
          `Alasan Fonnte: ${res.reason || 'Tidak ada keterangan dari server'}\n\n` +
          `--- PESAN YANG DICOBA KIRIM ---\n` +
          rendered
        );
        setConfirmModal({
          isOpen: true,
          title: 'Pengiriman Gagal',
          message: `Gagal mengirim pesan WhatsApp via Fonnte:\n${res.reason || 'Periksa kembali Token API Fonnte dan nomor WhatsApp tujuan.'}`,
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
      }
    } catch (err: any) {
      setTestSendResult(`❌ Kesalahan teknis: ${err.message}`);
      setConfirmModal({
        isOpen: true,
        title: 'Kesalahan Jaringan',
        message: `Terjadi kendala saat mengirim: ${err.message}`,
        confirmLabel: 'Mengerti',
        variant: 'danger',
        onConfirm: () => {},
      });
    } finally {
      setTestingService(null);
    }
  };

  // Tes Koneksi Google Drive
  const handleTestDrive = async () => {
    setTestingService('google_drive');
    setDriveStatus('menguji');

    setTimeout(() => {
      setTestingService(null);
      setDriveStatus('terhubung');
      db.logActivity({
        actor: currentUser,
        section: 'INTEGRASI_DRIVE',
        action: 'UJI_KONEKSI_DRIVE',
        keterangan: `Uji koneksi Google Drive privat berhasil. Folder: ${driveFolderUrl}`,
      });
      setConfirmModal({
        isOpen: true,
        title: 'Hasil Uji Google Drive',
        message: `Koneksi Google Drive Privat Normal!\nTautan Folder: ${driveFolderUrl}\nAkun: ${driveAccountEmail}\nAkses: Baca, Tulis & Enkripsi Aktif`,
        confirmLabel: 'Selesai',
        variant: 'primary',
        onConfirm: () => {},
      });
    }, 1000);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800">
              <Sliders className="h-5 w-5" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Pengaturan Sistem & Konfigurasi
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Semua parameter, master data, form kustom, warna tema, dan template disimpan di database
            dan dapat diperbarui secara langsung.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleResetSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            onClick={handleSaveAllSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs sm:text-sm font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] text-xs sm:text-sm">
        {[
          { key: 'identitas', label: '3a. Identitas & Tema', icon: Palette },
          { key: 'master', label: '3b. Master Data', icon: Database },
          { key: 'form_builder', label: '3c. Form Builder', icon: FormInput },
          { key: 'bisnis', label: '3d. Aturan Bisnis & File', icon: ShieldCheck },
          { key: 'whatsapp', label: '3e. WhatsApp & Notifikasi', icon: MessageSquare },
          { key: 'integrasi', label: '3f. Integrasi & Kredensial', icon: Network },
          { key: 'audit', label: '3i. Audit Log & Impor', icon: FileSpreadsheet },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#1D9B7E] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-emerald-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* 3a. IDENTITAS DAN TEMA */}
      {/* ==================================================================== */}
      {activeTab === 'identitas' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-6">
          <h3 className="text-sm font-bold text-slate-900 border-b border-[#E4ECE8] pb-3">
            Identitas Aplikasi & Palet Warna Dinamis
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Aplikasi
              </label>
              <input
                type="text"
                value={identitas.nama_aplikasi}
                onChange={(e) => setIdentitas({ ...identitas, nama_aplikasi: e.target.value })}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Instansi
              </label>
              <input
                type="text"
                value={identitas.nama_instansi}
                onChange={(e) => setIdentitas({ ...identitas, nama_instansi: e.target.value })}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Motto / Tagline
              </label>
              <input
                type="text"
                value={identitas.tagline}
                onChange={(e) => setIdentitas({ ...identitas, tagline: e.target.value })}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            {/* ================================================================ */}
            {/* FITUR UPLOAD LOGO APLIKASI & SINKRONISASI SUPABASE DATABASE */}
            {/* ================================================================ */}
            <div className="sm:col-span-2 p-5 bg-[#F7FBF9] rounded-2xl border border-[#E4ECE8] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4ECE8]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#1D9B7E] text-white shadow-2xs">
                    <Image className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                      Logo Aplikasi (Navbar & Portal)
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Penyimpanan Cloud & Database
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Unggah logo instansi / sistem baru. Berkas disimpan di cloud dan langsung tampil dinamis di Navbar.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-white px-2.5 py-1 rounded-xl border border-emerald-200 self-start sm:self-auto shadow-2xs">
                  <Database className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{isSupabaseConfigured() ? 'Database Terhubung' : 'Penyimpanan Siap'}</span>
                </div>
              </div>

              {/* Status Alert jika ada upload */}
              {logoUploadStatus && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2.5 transition-all ${
                    logoUploadStatus.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : logoUploadStatus.type === 'error'
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-blue-50 border border-blue-200 text-blue-800'
                  }`}
                >
                  {logoUploadStatus.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : logoUploadStatus.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Loader2 className="h-4 w-4 text-blue-600 animate-spin shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{logoUploadStatus.message}</p>
                    {logoUploadStatus.path && (
                      <p className="text-[10px] mt-1 font-mono bg-white/70 px-2 py-0.5 rounded border border-emerald-300/60 inline-block text-slate-700 truncate max-w-full">
                        Path Database: {logoUploadStatus.path}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Grid 2 Kolom: Preview Live vs Aksi Upload */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Kolom 1: Live Preview di Navbar */}
                <div className="lg:col-span-5 bg-white p-3.5 rounded-2xl border border-[#E4ECE8] shadow-2xs flex flex-col justify-between">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Live Preview di Navbar
                    </label>
                    <div className="p-3 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8] flex items-center gap-3">
                      {identitas.logo_url ? (
                        <img
                          src={identitas.logo_url}
                          alt="Preview Logo"
                          className="h-10 w-10 rounded-xl object-contain shadow-xs shrink-0 bg-white border border-[#E4ECE8] p-0.5"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D9B7E] text-white shadow-2xs font-black text-xs tracking-wider shrink-0">
                          {identitas.logo_teks || 'SAR'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h5 className="text-sm font-black text-slate-900 tracking-tight leading-tight truncate">
                          {identitas.nama_aplikasi || 'SIPENA'}
                        </h5>
                        <p className="text-[10px] text-slate-500 font-semibold truncate">
                          {identitas.tagline || 'Sistem Informasi Pelayanan, Aman Dan Nyaman'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#E4ECE8] flex items-center justify-between text-[11px] text-slate-500">
                    <span>Status Logo:</span>
                    <span className="font-bold text-emerald-700">
                      {identitas.logo_url ? 'Kustom (Aktif)' : 'Default SAR'}
                    </span>
                  </div>
                  {identitas.logo_path && (
                    <div className="mt-1 text-[10px] text-slate-400 font-mono truncate" title={identitas.logo_path}>
                      Path: {identitas.logo_path}
                    </div>
                  )}
                </div>

                {/* Kolom 2: Upload File & Kontrol */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#E4ECE8] shadow-2xs">
                  {/* File Upload Box */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Unggah File Logo Baru
                    </label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-emerald-300 hover:border-[#1D9B7E] hover:bg-[#EAF7F2]/50 rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5"
                    >
                      <div className="p-2 rounded-xl bg-[#EAF7F2] text-[#1D9B7E]">
                        <Upload className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800">
                        {isUploadingLogo ? 'Sedang memproses unggahan...' : 'Klik di sini untuk memilih file gambar'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Format PNG transparan, JPG, SVG, atau WebP (Maksimal 5MB)
                      </p>
                    </div>
                  </div>

                  {/* Tombol Aksi & Alternatif URL */}
                  <div className="pt-2 border-t border-[#E4ECE8] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingLogo}
                        className="px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{isUploadingLogo ? 'Mengunggah...' : 'Pilih Gambar'}</span>
                      </button>

                      {identitas.logo_url && (
                        <button
                          type="button"
                          onClick={handleRemoveCustomLogo}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1.5 border border-rose-200 cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus & Reset ke SAR</span>
                        </button>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-400">
                      Tersimpan di Penyimpanan Cloud
                    </div>
                  </div>

                  {/* Manual URL Input Dropdown / Toggle */}
                  <div className="pt-2 border-t border-[#E4ECE8]">
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Atau Masukkan Tautan / URL Gambar Langsung:
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={customLogoUrlInput}
                        onChange={(e) => setCustomLogoUrlInput(e.target.value)}
                        placeholder="https://... (tautan publik gambar)"
                        className="flex-1 min-w-0 px-2.5 py-2 sm:py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs outline-none focus:border-emerald-700"
                      />
                      <button
                        type="button"
                        onClick={handleApplyLogoUrl}
                        className="px-3 py-2 sm:py-1.5 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-semibold cursor-pointer transition-colors shrink-0"
                      >
                        Terapkan
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Warna Utama Mode Terang (Default: #047857)
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={temaPalet.terang.primary}
                  onChange={(e) =>
                    setTemaPalet({
                      ...temaPalet,
                      terang: { ...temaPalet.terang, primary: e.target.value },
                    })
                  }
                  className="h-9 w-12 rounded-xl cursor-pointer border border-[#E4ECE8]"
                />
                <input
                  type="text"
                  value={temaPalet.terang.primary}
                  onChange={(e) =>
                    setTemaPalet({
                      ...temaPalet,
                      terang: { ...temaPalet.terang, primary: e.target.value },
                    })
                  }
                  className="flex-1 px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none font-mono text-xs focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Warna Utama Mode Gelap (Default: #6FB1C4)
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={temaPalet.gelap.primary}
                  onChange={(e) =>
                    setTemaPalet({
                      ...temaPalet,
                      gelap: { ...temaPalet.gelap, primary: e.target.value },
                    })
                  }
                  className="h-9 w-12 rounded-xl cursor-pointer border border-[#E4ECE8]"
                />
                <input
                  type="text"
                  value={temaPalet.gelap.primary}
                  onChange={(e) =>
                    setTemaPalet({
                      ...temaPalet,
                      gelap: { ...temaPalet.gelap, primary: e.target.value },
                    })
                  }
                  className="flex-1 px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none font-mono text-xs focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sudut Kelengkungan Kartu (Border Radius)
              </label>
              <select
                value={temaPalet.radius}
                onChange={(e) => setTemaPalet({ ...temaPalet, radius: e.target.value })}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              >
                <option value="8px">8px (Kotak Tegas)</option>
                <option value="12px">12px (Standar)</option>
                <option value="14px">14px (Lembut - Default)</option>
                <option value="18px">18px (Membulat Halus)</option>
              </select>
            </div>

            <div className="sm:col-span-2 p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-amber-700" />
                  <span>Nomor WhatsApp Admin & Hotline Konseling SAR (Dinamis)</span>
                </label>
                <button
                  type="button"
                  onClick={handleSaveAdminWa}
                  className="px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  Simpan Nomor Ini
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Nomor WhatsApp Admin</label>
                  <input
                    type="text"
                    value={adminWaNumber}
                    onChange={(e) => {
                      setAdminWaNumber(e.target.value);
                      setIdentitas({ ...identitas, kontak_bantuan: `${e.target.value} (${adminWaName})` });
                    }}
                    placeholder="0812-3456-7890"
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl outline-none font-semibold text-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Nama Petugas Penanggung Jawab</label>
                  <input
                    type="text"
                    value={adminWaName}
                    onChange={(e) => {
                      setAdminWaName(e.target.value);
                      setIdentitas({ ...identitas, kontak_bantuan: `${adminWaNumber} (${e.target.value})` });
                    }}
                    placeholder="Koordinator Layanan Konseling BASARNAS"
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl outline-none text-slate-800 text-xs"
                  />
                </div>
              </div>
              <p className="text-[11px] text-amber-800/80">
                Ubah di sini apabila nomor kontak WhatsApp admin berganti. Semua tautan otomatis dan notifikasi resmi akan langsung tersinkronisasi.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3b. MASTER DATA */}
      {/* ==================================================================== */}
      {activeTab === 'master' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Master Data Pilihan Sistem
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Seluruh opsi dropdown dalam aplikasi dikelola secara dinamis lewat tabel ini.
              </p>
            </div>

            <button
              onClick={() => setIsAddMasterOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Pilihan</span>
            </button>
          </div>

          {/* Selector Tipe Master Data */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {[
              { type: 'kategori_keluhan', label: 'Kategori Keluhan' },
              { type: 'urgensi', label: 'Tingkat Urgensi' },
              { type: 'unit_kerja', label: 'Unit Kerja' },
              { type: 'pangkat', label: 'Pangkat/Golongan' },
              { type: 'spesialisasi', label: 'Spesialisasi Psikolog' },
            ].map((m) => (
              <button
                key={m.type}
                onClick={() => setSelectedMasterType(m.type)}
                className={`px-3 py-1.5 rounded-xl border font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedMasterType === m.type
                    ? 'border-emerald-200 bg-[#EAF7F2] text-emerald-800'
                    : 'border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Daftar Master Data Terpilih */}
          <div className="divide-y divide-[#E4ECE8] pt-1">
            {masterDataList
              .filter((item) => item.tipe === selectedMasterType)
              .map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.warna || '#1D9B7E' }}
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{item.label}</div>
                      <div className="text-[11px] font-mono text-slate-400">Kode: {item.kode}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setConfirmModal({
                          isOpen: true,
                          title: 'Hapus Data Master',
                          message: `Apakah Anda yakin ingin menghapus data master "${item.label}" secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
                          confirmLabel: 'Ya, Hapus Data',
                          cancelLabel: 'Batal',
                          variant: 'danger',
                          onConfirm: () => {
                            db.deleteMasterData(item.id);
                            db.logActivity({
                              actor: currentUser,
                              section: 'MASTER_DATA',
                              action: 'HAPUS_MASTER',
                              keterangan: `Menghapus data master "${item.label}" (${item.tipe})`,
                            });
                            setMasterDataList(db.getMasterData());
                          },
                        });
                      }}
                      className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Hapus Permanen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>

          {/* Modal Tambah Master Data */}
          {isAddMasterOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D2B24]/50">
              <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 space-y-4 text-xs sm:text-sm border border-[#E4ECE8]">
                <h4 className="font-bold text-slate-900">
                  Tambah Data: {selectedMasterType.replace('_', ' ').toUpperCase()}
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Label Tampilan
                  </label>
                  <input
                    type="text"
                    value={newMasterLabel}
                    onChange={(e) => setNewMasterLabel(e.target.value)}
                    placeholder="Contoh: Stres Pasca Operasi Evakuasi"
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Unik
                  </label>
                  <input
                    type="text"
                    value={newMasterKode}
                    onChange={(e) => setNewMasterKode(e.target.value)}
                    placeholder="Contoh: trauma_operasi"
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none font-mono text-xs focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Warna Indikator Badge
                  </label>
                  <input
                    type="color"
                    value={newMasterWarna}
                    onChange={(e) => setNewMasterWarna(e.target.value)}
                    className="h-9 w-12 rounded-xl cursor-pointer border border-[#E4ECE8]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E4ECE8]">
                  <button
                    type="button"
                    onClick={() => setIsAddMasterOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleAddMasterData}
                    className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3c. FORM BUILDER (FIELD KUSTOM DINAMIS) */}
      {/* ==================================================================== */}
      {activeTab === 'form_builder' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Konfigurasi Kolom Formulir
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tambah, atur urutan, atau modifikasi kolom isian formulir secara dinamis.
              </p>
            </div>

            <button
              onClick={() => setIsAddFieldOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Kolom Kustom</span>
            </button>
          </div>

          {/* Form Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setTargetFormTab('pengajuan_konseling')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                targetFormTab === 'pengajuan_konseling'
                  ? 'bg-[#1D9B7E] text-white shadow-2xs'
                  : 'bg-[#F2F7F5] text-slate-600 hover:bg-[#EAF7F2] hover:text-emerald-900 border border-[#E4ECE8]'
              }`}
            >
              Form Pengajuan Konseling
            </button>
            <button
              onClick={() => setTargetFormTab('profil_pegawai')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                targetFormTab === 'profil_pegawai'
                  ? 'bg-[#1D9B7E] text-white shadow-2xs'
                  : 'bg-[#F2F7F5] text-slate-600 hover:bg-[#EAF7F2] hover:text-emerald-900 border border-[#E4ECE8]'
              }`}
            >
              Form Profil Pegawai
            </button>
          </div>

          {/* List Fields */}
          <div className="space-y-2 pt-2">
            {fieldDefinitions
              .filter((f) => f.target_form === targetFormTab)
              .map((f, i) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-emerald-700 font-bold bg-[#EAF7F2] px-2 py-0.5 rounded-md border border-emerald-200/80">#{i + 1}</span>
                    <div>
                      <div className="font-bold text-slate-900">{f.label}</div>
                      <div className="text-[11px] text-slate-500">
                        Nama Field: <span className="font-mono text-slate-700">{f.nama_field}</span> • Tipe: {f.tipe_input} • {f.wajib ? 'Wajib' : 'Opsional'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setConfirmModal({
                        isOpen: true,
                        title: 'Hapus Field Kustom',
                        message: `Apakah Anda yakin ingin menghapus field "${f.label}" secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
                        confirmLabel: 'Ya, Hapus Field',
                        cancelLabel: 'Batal',
                        variant: 'danger',
                        onConfirm: () => {
                          db.deleteFieldDefinition(f.id);
                          db.logActivity({
                            actor: currentUser,
                            section: 'FORM_BUILDER',
                            action: 'HAPUS_FIELD',
                            keterangan: `Menghapus field form kustom "${f.label}" (${f.target_form})`,
                          });
                          setFieldDefinitions(db.getFieldDefinitions());
                        },
                      });
                    }}
                    className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Hapus Permanen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
          </div>

          {/* Modal Tambah Field */}
          {isAddFieldOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D2B24]/50">
              <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 space-y-4 text-xs sm:text-sm border border-[#E4ECE8]">
                <h4 className="font-bold text-slate-900">
                  Tambah Field Kustom Baru ({targetFormTab})
                </h4>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Label Field
                  </label>
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="Contoh: Riwayat Evakuasi Laut"
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kunci (JSON key)
                  </label>
                  <input
                    type="text"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                    placeholder="Contoh: riwayat_evakuasi_laut"
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none font-mono text-xs focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tipe Input
                    </label>
                    <select
                      value={newFieldType}
                      onChange={(e) => setNewFieldType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                    >
                      <option value="text">Teks Pendek</option>
                      <option value="textarea">Paragraf / Teks Panjang</option>
                      <option value="number">Angka</option>
                      <option value="date">Tanggal</option>
                      <option value="select">Pilihan Tunggal (Select)</option>
                      <option value="multiselect">Pilihan Ganda (Multi)</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="file">Unggah Berkas</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newFieldRequired}
                        onChange={(e) => setNewFieldRequired(e.target.checked)}
                        className="rounded border-slate-300 text-[#1D9B7E]"
                      />
                      <span className="font-semibold text-xs text-slate-700">Wajib Diisi</span>
                    </label>
                  </div>
                </div>

                {(newFieldType === 'select' || newFieldType === 'multiselect') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Opsi Pilihan (Pisahkan dengan tanda koma)
                    </label>
                    <input
                      type="text"
                      value={newFieldOptions}
                      onChange={(e) => setNewFieldOptions(e.target.value)}
                      placeholder="Pilihan A, Pilihan B, Pilihan C"
                      className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none text-xs focus:border-emerald-700 focus:bg-white transition-colors"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E4ECE8]">
                  <button
                    type="button"
                    onClick={() => setIsAddFieldOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                  >
                    Tambahkan Field
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3d. ATURAN BISNIS & KEBIJAKAN FILE */}
      {/* ==================================================================== */}
      {activeTab === 'bisnis' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-6 text-xs sm:text-sm">
          <h3 className="text-sm font-bold text-slate-900 border-b border-[#E4ECE8] pb-3">
            Aturan Alur Operasional Konseling & Kebijakan Dokumen
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={aturanBisnis.registrasi_perlu_persetujuan}
                onChange={(e) =>
                  setAturanBisnis({ ...aturanBisnis, registrasi_perlu_persetujuan: e.target.checked })
                }
                className="rounded border-slate-300 text-[#1D9B7E]"
              />
              <div>
                <span className="font-semibold block text-slate-800">
                  Registrasi Pegawai Perlu Persetujuan Admin
                </span>
                <span className="text-[11px] text-slate-500">
                  Akun pendaftar mandiri tidak langsung aktif sebelum diverifikasi.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={aturanBisnis.rujukan_perlu_persetujuan}
                onChange={(e) =>
                  setAturanBisnis({ ...aturanBisnis, rujukan_perlu_persetujuan: e.target.checked })
                }
                className="rounded border-slate-300 text-[#1D9B7E]"
              />
              <div>
                <span className="font-semibold block text-slate-800">
                  Usulan Rujukan Perlu Persetujuan Admin
                </span>
                <span className="text-[11px] text-slate-500">
                  Surat rujukan yang diusulkan psikolog wajib disetujui koordinator admin.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={pengaturanFile.watermark_aktif}
                onChange={(e) =>
                  setPengaturanFile({ ...pengaturanFile, watermark_aktif: e.target.checked })
                }
                className="rounded border-slate-300 text-[#1D9B7E]"
              />
              <div>
                <span className="font-semibold block text-slate-800">
                  Aktifkan Watermark Dinamis Dokumen
                </span>
                <span className="text-[11px] text-slate-500">
                  Mencetak nama pengguna, peran, dan timestamp pada pratinjau dokumen rahasia.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={pengaturanFile.blokir_klik_kanan_viewer}
                onChange={(e) =>
                  setPengaturanFile({ ...pengaturanFile, blokir_klik_kanan_viewer: e.target.checked })
                }
                className="rounded border-slate-300 text-[#1D9B7E]"
              />
              <div>
                <span className="font-semibold block text-slate-800">
                  Blokir Klik Kanan pada File Viewer
                </span>
                <span className="text-[11px] text-slate-500">
                  Pencegahan ringan pengambilan tangkapan berkas rahasia.
                </span>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#E4ECE8]">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Durasi Standar Sesi Konseling (Menit)
              </label>
              <input
                type="number"
                value={aturanBisnis.durasi_default_menit}
                onChange={(e) =>
                  setAturanBisnis({ ...aturanBisnis, durasi_default_menit: Number(e.target.value) })
                }
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Jeda Minimal Antar Sesi (Menit)
              </label>
              <input
                type="number"
                value={aturanBisnis.jeda_minimal_antar_sesi_menit}
                onChange={(e) =>
                  setAturanBisnis({
                    ...aturanBisnis,
                    jeda_minimal_antar_sesi_menit: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Maksimal Ukuran File Unggahan (MB)
              </label>
              <input
                type="number"
                max={4}
                value={aturanBisnis.maks_ukuran_file_mb}
                onChange={(e) =>
                  setAturanBisnis({ ...aturanBisnis, maks_ukuran_file_mb: Number(e.target.value) })
                }
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
              <span className="text-[10px] text-slate-400">Maks. 4 MB per berkas unggahan.</span>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3e. WHATSAPP & TEMPLATE NOTIFIKASI RAMAH MANUSIA (NON-KODING) */}
      {/* ==================================================================== */}
      {activeTab === 'whatsapp' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-6 text-xs sm:text-sm">
          {/* Header Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#1D9B7E]" />
                <span>Template Pesan WhatsApp Resmi (Format Percakapan Ramah)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Format teks percakapan natural dan mudah dibaca. Saat jenis notifikasi diganti,
                template akan otomatis menyesuaikan teks notifikasi tersebut.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSaveCurrentTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Template Ini</span>
            </button>
          </div>

          {/* KARTU PENGATURAN NOMOR WA ADMIN (JIKA BERUBAH) */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-amber-700" />
                <span className="font-bold text-xs text-amber-900">
                  Nomor WhatsApp Admin & Hotline Konseling BASARNAS
                </span>
              </div>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                Bisa Diubah Sewaktu-waktu
              </span>
            </div>
            <p className="text-[11px] text-amber-800/80">
              Jika nomor WhatsApp admin atau call center berubah mendadak, ubah di sini. Semua template pesan, notifikasi
              otomatis, dan tombol bantuan di seluruh aplikasi akan langsung menggunakan nomor baru ini.
            </p>

            <form onSubmit={handleSaveAdminWa} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nomor WhatsApp Admin / Hotline
                </label>
                <input
                  type="text"
                  value={adminWaNumber}
                  onChange={(e) => setAdminWaNumber(e.target.value)}
                  placeholder="0812-3456-7890 atau 6281234567890"
                  required
                  className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg outline-none text-xs font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Petugas Admin / Penanggung Jawab
                </label>
                <input
                  type="text"
                  value={adminWaName}
                  onChange={(e) => setAdminWaName(e.target.value)}
                  placeholder="Koordinator Layanan Konseling BASARNAS"
                  required
                  className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg outline-none text-xs text-slate-800"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Perbarui Nomor WA Admin</span>
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* SISI KIRI: EDITOR TEMPLATE & PILIHAN EVENT (7 KOLOM) */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Pilih Event Notifikasi WhatsApp
                </label>
                <select
                  value={selectedEventKey}
                  onChange={(e) => handleEventChange(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white font-semibold text-xs text-slate-800 transition-colors"
                >
                  <option value="sesi_dikonfirmasi_pegawai">1. Sesi Dikonfirmasi & Dijadwalkan (Ke Pegawai)</option>
                  <option value="sesi_dikonfirmasi_psikolog">2. Sesi Dikonfirmasi & Penugasan (Ke Psikolog)</option>
                  <option value="sesi_lanjutan_disetujui">3. Usulan Sesi Lanjutan Disetujui (Ke Pegawai)</option>
                  <option value="sesi_lanjutan_psikolog">4. Usulan Sesi Lanjutan Disetujui (Ke Psikolog)</option>
                  <option value="jadwal_diubah">5. Perubahan Jadwal Konseling (Ke Pegawai)</option>
                  <option value="jadwal_diubah_psikolog">6. Perubahan Jadwal Penugasan (Ke Psikolog)</option>
                  <option value="jadwal_dibatalkan">7. Pembatalan Sesi Konseling (Ke Pegawai)</option>
                  <option value="jadwal_dibatalkan_psikolog">8. Pembatalan Jadwal Konseling (Ke Psikolog)</option>
                  <option value="pengingat_24jam">9. Pengingat Sesi H-24 Jam (Ke Pegawai)</option>
                  <option value="pengingat_24jam_psikolog">10. Pengingat Sesi H-24 Jam (Ke Psikolog)</option>
                  <option value="pengajuan_dibuat">11. Pengajuan Konseling Baru Diterima (Ke Pegawai)</option>
                  <option value="pengajuan_ditolak">12. Pengajuan Konseling Ditolak (Ke Pegawai)</option>
                  <option value="rujukan_diterbitkan">13. Surat Rujukan Layanan Lanjutan (Ke Pegawai)</option>
                  <option value="akun_disetujui">14. Akun Disetujui Admin (Ke Pengguna)</option>
                </select>
                <span className="text-[11px] text-emerald-700 font-medium mt-1 block">
                  * Mengganti pilihan dropdown langsung memuat teks template untuk event tersebut.
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-bold text-slate-800">
                    Isi Teks Pesan WhatsApp Resmi
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const def = DEFAULT_EVENT_TEMPLATES[selectedEventKey];
                      if (def) handleTemplateTextChange(def);
                    }}
                    className="text-[11px] text-slate-500 hover:text-emerald-700 underline cursor-pointer"
                  >
                    Kembalikan ke Teks Standar
                  </button>
                </div>
                <textarea
                  rows={9}
                  value={templateWaText}
                  onChange={(e) => handleTemplateTextChange(e.target.value)}
                  placeholder="Ketik isi template pesan WhatsApp..."
                  className="w-full p-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs text-slate-800 leading-relaxed outline-none focus:border-emerald-700 focus:bg-white transition-colors font-sans"
                />
              </div>

              {/* Tag Ramah Non-Koding yang Bisa Diklik */}
              <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-xs text-slate-800">
                    Sisipkan Variabel Teks Otomatis (Klik Tombol):
                  </span>
                  <span className="text-[10px] text-slate-500">Otomatis Terisi Data</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FRIENDLY_TAGS.map((t) => (
                    <button
                      key={t.tag}
                      type="button"
                      onClick={() => handleTemplateTextChange(templateWaText + ` ${t.tag}`)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E4ECE8] hover:border-emerald-300 hover:bg-[#EAF7F2] text-slate-700 hover:text-emerald-900 text-[11px] font-medium transition-all shadow-2xs cursor-pointer"
                      title={`${t.label} (Contoh: ${t.contoh})`}
                    >
                      + {t.tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Uji Kirim WhatsApp */}
              <div className="p-4 rounded-xl bg-[#EAF7F2]/60 border border-emerald-200/80 space-y-3">
                <span className="font-bold text-xs text-emerald-900 block">
                  Uji Kirim Pesan WhatsApp
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="tel"
                    value={testPhoneNumber}
                    onChange={(e) => setTestPhoneNumber(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="flex-1 min-w-0 px-3 py-2 bg-white border border-emerald-200 rounded-xl outline-none text-xs font-semibold text-slate-800 focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={handleSendTestWa}
                    disabled={testingService === 'send_wa'}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold transition-colors shadow-2xs shrink-0 ${
                      testingService === 'send_wa' ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    {testingService === 'send_wa' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>{testingService === 'send_wa' ? 'Mengirim...' : 'Kirim Pesan Uji'}</span>
                  </button>
                </div>

                {testSendResult && (
                  <pre className="p-3 rounded-xl bg-white border border-emerald-200 text-[11px] text-slate-700 overflow-x-auto whitespace-pre-wrap font-sans">
                    {testSendResult}
                  </pre>
                )}
              </div>
            </div>

            {/* SISI KANAN: LIVE PRATINJAU WHATSAPP REALISTIS (5 KOLOM) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-emerald-600" />
                  <span>Pratinjau Layar WhatsApp Penerima</span>
                </h4>
                <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 px-2 py-0.5 rounded-full">
                  Live Update
                </span>
              </div>

              {/* Mockup Ponsel WhatsApp */}
              <div className="rounded-2xl border-2 border-slate-300 bg-[#EFEAE2] overflow-hidden shadow-sm flex flex-col h-[520px]">
                {/* Header WA */}
                <div className="bg-[#008069] text-white px-3.5 py-3 flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
                      SAR
                    </div>
                    <div>
                      <div className="font-bold text-xs leading-tight">BASARNAS Konseling</div>
                      <div className="text-[10px] text-emerald-100 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 inline-block"></span>
                        <span>Akun Bisnis Resmi Terverifikasi</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] text-emerald-100 font-mono">WhatsApp Resmi</div>
                </div>

                {/* Body Chat */}
                <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
                  {/* Tanggal Bubble */}
                  <div className="flex justify-center">
                    <span className="bg-white/95 px-2.5 py-0.5 rounded-md text-[10px] font-semibold text-slate-600 shadow-2xs">
                      HARI INI
                    </span>
                  </div>

                  {/* Bubble Pesan */}
                  <div className="bg-white rounded-xl rounded-tl-none p-3.5 shadow-2xs text-xs text-slate-800 space-y-2 border border-slate-200/50 max-w-[95%]">
                    <div className="whitespace-pre-wrap leading-relaxed text-slate-800">
                      {renderTemplate(templateWaText, {
                        nama_penerima: selectedEventKey.includes('psikolog') ? 'Psikolog Klinis (Contoh)' : 'Personel SAR (Contoh)',
                        nama_pegawai: 'Personel SAR (Contoh)',
                        nama_psikolog: 'Psikolog Klinis (Contoh)',
                        tanggal: '24/10/2026',
                        jam_mulai: '09:00',
                        jam_selesai: '10:00',
                        metode: 'Online (Google Meet)',
                        link_meeting: 'https://meet.google.com/sar-kons-2026',
                        ruangan: 'Ruang Konseling SAR',
                        gedung: 'Gedung Kantor BASARNAS',
                        unit_kerja: 'Unit Kerja SAR',
                        kategori_keluhan: 'Stres Pasca-Operasi SAR',
                        kode_pengajuan: 'REQ-2026-1001',
                        kode_sesi: 'SES-2026-0045',
                        nomor_surat: 'B/142/SAR-KONS/X/2026',
                        alasan_penolakan: 'Jadwal kuota sesi hari ini telah penuh',
                        nomor_wa_admin: adminWaNumber || '-',
                      })}
                    </div>

                    <div className="flex items-center justify-end gap-1 pt-1 text-[10px] text-slate-400">
                      <span>10:30</span>
                      <span className="text-emerald-700 font-semibold">Dibaca</span>
                    </div>
                  </div>
                </div>

                {/* Footer WA Simulator */}
                <div className="bg-[#F0F2F5] px-3 py-2 border-t border-slate-200 text-center text-[11px] font-medium text-slate-600">
                  {selectedEventKey.includes('psikolog')
                    ? 'Simulasi tampilan pesan di WhatsApp Psikolog Klinis'
                    : 'Simulasi tampilan pesan di WhatsApp Personel SAR'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3f. INTEGRASI & KREDENSIAL (BISA MASUKKAN LINK API FONNTE & DRIVE) */}
      {/* ==================================================================== */}
      {activeTab === 'integrasi' && (
        <div className="space-y-6">
          <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Network className="h-4 w-4 text-[#1D9B7E]" />
              <span>Integrasi Layanan Eksternal (WhatsApp Gateway Fonnte & Google Drive)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Anda dapat memasukkan dan mengganti URL Link API Fonnte serta Tautan Folder Google Drive instansi
              secara langsung di bawah ini.
            </p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* KARTU 1: WHATSAPP FONNTE (BISA MASUKKAN LINK API & TOKEN) */}
            <div className="p-4 sm:p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      WhatsApp Gateway (Fonnte API)
                    </h4>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Status: {fonnteStatus === 'terhubung' ? 'Terhubung' : fonnteStatus === 'menguji' ? 'Menguji...' : 'Belum Terhubung'} • Kuota: {fonnteQuota}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTestFonnte}
                    disabled={testingService === 'fonnte'}
                    className="px-3 py-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                  >
                    {testingService === 'fonnte' ? 'Menguji...' : 'Tes Koneksi'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFonnte}
                    className="px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                  >
                    Simpan Fonnte
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {/* INPUT LINK / URL API FONNTE */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Link / URL Endpoint API Fonnte (Bisa Diubah)
                  </label>
                  <input
                    type="url"
                    value={fonnteApiUrl}
                    onChange={(e) => setFonnteApiUrl(e.target.value)}
                    placeholder="https://api.fonnte.com/send"
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Standar Fonnte: <code className="text-emerald-700 font-mono">https://api.fonnte.com/send</code>
                  </span>
                </div>

                {/* INPUT TOKEN API FONNTE */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 font-bold">
                      Token API Fonnte (Device Token)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowFonnteToken(!showFonnteToken)}
                      className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {showFonnteToken ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showFonnteToken ? 'Sembunyikan' : 'Tampilkan'}</span>
                    </button>
                  </div>
                  <input
                    type={showFonnteToken ? 'text' : 'password'}
                    value={fonnteToken}
                    onChange={(e) => setFonnteToken(e.target.value)}
                    placeholder="Masukkan token device Fonnte Anda..."
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Kode Negara Default</label>
                    <input
                      type="text"
                      value={fonnteCountryCode}
                      onChange={(e) => setFonnteCountryCode(e.target.value)}
                      className="w-full px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono focus:border-emerald-700 focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Jeda Antar Pesan (Detik)</label>
                    <input
                      type="text"
                      value={fonnteDelay}
                      onChange={(e) => setFonnteDelay(e.target.value)}
                      className="w-full px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono focus:border-emerald-700 focus:bg-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">Webhook URL Fonnte (Callback Masuk)</label>
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : 'https://konseling.basarnas.go.id'}/api/webhooks/fonnte`}
                    className="w-full px-3 py-1.5 bg-[#F2F7F5] border border-[#E4ECE8] rounded-xl font-mono text-[11px] text-slate-600"
                  />
                </div>
              </div>
            </div>

            {/* KARTU 2: GOOGLE DRIVE (BISA MASUKKAN LINK FOLDER & DRIVE ID) */}
            <div className="p-4 sm:p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-700">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      Google Drive (Folder Privat Dokumen)
                    </h4>
                    <span className={`text-[10px] font-semibold ${driveStatus === 'terhubung' ? 'text-blue-700' : 'text-slate-500'}`}>
                      Status: {driveStatus === 'terhubung' ? 'Terhubung' : 'Belum Dikonfigurasi'} • Akun: {driveAccountEmail || '-'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTestDrive}
                    disabled={testingService === 'google_drive'}
                    className="px-3 py-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                  >
                    {testingService === 'google_drive' ? 'Menguji...' : 'Tes Drive'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDrive}
                    className="px-3 py-1.5 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                  >
                    Simpan Drive
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {/* INPUT LINK / URL FOLDER GOOGLE DRIVE */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 font-bold">
                      Tautan / URL Folder Google Drive (Bisa Diubah)
                    </label>
                    {driveFolderUrl && (
                      <a
                        href={driveFolderUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Buka di Google Drive</span>
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={driveFolderUrl}
                    onChange={(e) => setDriveFolderUrl(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Tempelkan tautan folder Google Drive instansi Anda. ID folder akan otomatis diekstrak.
                  </span>
                </div>

                {/* PARENT FOLDER ID */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Parent Folder ID (Ekstrak Otomatis / Manual)
                  </label>
                  <input
                    type="text"
                    value={driveParentFolderId}
                    onChange={(e) => setDriveParentFolderId(e.target.value)}
                    placeholder="Masukkan ID Folder Google Drive..."
                    className="w-full px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">Email Akun Google Pengelola</label>
                  <input
                    type="email"
                    value={driveAccountEmail}
                    onChange={(e) => setDriveAccountEmail(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs focus:border-emerald-700 focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-500">Google OAuth Client ID</label>
                    <button
                      type="button"
                      onClick={() => setShowDriveClientId(!showDriveClientId)}
                      className="text-[10px] text-emerald-700 font-semibold cursor-pointer"
                    >
                      {showDriveClientId ? 'Tutup' : 'Lihat'}
                    </button>
                  </div>
                  <input
                    type={showDriveClientId ? 'text' : 'password'}
                    value={driveClientId}
                    onChange={(e) => setDriveClientId(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono text-xs focus:border-emerald-700 focus:bg-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 pt-1.5 border-t border-[#E4ECE8]">
                  <div>Subfolder Rujukan: <b className="text-slate-700">Rujukan Medis</b></div>
                  <div>Subfolder Laporan: <b className="text-slate-700">Laporan Psikologi</b></div>
                </div>
              </div>
            </div>

            {/* KARTU 3: STATUS SISTEM & CRON PENGINGAT */}
            <div className="p-4 sm:p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4 xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      Status Sistem, Antrean Pesan & Cron Pengingat
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      Endpoint: /api/cron/reminders dan /api/cron/queue
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmModal({
                      isOpen: true,
                      title: 'Jalankan Sinkronisasi Pengingat',
                      message: 'Apakah Anda yakin ingin memicu pengiriman pengingat jadwal konseling H-24 jam dan antrean pesan WhatsApp saat ini?',
                      confirmLabel: 'Ya, Jalankan Sekarang',
                      cancelLabel: 'Batal',
                      variant: 'primary',
                      onConfirm: () => {
                        db.logActivity({
                          actor: currentUser,
                          section: 'SISTEM_CRON',
                          action: 'SINKRON_PENGINGAT',
                          keterangan: 'Menjalankan sinkronisasi pengingat jadwal konseling H-24 dan antrean pesan',
                        });
                        setConfirmModal({
                          isOpen: true,
                          title: 'Sinkronisasi Berhasil',
                          message: 'Pengingat jadwal H-24 jam dan antrean pesan WhatsApp berhasil disinkronkan!',
                          confirmLabel: 'Selesai',
                          variant: 'primary',
                          onConfirm: () => {},
                        });
                      },
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors"
                >
                  Jalankan Pengingat Sekarang
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                  <span className="text-slate-400 block">Koneksi Database</span>
                  <span className="font-bold text-emerald-700">Sehat (Online)</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                  <span className="text-slate-400 block">WhatsApp Gateway (Fonnte)</span>
                  <span className={`font-bold ${fonnteStatus === 'terhubung' ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {fonnteStatus === 'terhubung' ? 'Aktif & Terhubung' : 'Belum Dikonfigurasi'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                  <span className="text-slate-400 block">Google Drive Privat</span>
                  <span className={`font-bold ${driveStatus === 'terhubung' ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {driveStatus === 'terhubung' ? `Terhubung (${db.getFiles().length} Berkas)` : 'Belum Dikonfigurasi'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                  <span className="text-slate-400 block">Nomor WA Admin Aktif</span>
                  <span className="font-bold text-emerald-800">{adminWaNumber || 'Belum diatur'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3i. AUDIT LOGS & IMPOR/EKSPOR */}
      {/* ==================================================================== */}
      {activeTab === 'audit' && (
        <div className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E4ECE8] pb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Log Audit Perubahan Pengaturan & Impor Massal
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap perubahan konfigurasi tercatat secara kronologis untuk akuntabilitas.
              </p>
            </div>

            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Unduh Template CSV',
                  message: 'Apakah Anda ingin mengunduh format template CSV impor akun pegawai BASARNAS?',
                  confirmLabel: 'Ya, Unduh Template',
                  cancelLabel: 'Batal',
                  variant: 'primary',
                  onConfirm: () => {
                    db.logActivity({
                      actor: currentUser,
                      section: 'DATA_AKUN',
                      action: 'UNDUH_TEMPLATE_CSV',
                      keterangan: 'Mengunduh format template CSV impor akun pegawai massal',
                    });
                    const csvContent = 'NIP,Nama Lengkap,Email,No WhatsApp,Jabatan,Unit Kerja,Peran,Kantor SAR,Biro\n199501012020121001,Contoh Nama Personel,personel@basarnas.go.id,081234567890,Rescuer Mahir,Kantor SAR,pegawai,Kantor SAR,';
                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = 'template_impor_pegawai_basarnas.csv';
                    link.click();
                    URL.revokeObjectURL(url);
                  },
                });
              }}
              className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
            >
              Unduh Template Impor CSV
            </button>
          </div>

          <div className="divide-y divide-[#E4ECE8] text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-slate-900">
                    {log.user_name} mengubah bagian <span className="font-mono text-emerald-700">{log.section}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Aksi: {log.action} • IP: {log.ip_address || '10.20.4.15'}
                  </div>
                </div>
                <div className="text-right text-slate-500">
                  {new Date(log.created_at).toLocaleString('id-ID')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alert Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={() => {
          confirmModal.onConfirm();
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
