// ====================================================================
// ADMIN KELOLA AKUN PEGAWAI & PSIKOLOG
// CRUD Pengguna, verifikasi registrasi mandiri, status aktif & reset password
// ====================================================================

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserPlus, CheckCircle2, XCircle, KeyRound, Shield, Edit, Trash2, Camera, Upload, Globe, Check, Loader2, History, Plus, Clock, X, Eye, EyeOff, Lock, RefreshCw, AlertTriangle, Users, MoreHorizontal } from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { UserProfile, UserRole, AccountStatus, EmployeeHistory } from '../../lib/types';
import { db } from '../../lib/storage';
import { hashPassword } from '../../lib/encryption';
import { useApp } from '../../context/AppContext';
import { ConfirmModal } from '../common/ConfirmModal';

const AVATAR_PRESETS = [
  {
    id: 'rescuer_pria',
    label: 'Rescuer (Pria)',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'rescuer_wanita',
    label: 'Rescuer (Wanita)',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'psikolog_klinis',
    label: 'Psikolog Klinis',
    url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'koordinator_admin',
    label: 'Admin SAR',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'dokter_sar',
    label: 'Dokter / Medis',
    url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'komandan_sar',
    label: 'Komandan Operasi',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
  },
];

export const AdminAkun: React.FC = () => {
  const {
    currentUser,
    currentRole,
    currentKantor,
    currentBiro,
    kantors,
    biros,
    selectedKantorFilter,
    triggerNotify,
    refreshProfiles,
  } = useApp();

  const [dataVersion, setDataVersion] = useState(0);
  const profiles = React.useMemo(() => {
    const scoped = db.getScopedProfiles(currentUser, selectedKantorFilter);
    if (currentRole === 'admin_biro') {
      return scoped.filter((p) => p.role === 'pegawai' || p.role === 'psikolog');
    }
    return scoped;
  }, [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, currentRole, selectedKantorFilter, dataVersion]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<UserProfile | null>(null);

  // Delete Confirmation Modal State
  const [accountToDelete, setAccountToDelete] = useState<UserProfile | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Floating Action Menu (...) State per baris
  const [actionMenu, setActionMenu] = useState<{
    profile: UserProfile;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  useEffect(() => {
    if (!actionMenu) return;

    const handleCloseOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-action-menu-trigger]') || target?.closest('[data-action-menu-panel]')) {
        return;
      }
      setActionMenu(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionMenu(null);
    };

    const handleScrollOrResize = () => {
      setActionMenu(null);
    };

    document.addEventListener('mousedown', handleCloseOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleCloseOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [actionMenu]);

  const handleToggleActionMenu = (e: React.MouseEvent<HTMLButtonElement>, profile: UserProfile) => {
    e.stopPropagation();
    if (actionMenu?.profile.id === profile.id) {
      setActionMenu(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 196;
    const estimatedHeight = 195;
    const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const top = openUp ? rect.top - 6 : rect.bottom + 6;

    setActionMenu({ profile, top, left, openUp });
  };

  // Confirm Modal State (Alert Konfirmasi Semua Aktivitas)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'primary' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  // Form State
  const [nip, setNip] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [noWa, setNoWa] = useState('');
  const [role, setRole] = useState<UserRole>('pegawai');
  const [strSip, setStrSip] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [unitKerja, setUnitKerja] = useState('');
  const [pangkatGolongan, setPangkatGolongan] = useState('Penata Muda (III/a)');
  const [jabatan, setJabatan] = useState('Rescuer Mahir');
  const [spesialisasi, setSpesialisasi] = useState('');
  const [statusAkun, setStatusAkun] = useState<AccountStatus>('aktif');
  const [fotoUrl, setFotoUrl] = useState('');
  const [fotoUrlInput, setFotoUrlInput] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password State & Validation Rules
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 5 Aturan Kata Sandi: Min 8, Huruf Besar, Huruf Kecil, Angka, Simbol
  const passwordRules = [
    {
      id: 'length',
      label: 'Minimal 8 karakter',
      valid: password.length >= 8,
    },
    {
      id: 'uppercase',
      label: 'Huruf besar (A-Z)',
      valid: /[A-Z]/.test(password),
    },
    {
      id: 'lowercase',
      label: 'Huruf kecil (a-z)',
      valid: /[a-z]/.test(password),
    },
    {
      id: 'number',
      label: 'Angka (0-9)',
      valid: /[0-9]/.test(password),
    },
    {
      id: 'symbol',
      label: 'Simbol khusus (@#$%^&* dll)',
      valid: /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(password),
    },
  ];

  const validCount = passwordRules.filter((r) => r.valid).length;
  const isPasswordFullyValid = validCount === 5;

  const generateStrongPassword = () => {
    const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lowers = 'abcdefghijkmnpqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '!@#$%&*';
    const pick = (str: string) => str[Math.floor(Math.random() * str.length)];
    // Ensure all 5 criteria are met
    const chars = [
      pick(uppers),
      pick(uppers),
      pick(lowers),
      pick(lowers),
      pick(numbers),
      pick(numbers),
      pick(symbols),
      pick(symbols),
      pick(numbers),
      pick(lowers),
    ];
    // Shuffle
    const generated = chars.sort(() => Math.random() - 0.5).join('');
    setPassword(generated);
  };

  // State Riwayat Pegawai
  const [selectedEmployeeForHistory, setSelectedEmployeeForHistory] = useState<UserProfile | null>(null);
  const [employeeHistories, setEmployeeHistories] = useState<EmployeeHistory[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isHistoryFormOpen, setIsHistoryFormOpen] = useState(false);
  const [editingHistory, setEditingHistory] = useState<EmployeeHistory | null>(null);

  // Form State Riwayat Baru/Edit
  const [historyJenis, setHistoryJenis] = useState('Operasi SAR Khusus');
  const [historyJudul, setHistoryJudul] = useState('');
  const [historyTanggal, setHistoryTanggal] = useState(() => new Date().toISOString().split('T')[0]);
  const [historyKeterangan, setHistoryKeterangan] = useState('');

  // Kompresi foto lokal
  const compressImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxWidth = 512;
          const maxHeight = 512;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        };
        img.onerror = () => reject(new Error('Gagal memuat gambar'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Gagal membaca berkas'));
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setConfirmModal({
        isOpen: true,
        title: 'Format Berkas Tidak Sesuai',
        message: 'Pilih berkas gambar dengan format JPG, PNG, atau WebP.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }
    try {
      setIsUploadingPhoto(true);
      const compressed = await compressImageFile(file);
      setFotoUrl(compressed);
    } catch {
      setConfirmModal({
        isOpen: true,
        title: 'Gagal Memproses Foto',
        message: 'Gagal memproses gambar foto. Pastikan format berkas valid.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const refreshData = () => {
    setDataVersion((v) => v + 1);
  };

  const handleOpenAdd = () => {
    setEditingProfile(null);
    setNip(`199${Math.floor(100000000000000 + Math.random() * 900000000000000)}`);
    setNamaLengkap('');
    setEmail('');
    setNoWa('08');
    setRole('pegawai');
    setStrSip('');
    setJenisKelamin('Laki-laki');
    const defaultUnit = currentBiro && currentKantor
      ? `${currentKantor.nama} - ${currentBiro.nama}`
      : currentKantor
      ? currentKantor.nama
      : '';
    setUnitKerja(defaultUnit);
    setPangkatGolongan('Penata Muda (III/a)');
    setJabatan('Rescuer Mahir');
    setSpesialisasi('');
    setStatusAkun('aktif');
    setFotoUrl('');
    setFotoUrlInput('');
    setPassword('');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: UserProfile) => {
    if (!db.canManageTargetUser(currentUser, p)) {
      setConfirmModal({
        isOpen: true,
        title: 'Akses Ditolak',
        message: 'Anda tidak berwenang mengubah akun di luar kantor atau biro wewenang Anda.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }
    setEditingProfile(p);
    setNip(p.nip);
    setNamaLengkap(p.nama_lengkap);
    setEmail(p.email);
    setNoWa(p.no_wa);
    setRole(p.role);
    setStrSip(p.str_sip || '');
    setJenisKelamin(p.jenis_kelamin || 'Laki-laki');
    setUnitKerja(p.unit_kerja);
    setPangkatGolongan(p.pangkat_golongan);
    setJabatan(p.jabatan);
    setSpesialisasi(p.spesialisasi || '');
    setStatusAkun(p.status_akun);
    setFotoUrl(p.foto_url || '');
    setFotoUrlInput('');
    setPassword('');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap || !email || !nip) {
      setConfirmModal({
        isOpen: true,
        title: 'Data Belum Lengkap',
        message: 'Harap lengkapi nama lengkap, alamat email resmi, dan NIP personel.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const cleanNip = nip.trim();
    if (!/^\d+$/.test(cleanNip) || cleanNip.length < 9 || cleanNip.length > 18) {
      setConfirmModal({
        isOpen: true,
        title: 'Format NIP Tidak Valid',
        message: 'NIP harus berupa angka dengan batas maksimal 18 digit (minimal 9 digit).',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    // Validasi Psikolog: SIPP / STR Wajib diisi karena menjadi ID Login Psikolog
    if (role === 'psikolog' && !strSip.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Nomor SIPP / STR Wajib',
        message: 'Untuk akun Psikolog, Nomor SIPP / STR wajib diisi karena digunakan sebagai kredensial login utama psikolog.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    // Validasi Password: Wajib untuk akun baru, atau jika diisi saat edit
    if (!editingProfile) {
      if (!password) {
        setConfirmModal({
          isOpen: true,
          title: 'Kata Sandi Wajib',
          message: 'Harap masukkan kata sandi awal untuk akun baru.',
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
        return;
      }
      if (!isPasswordFullyValid) {
        setConfirmModal({
          isOpen: true,
          title: 'Format Kata Sandi Lemah',
          message: 'Kata sandi harus memenuhi semua 5 syarat: minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol khusus.',
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
        return;
      }
    } else if (password) {
      if (!isPasswordFullyValid) {
        setConfirmModal({
          isOpen: true,
          title: 'Format Kata Sandi Lemah',
          message: 'Kata sandi baru harus memenuhi semua 5 syarat: minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol khusus.',
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
        return;
      }
    }

    // Batasan wewenang berjenjang: Admin Biro hanya dapat membuat Pegawai dan Psikolog
    if (currentRole === 'admin_biro') {
      if (role !== 'pegawai' && role !== 'psikolog') {
        setConfirmModal({
          isOpen: true,
          title: 'Kewenangan Terbatas',
          message: 'Kewenangan Terbatas: Admin Biro hanya boleh membuat dan mengelola akun Pegawai dan Psikolog.',
          confirmLabel: 'Mengerti',
          variant: 'warning',
          onConfirm: () => {},
        });
        return;
      }
    }

    const assignedKantorId = currentRole === 'admin_biro'
      ? (currentUser?.kantor_id || null)
      : (editingProfile?.kantor_id !== undefined ? editingProfile.kantor_id : (currentUser?.kantor_id || null));

    const assignedBiroId = currentRole === 'admin_biro'
      ? (currentUser?.biro_id || null)
      : (editingProfile?.biro_id !== undefined ? editingProfile.biro_id : (currentUser?.biro_id || null));

    const hashedPassword = password ? await hashPassword(password) : undefined;

    // Konfirmasi sebelum menyimpan perubahan atau akun baru
    const confirmMessage = editingProfile
      ? `Apakah Anda yakin ingin menyimpan perubahan data akun "${namaLengkap}"?`
      : `Apakah Anda yakin ingin menambahkan akun baru "${namaLengkap}"?`;

    setConfirmModal({
      isOpen: true,
      title: editingProfile ? 'Simpan Perubahan Akun' : 'Tambah Akun Baru',
      message: confirmMessage,
      confirmLabel: 'Ya, Simpan',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const payload: UserProfile = {
          ...(editingProfile || {
            id: `user_${Date.now()}`,
            custom_data: {},
            preferensi_tampilan: {
              tema: 'terang',
              kurangi_animasi: false,
              kepadatan: 'nyaman',
              baris_per_halaman: 10,
              format_tanggal: 'DD/MM/YYYY',
              format_jam: '24',
              zona_waktu: 'Asia/Jakarta',
              awal_pekan: 1,
              pintasan_keyboard: true,
            },
            created_at: new Date().toISOString(),
          }),
          nip,
          nama_lengkap: namaLengkap,
          email,
          no_wa: noWa,
          no_wa_terverifikasi: true,
          role,
          unit_kerja: unitKerja,
          pangkat_golongan: pangkatGolongan,
          jabatan,
          spesialisasi: role === 'psikolog' ? spesialisasi : undefined,
          str_sip: role === 'psikolog' ? strSip.trim() : undefined,
          jenis_kelamin: jenisKelamin,
          status_akun: statusAkun,
          foto_url: fotoUrl || undefined,
          kantor_id: assignedKantorId,
          biro_id: assignedBiroId,
          ...(hashedPassword ? { password: '', password_hash: hashedPassword } : {}),
          updated_at: new Date().toISOString(),
        };

        db.saveProfile(payload);
        db.logActivity({
          actor: currentUser,
          section: 'AKUN_PENGGUNA',
          action: editingProfile ? 'UBAH_PENGGUNA' : 'TAMBAH_PENGGUNA',
          keterangan: editingProfile
            ? `Memperbarui akun pengguna "${payload.nama_lengkap}" (NIP: ${payload.nip}, Role: ${payload.role.toUpperCase()})`
            : `Menambahkan akun pengguna baru "${payload.nama_lengkap}" (NIP: ${payload.nip}, Role: ${payload.role.toUpperCase()})`,
          new_value: { id: payload.id, nama: payload.nama_lengkap, nip: payload.nip, role: payload.role },
        });
        refreshProfiles();
        setIsModalOpen(false);
        refreshData();
      },
    });
  };

  const handleApproveRegistration = (p: UserProfile) => {
    if (!db.canManageTargetUser(currentUser, p)) {
      setConfirmModal({
        isOpen: true,
        title: 'Akses Ditolak',
        message: 'Anda tidak berwenang menyetujui akun di luar biro atau kantor Anda.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Setujui Registrasi Akun',
      message: `Apakah Anda yakin ingin menyetujui akun "${p.nama_lengkap}"? Akun akan diaktifkan dan notifikasi WhatsApp resmi akan otomatis dikirimkan.`,
      confirmLabel: 'Ya, Setujui Akun',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        p.status_akun = 'aktif';
        db.saveProfile(p);
        db.logActivity({
          actor: currentUser,
          section: 'AKUN_PENGGUNA',
          action: 'SETUJUI_REGISTRASI',
          keterangan: `Menyetujui pendaftaran dan mengaktifkan akun "${p.nama_lengkap}" (NIP: ${p.nip}, Role: ${p.role.toUpperCase()})`,
          new_value: { id: p.id, nama: p.nama_lengkap, nip: p.nip, status_akun: 'aktif' },
        });
        refreshProfiles();
        refreshData();

        triggerNotify(
          'akun_disetujui',
          {
            nama_pegawai: p.nama_lengkap,
            nama_aplikasi: 'SIPENA',
          },
          [{ userId: p.id, role: p.role, phone: p.no_wa }]
        ).catch(() => {});
      },
    });
  };

  const handleResetPassword = async (p: UserProfile) => {
    if (!db.canManageTargetUser(currentUser, p)) {
      setConfirmModal({
        isOpen: true,
        title: 'Akses Ditolak',
        message: 'Anda tidak berwenang mereset kata sandi akun di luar biro atau kantor Anda.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const hashedResetPassword = await hashPassword('Basarnas#2026');

    setConfirmModal({
      isOpen: true,
      title: 'Reset Kata Sandi Akun',
      message: `Apakah Anda yakin ingin mereset kata sandi untuk "${p.nama_lengkap}"? Kata sandi sementara disetel ke "Basarnas#2026" dan pengguna wajib mengganti sandi saat login berikutnya.`,
      confirmLabel: 'Ya, Reset Sandi',
      cancelLabel: 'Batal',
      variant: 'warning',
      onConfirm: () => {
        p.wajib_ganti_password = true;
        p.password = '';
        p.password_hash = hashedResetPassword;
        db.saveProfile(p);
        db.logActivity({
          actor: currentUser,
          section: 'AKUN_PENGGUNA',
          action: 'RESET_PASSWORD',
          keterangan: `Mereset kata sandi akun "${p.nama_lengkap}" (NIP: ${p.nip}) ke sandi default aman`,
          new_value: { id: p.id, nama: p.nama_lengkap, nip: p.nip },
        });
        refreshProfiles();
        refreshData();
      },
    });
  };

  // Handlers Hapus Akun dengan Konfirmasi Alert
  const handleOpenDelete = (p: UserProfile) => {
    if (currentUser && currentUser.id === p.id) {
      setConfirmModal({
        isOpen: true,
        title: 'Tindakan Dilarang',
        message: 'Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }
    if (!db.canManageTargetUser(currentUser, p)) {
      setConfirmModal({
        isOpen: true,
        title: 'Akses Ditolak',
        message: 'Anda tidak berwenang menghapus akun di luar wilayah wewenang biro atau kantor Anda.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }
    setAccountToDelete(p);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!accountToDelete) return;
    const targetName = accountToDelete.nama_lengkap;
    const targetId = accountToDelete.id;
    const targetNip = accountToDelete.nip;
    const targetRole = accountToDelete.role;

    db.deleteProfile(targetId);
    db.logActivity({
      actor: currentUser,
      section: 'AKUN_PENGGUNA',
      action: 'HAPUS_PENGGUNA',
      keterangan: `Menghapus akun pengguna "${targetName}" (NIP: ${targetNip}, Role: ${targetRole.toUpperCase()}) secara permanen`,
      new_value: { id: targetId, nama: targetName, nip: targetNip, role: targetRole },
    });
    refreshProfiles();
    refreshData();
    setIsDeleteModalOpen(false);
    setAccountToDelete(null);
  };

  // Handlers Riwayat Pegawai
  const handleOpenHistoryModal = (p: UserProfile) => {
    setSelectedEmployeeForHistory(p);
    setEmployeeHistories(db.getEmployeeHistories(p.id));
    setIsHistoryModalOpen(true);
    setIsHistoryFormOpen(false);
    setEditingHistory(null);
  };

  const handleOpenAddHistory = () => {
    setEditingHistory(null);
    setHistoryJenis('Operasi SAR Khusus');
    setHistoryJudul('');
    setHistoryTanggal(new Date().toISOString().split('T')[0]);
    setHistoryKeterangan('');
    setIsHistoryFormOpen(true);
  };

  const handleOpenEditHistory = (h: EmployeeHistory) => {
    setEditingHistory(h);
    setHistoryJenis(h.jenis_riwayat);
    setHistoryJudul(h.judul);
    setHistoryTanggal(h.tanggal_kejadian);
    setHistoryKeterangan(h.keterangan);
    setIsHistoryFormOpen(true);
  };

  const handleSaveHistory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeForHistory) return;
    if (!historyJudul.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Formulir Belum Lengkap',
        message: 'Judul riwayat tidak boleh kosong.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const confirmHistMsg = editingHistory
      ? `Apakah Anda yakin ingin menyimpan perubahan riwayat ini?`
      : `Apakah Anda yakin ingin menambahkan riwayat baru ini?`;

    setConfirmModal({
      isOpen: true,
      title: editingHistory ? 'Simpan Riwayat Pegawai' : 'Tambah Riwayat Pegawai',
      message: confirmHistMsg,
      confirmLabel: 'Ya, Simpan',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const payload: EmployeeHistory = {
          id: editingHistory ? editingHistory.id : `hist_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          pegawai_id: selectedEmployeeForHistory.id,
          jenis_riwayat: historyJenis,
          judul: historyJudul.trim(),
          tanggal_kejadian: historyTanggal,
          keterangan: historyKeterangan.trim(),
          tercatat_oleh: 'Administrator SAR',
          created_at: editingHistory ? editingHistory.created_at : new Date().toISOString(),
        };

        db.saveEmployeeHistory(payload);
        db.logActivity({
          actor: currentUser,
          section: 'RIWAYAT_PEGAWAI',
          action: editingHistory ? 'UBAH_RIWAYAT' : 'TAMBAH_RIWAYAT',
          keterangan: editingHistory
            ? `Memperbarui riwayat ${payload.jenis_riwayat} "${payload.judul}" untuk ${selectedEmployeeForHistory.nama_lengkap}`
            : `Menambahkan riwayat ${payload.jenis_riwayat} baru "${payload.judul}" untuk ${selectedEmployeeForHistory.nama_lengkap}`,
          new_value: { id: payload.id, pegawai: selectedEmployeeForHistory.nama_lengkap, jenis: payload.jenis_riwayat, judul: payload.judul },
        });
        setEmployeeHistories(db.getEmployeeHistories(selectedEmployeeForHistory.id));
        setIsHistoryFormOpen(false);
        setEditingHistory(null);
      },
    });
  };

  const handleDeleteHistory = (h: EmployeeHistory) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Riwayat Pegawai',
      message: `Apakah Anda yakin ingin menghapus riwayat "${h.judul}" secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
      confirmLabel: 'Ya, Hapus Riwayat',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        db.deleteEmployeeHistory(h.id);
        db.logActivity({
          actor: currentUser,
          section: 'RIWAYAT_PEGAWAI',
          action: 'HAPUS_RIWAYAT',
          keterangan: `Menghapus riwayat "${h.judul}" (${h.jenis_riwayat}) milik ${selectedEmployeeForHistory?.nama_lengkap || 'Pegawai'}`,
          new_value: { id: h.id, judul: h.judul, jenis: h.jenis_riwayat },
        });
        if (selectedEmployeeForHistory) {
          setEmployeeHistories(db.getEmployeeHistories(selectedEmployeeForHistory.id));
        }
      },
    });
  };

  const columns: ColumnDef<UserProfile>[] = [
    {
      key: 'nama_lengkap',
      header: 'PERSONEL & IDENTITAS',
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-2.5 py-0.5">
          {p.foto_url ? (
            <img
              src={p.foto_url}
              alt={p.nama_lengkap}
              className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs ring-1 ring-teal-200 shrink-0">
              {p.nama_lengkap ? p.nama_lengkap.charAt(0) : 'U'}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-bold text-slate-900 leading-snug truncate max-w-[200px]">{p.nama_lengkap}</div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono mt-0.5">
              <span>{p.nip}</span>
              <span className="text-slate-300">·</span>
              <span className={`font-semibold capitalize ${
                p.role === 'admin' || p.role === 'super_admin' ? 'text-purple-700' : p.role === 'psikolog' ? 'text-indigo-700' : 'text-emerald-700'
              }`}>{p.role.replace('_', ' ')}</span>
            </div>
            {p.role === 'psikolog' && p.str_sip && (
              <div className="text-[10px] text-indigo-600 font-mono mt-0.5">SIP: {p.str_sip}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'jabatan',
      header: 'JABATAN & PANGKAT',
      sortable: true,
      render: (p) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-800 truncate max-w-[180px]">{p.jabatan || '-'}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{p.pangkat_golongan || '-'}</div>
        </div>
      ),
    },
    {
      key: 'unit_kerja',
      header: 'UNIT & WILAYAH KERJA',
      sortable: true,
      render: (p) => (
        <div className="min-w-0">
          <div className="text-xs text-slate-800 font-medium truncate max-w-[200px]">{p.unit_kerja || '-'}</div>
        </div>
      ),
    },
    {
      key: 'no_wa',
      header: 'KONTAK',
      render: (p) => (
        <div className="text-xs font-mono">
          <div className="text-slate-800 font-semibold">{p.no_wa || '-'}</div>
          <div className="text-[11px] text-slate-500 font-sans truncate max-w-[160px]">{p.email || '-'}</div>
        </div>
      ),
    },
    {
      key: 'status_akun',
      header: 'STATUS',
      sortable: true,
      render: (p) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
            p.status_akun === 'aktif'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : p.status_akun === 'menunggu_persetujuan'
              ? 'bg-amber-50 text-amber-800 border border-amber-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {p.status_akun.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'center',
      className: 'text-center w-24',
      render: (p) => {
        const isMenuOpen = actionMenu?.profile.id === p.id;
        return (
          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
            {p.status_akun === 'menunggu_persetujuan' && (
              <button
                type="button"
                onClick={() => handleApproveRegistration(p)}
                className="inline-flex items-center gap-1 bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold px-2.5 py-1.5 rounded-xl shadow-2xs transition-colors cursor-pointer"
                title="Setujui Registrasi"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Setujui</span>
              </button>
            )}

            <button
              type="button"
              data-action-menu-trigger="true"
              onClick={(e) => handleToggleActionMenu(e, p)}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label={`Menu aksi untuk ${p.nama_lengkap}`}
              className={`inline-flex items-center justify-center h-8 w-8 rounded-xl border transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-[#EFF8F4] border-emerald-400 text-emerald-800'
                  : 'bg-white hover:bg-[#EFF8F4] border-[#E4ECE8] text-slate-600 hover:text-emerald-800'
              }`}
              title="Menu Aksi"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Kelola Akun Pegawai & Psikolog
            </h2>
            {currentKantor && (
              <span className="text-[11px] font-bold bg-[#EAF7F2] text-emerald-800 px-2.5 py-0.5 rounded-lg border border-emerald-200/80">
                {currentKantor.nama} {currentBiro ? `• ${currentBiro.nama}` : ''}
              </span>
            )}
            {currentRole === 'super_admin' && (
              <span className="text-[11px] font-bold bg-purple-50 text-purple-800 px-2.5 py-0.5 rounded-lg border border-purple-200/80">
                Super Admin (Semua Kantor)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentRole === 'admin_biro'
              ? `Manajemen personel dan psikolog terdaftar khusus untuk ${currentBiro?.nama || 'Biro Anda'}.`
              : 'Manajemen kredensial, verifikasi permohonan registrasi, dan pengaturan peran pengguna.'}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold shadow-2xs cursor-pointer transition-colors"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Akun Baru</span>
        </button>
      </div>

      {/* Banner Notifikasi Pendaftaran Mandiri Pegawai yang Menunggu Persetujuan */}
      {profiles.filter((p) => p.status_akun === 'menunggu_persetujuan').length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-200 text-amber-900 font-bold shrink-0 text-sm">
              {profiles.filter((p) => p.status_akun === 'menunggu_persetujuan').length}
            </span>
            <div>
              <span className="font-bold block text-sm text-amber-950">
                Permohonan Registrasi Pegawai Menunggu Persetujuan
              </span>
              <span className="text-amber-800 text-xs">
                Terdapat {profiles.filter((p) => p.status_akun === 'menunggu_persetujuan').length} personel/pegawai yang mendaftar mandiri. Tinjau kelengkapan identitas dan klik tombol &quot;Setujui&quot; pada tabel untuk mengaktifkan akun.
              </span>
            </div>
          </div>
        </div>
      )}

      {profiles.length === 0 ? (
        <div className="p-8 sm:p-12 text-center bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-3">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-[#F2F7F5] border border-[#E4ECE8] flex items-center justify-center text-emerald-700">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Belum Ada Pegawai Terdaftar di {currentBiro?.nama || currentKantor?.nama || (selectedKantorFilter && selectedKantorFilter !== 'semua' ? db.getKantors().find(k => k.id === selectedKantorFilter)?.nama : 'Wilayah Kerja Ini')}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
              Pada daerah kerja dan unit kerja ini belum ada personel yang mendaftar mandiri atau didaftarkan. Personel dapat mendaftar mandiri via halaman pendaftaran atau Anda dapat menambahkannya sekarang.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold shadow-2xs cursor-pointer transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tambah Akun Pegawai Sekarang</span>
            </button>
          </div>
        </div>
      ) : (
        <DataTable
          data={profiles}
          columns={columns}
          searchPlaceholder="Cari nama, NIP, email, atau unit..."
          searchKeys={['nama_lengkap', 'nip', 'email', 'unit_kerja']}
          filters={[
            {
              key: 'role',
              label: 'Peran',
              options: [
                { label: 'Super Admin', value: 'super_admin' },
                { label: 'Admin Kantor', value: 'admin_kantor' },
                { label: 'Admin Biro', value: 'admin_biro' },
                { label: 'Psikolog', value: 'psikolog' },
                { label: 'Pegawai', value: 'pegawai' },
              ],
            },
            {
              key: 'status_akun',
              label: 'Status',
              options: [
                { label: 'Aktif', value: 'aktif' },
                { label: 'Menunggu Persetujuan', value: 'menunggu_persetujuan' },
                { label: 'Dinonaktifkan', value: 'dinonaktifkan' },
              ],
            },
          ]}
        />
      )}

      {/* MODAL TAMBAH / EDIT AKUN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D2B24]/50">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
              <h3 className="text-sm font-bold text-slate-900">
                {editingProfile ? 'Edit Akun Pegawai / Psikolog' : 'Tambah Akun Baru'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs sm:text-sm">
              {/* Bagian Foto Profil / Avatar Personel */}
              <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Foto Profil / Avatar Personel
                  </label>
                  {fotoUrl && (
                    <button
                      type="button"
                      onClick={() => setFotoUrl('')}
                      className="text-[11px] text-rose-600 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Hapus Foto & Pakai Inisial</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl overflow-hidden bg-white border-2 border-emerald-300 shadow-xs shrink-0 flex items-center justify-center ring-2 ring-emerald-100">
                    {fotoUrl ? (
                      <img src={fotoUrl} alt="Pratinjau" className="h-full w-full object-cover" />
                    ) : (
                      <div className="text-emerald-800 font-extrabold text-2xl">
                        {namaLengkap ? namaLengkap.charAt(0) : '?'}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="admin-account-photo-upload"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition-colors ${
                          isUploadingPhoto ? 'opacity-60 pointer-events-none' : ''
                        }`}
                      >
                        {isUploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 text-[#1D9B7E]" />}
                        <span>{isUploadingPhoto ? 'Mengompresi...' : 'Unggah File Foto'}</span>
                      </label>
                      <input
                        id="admin-account-photo-upload"
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />

                      <div className="flex items-center gap-1.5 flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px]">
                        <input
                          type="url"
                          placeholder="Atau tempel URL gambar..."
                          value={fotoUrlInput}
                          onChange={(e) => setFotoUrlInput(e.target.value)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-[#E4ECE8] rounded-xl text-xs font-mono outline-none focus:border-[#1D9B7E]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (fotoUrlInput.trim()) {
                              setFotoUrl(fotoUrlInput.trim());
                              setFotoUrlInput('');
                            }
                          }}
                          className="px-2.5 py-1.5 bg-[#1D9B7E] text-white rounded-xl text-xs font-semibold hover:bg-[#157D65] cursor-pointer transition-colors shrink-0"
                        >
                          Terapkan
                        </button>
                      </div>
                    </div>

                    {/* Quick Avatar Presets */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                      <span className="text-[10px] text-slate-400 font-medium shrink-0">Avatar Karakter:</span>
                      {AVATAR_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setFotoUrl(p.url)}
                          title={p.label}
                          className={`h-8 w-8 rounded-lg overflow-hidden border shrink-0 hover:scale-105 transition-all cursor-pointer ${
                            fotoUrl === p.url ? 'ring-2 ring-[#1D9B7E] border-[#1D9B7E]' : 'border-[#E4ECE8] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      NIP (Maks. 18 Digit)
                    </label>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">{nip.length}/18</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    value={nip}
                    onChange={(e) => setNip(e.target.value.replace(/\D/g, '').slice(0, 18))}
                    placeholder="Maksimal 18 digit angka"
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl font-mono tabular-nums outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peran (Role)
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none text-xs font-semibold focus:border-emerald-700 focus:bg-white transition-colors"
                  >
                    <option value="pegawai">Pegawai / Personel SAR</option>
                    <option value="psikolog">Psikolog Klinis</option>
                    {currentRole === 'super_admin' && (
                      <option value="admin">Administrator Sistem</option>
                    )}
                  </select>
                </div>
              </div>

              {/* KHUSUS PSIKOLOG: SIPP / STR SEBAGAI IDENTITAS LOGIN UTAMA */}
              {role === 'psikolog' && (
                <div className="p-3.5 bg-indigo-50/90 border-2 border-indigo-300 rounded-2xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-indigo-700" />
                      <span>Nomor SIPP / STR (ID Login Resmi Psikolog)</span>
                    </label>
                    <span className="text-[10px] bg-indigo-600 text-white font-semibold px-2 py-0.5 rounded-md">
                      Kredensial Login
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="Contoh: 1234/SIP-PSIKOLOG/DKI/2020"
                    value={strSip}
                    onChange={(e) => setStrSip(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 bg-white border border-indigo-400 rounded-xl outline-none font-mono text-xs font-bold text-indigo-950 focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  />
                  <p className="text-[11px] text-indigo-800 leading-tight">
                    * <b>Penting:</b> Psikolog tidak dapat registrasi mandiri. Psikolog hanya didaftarkan oleh Admin dan wajib masuk ke sistem menggunakan nomor SIPP / STR ini.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap beserta Gelar
                </label>
                <input
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Kedinasan / Aktif
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={noWa}
                    onChange={(e) => setNoWa(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan / Posisi
                  </label>
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={jenisKelamin}
                    onChange={(e) => setJenisKelamin(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none font-medium focus:border-emerald-700 focus:bg-white transition-colors"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit Kerja
                  </label>
                  <input
                    type="text"
                    value={unitKerja}
                    onChange={(e) => setUnitKerja(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pangkat / Golongan
                  </label>
                  <input
                    type="text"
                    value={pangkatGolongan}
                    onChange={(e) => setPangkatGolongan(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {role === 'psikolog' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spesialisasi Psikologis
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Trauma SAR, PTSD, Resiliensi"
                    value={spesialisasi}
                    onChange={(e) => setSpesialisasi(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
              )}

              {/* Input Kata Sandi dengan Animasi & Validasi 5 Syarat */}
              <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Lock className="h-4 w-4 text-[#1D9B7E]" />
                    <label className="text-xs font-bold text-slate-800">
                      Kata Sandi Akun
                    </label>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                      editingProfile ? 'bg-[#F2F7F5] text-slate-600 border border-[#E4ECE8]' : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                    }`}>
                      {editingProfile ? 'Opsional saat ubah' : 'Wajib Diisi'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={generateStrongPassword}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-900 bg-white hover:bg-[#EAF7F2] px-2.5 py-1 rounded-lg border border-emerald-200 shadow-2xs transition-all cursor-pointer"
                    title="Generate otomatis kata sandi yang memenuhi seluruh kriteria"
                  >
                    <RefreshCw className="h-3 w-3 text-[#1D9B7E]" />
                    <span>Buat Password Aman</span>
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingProfile ? 'Biarkan kosong bila tidak ingin mengubah kata sandi...' : 'Masukkan kata sandi baru...'}
                    required={!editingProfile}
                    className={`w-full pl-9 pr-10 py-2 text-xs rounded-xl outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 font-mono transition-colors ${
                      password
                        ? isPasswordFullyValid
                          ? 'bg-[#EAF7F2]/60 border-2 border-[#1D9B7E] ring-2 ring-emerald-100 text-slate-800'
                          : 'bg-white border-2 border-amber-300 ring-1 ring-amber-100 text-slate-800'
                        : 'bg-white border border-[#E4ECE8] text-slate-800'
                    }`}
                  />
                  <div className="absolute left-3 top-2.5 text-slate-400">
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {/* Progress bar kekuatan sandi */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 font-medium">Kekuatan Sandi:</span>
                    <span className={`font-bold transition-all duration-300 ${
                      validCount === 0 ? 'text-slate-400' :
                      validCount <= 2 ? 'text-rose-600' :
                      validCount <= 4 ? 'text-amber-600' :
                      'text-emerald-600 flex items-center gap-1'
                    }`}>
                      {validCount === 0 && 'Belum diisi'}
                      {validCount > 0 && validCount <= 2 && 'Lemah'}
                      {validCount > 2 && validCount <= 4 && 'Sedang'}
                      {validCount === 5 && (
                        <>
                          <span>Sangat Kuat</span>
                          <CheckCircle2 className="h-3 w-3 text-emerald-700" />
                        </>
                      )}
                      <span className="text-slate-400 font-normal ml-1">({validCount}/5 kriteria)</span>
                    </span>
                  </div>

                  {/* Bar */}
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ease-out rounded-full ${
                        validCount === 0 ? 'w-0' :
                        validCount === 1 ? 'w-1/5 bg-rose-500' :
                        validCount === 2 ? 'w-2/5 bg-rose-500' :
                        validCount === 3 ? 'w-3/5 bg-amber-500' :
                        validCount === 4 ? 'w-4/5 bg-blue-500' :
                        'w-full bg-emerald-500 shadow-sm shadow-emerald-400'
                      }`}
                    />
                  </div>
                </div>

                {/* Checklist 5 Syarat dengan Animasi Memenuhi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {passwordRules.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] border transition-all duration-300 ${
                        r.valid
                          ? 'bg-emerald-50/90 border-emerald-300 text-emerald-800 font-semibold shadow-2xs scale-[1.02] ring-1 ring-emerald-200/60'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      <span
                        className={`flex items-center justify-center h-4 w-4 rounded-full text-[10px] shrink-0 transition-all duration-300 ${
                          r.valid
                            ? 'bg-emerald-600 text-white scale-110 shadow-2xs rotate-0'
                            : 'bg-slate-200 text-slate-400 -rotate-45'
                        }`}
                      >
                        {r.valid ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : '•'}
                      </span>
                      <span className="truncate">{r.label}</span>
                    </div>
                  ))}
                </div>

                {/* Animasi Sukses Penuh Saat Memenuhi Semua Syarat */}
                {isPasswordFullyValid && (
                  <div className="flex items-center gap-2.5 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                    <div className="text-xs">
                      <p className="font-semibold leading-tight">Kata sandi memenuhi seluruh kriteria keamanan</p>
                      <p className="text-[11px] text-emerald-700">Minimal 8 karakter, huruf besar & kecil, angka, dan simbol.</p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Akun
                </label>
                <select
                  value={statusAkun}
                  onChange={(e) => setStatusAkun(e.target.value as AccountStatus)}
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                >
                  <option value="aktif">Aktif</option>
                  <option value="menunggu_persetujuan">Menunggu Persetujuan</option>
                  <option value="dinonaktifkan">Dinonaktifkan</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL KELOLA RIWAYAT PEGAWAI */}
      {/* ==================================================================== */}
      {isHistoryModalOpen && selectedEmployeeForHistory && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0D2B24]/50 overscroll-contain">
          <div className="w-full max-w-4xl max-h-[92dvh] bg-white rounded-2xl shadow-xl border border-[#E4ECE8] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#F7FBF9] border-b border-[#E4ECE8] flex flex-col sm:flex-row sm:items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3.5">
                {selectedEmployeeForHistory.foto_url ? (
                  <img
                    src={selectedEmployeeForHistory.foto_url}
                    alt={selectedEmployeeForHistory.nama_lengkap}
                    className="h-12 w-12 rounded-xl object-cover ring-2 ring-emerald-300 shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-xl bg-[#EAF7F2] text-emerald-800 border border-emerald-200 font-extrabold flex items-center justify-center text-base shrink-0">
                    {selectedEmployeeForHistory.nama_lengkap?.charAt(0) || 'P'}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      Riwayat Personel: {selectedEmployeeForHistory.nama_lengkap}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#EAF7F2] text-emerald-800 border border-emerald-200/80">
                      {employeeHistories.length} Catatan
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    NIP: <span className="font-mono text-slate-700 font-semibold">{selectedEmployeeForHistory.nip}</span> • {selectedEmployeeForHistory.jabatan} • {selectedEmployeeForHistory.unit_kerja}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isHistoryFormOpen && (
                  <button
                    type="button"
                    onClick={handleOpenAddHistory}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold uppercase shadow-2xs transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>+ Tambah Riwayat</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Form Tambah/Ubah Riwayat */}
              {isHistoryFormOpen && (
                <form
                  onSubmit={handleSaveHistory}
                  className="p-4 sm:p-5 rounded-2xl border border-[#E4ECE8] bg-[#F7FBF9] space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-[#E4ECE8] pb-2.5">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <History className="h-4 w-4 text-[#1D9B7E]" />
                      <span>{editingHistory ? 'Ubah Riwayat Personel' : 'Tambah Riwayat Baru'}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setIsHistoryFormOpen(false);
                        setEditingHistory(null);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      Tutup Form
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jenis Riwayat / Kategori
                      </label>
                      <select
                        value={historyJenis}
                        onChange={(e) => setHistoryJenis(e.target.value)}
                        className="w-full h-10 px-3 bg-white border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 cursor-pointer"
                      >
                        <option value="Operasi SAR Khusus">Operasi SAR Khusus</option>
                        <option value="Tugas Lapangan Berat">Tugas Lapangan Berat</option>
                        <option value="Latihan Kesiapsiagaan">Latihan Kesiapsiagaan</option>
                        <option value="Insiden Lapangan / Trauma">Insiden Lapangan / Trauma</option>
                        <option value="Evaluasi Kebugaran Mental">Evaluasi Kebugaran Mental</option>
                        <option value="Penghargaan & Pelatihan SAR">Penghargaan & Pelatihan SAR</option>
                        <option value="Penyuluhan & Konseling Berkala">Penyuluhan & Konseling Berkala</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tanggal Kejadian / Pelaksanaan
                      </label>
                      <input
                        type="date"
                        value={historyTanggal}
                        onChange={(e) => setHistoryTanggal(e.target.value)}
                        required
                        className="w-full h-10 px-3 bg-white border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Judul / Nama Misi / Kegiatan
                    </label>
                    <input
                      type="text"
                      value={historyJudul}
                      onChange={(e) => setHistoryJudul(e.target.value)}
                      placeholder="Contoh: Operasi SAR Evakuasi Musibah Longsor Cisarua"
                      required
                      className="w-full h-10 px-3 bg-white border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Keterangan & Catatan Peristiwa
                    </label>
                    <textarea
                      rows={3}
                      value={historyKeterangan}
                      onChange={(e) => setHistoryKeterangan(e.target.value)}
                      placeholder="Uraikan detail penugasan, kondisi korban yang ditangani, durasi di medan operasi, catatan kelelahan atau paparan stres..."
                      className="w-full p-3 bg-white border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4ECE8]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsHistoryFormOpen(false);
                        setEditingHistory(null);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] cursor-pointer transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold uppercase shadow-2xs cursor-pointer transition-colors"
                    >
                      Simpan Riwayat
                    </button>
                  </div>
                </form>
              )}

              {/* Tabel Riwayat dengan Kisi Rapi Presisi */}
              <div className="border border-[#E4ECE8] rounded-2xl overflow-hidden bg-white shadow-2xs">
                {employeeHistories.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <History className="h-10 w-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">Belum Ada Riwayat Tercatat</p>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Klik tombol &quot;+ Tambah Riwayat&quot; di atas untuk menambahkan catatan operasi, penugasan, latihan, atau evaluasi personel.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 text-xs font-bold uppercase tracking-wider select-none">
                          <th className="py-3 px-3 w-12 border-r border-[#E4ECE8] text-center">NO</th>
                          <th className="py-3 px-3 w-28 border-r border-[#E4ECE8]">TGL KEJADIAN</th>
                          <th className="py-3 px-3 w-36 border-r border-[#E4ECE8]">JENIS RIWAYAT</th>
                          <th className="py-3 px-4 border-r border-[#E4ECE8]">JUDUL & MISI</th>
                          <th className="py-3 px-4 border-r border-[#E4ECE8]">KETERANGAN & CATATAN</th>
                          <th className="py-3 px-3 w-28 text-center">AKSI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employeeHistories.map((h, idx) => (
                          <tr key={h.id} className="border-b border-[#E4ECE8] hover:bg-[#F7FBF9] transition-colors">
                            <td className="py-3 px-3 border-r border-[#E4ECE8] text-center text-slate-600 font-normal">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3 border-r border-[#E4ECE8] text-slate-700 font-medium whitespace-nowrap">
                              {new Date(h.tanggal_kejadian).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3 px-3 border-r border-[#E4ECE8]">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                  h.jenis_riwayat.includes('Operasi')
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200/80'
                                    : h.jenis_riwayat.includes('Latihan')
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200/80'
                                    : h.jenis_riwayat.includes('Evaluasi')
                                    ? 'bg-purple-50 text-purple-800 border border-purple-200/80'
                                    : 'bg-[#EAF7F2] text-emerald-800 border border-emerald-200/80'
                                }`}
                              >
                                {h.jenis_riwayat}
                              </span>
                            </td>
                            <td className="py-3 px-4 border-r border-[#E4ECE8] font-bold text-slate-900">
                              {h.judul}
                            </td>
                            <td className="py-3 px-4 border-r border-[#E4ECE8] text-xs text-slate-600 leading-relaxed">
                              {h.keterangan || '-'}
                            </td>
                            <td className="py-3 px-3 text-center align-middle">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditHistory(h)}
                                  className="inline-flex items-center gap-1 bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-semibold px-2.5 py-1 rounded-lg shadow-2xs transition-colors cursor-pointer"
                                  title="Edit Riwayat"
                                >
                                  <Edit className="h-3 w-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHistory(h)}
                                  className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus Riwayat"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#F7FBF9] border-t border-[#E4ECE8] flex justify-end">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Konfirmasi Hapus Akun (Alert Yakin Menghapus) */}
      {isDeleteModalOpen && accountToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D2B24]/50">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-[#E4ECE8] overflow-hidden">
            {/* Header Dialog */}
            <div className="p-5 bg-rose-50/80 border-b border-rose-100 flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">
                  Konfirmasi Hapus Akun Pengguna
                </h3>
                <p className="text-xs text-rose-800/80 leading-relaxed">
                  Apakah Anda yakin ingin menghapus akun ini dari sistem?
                </p>
              </div>
            </div>

            {/* Rincian Akun yang Akan Dihapus */}
            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Nama Lengkap:</span>
                  <span className="font-bold text-slate-900">{accountToDelete.nama_lengkap}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">NIP / Identitas:</span>
                  <span className="font-mono text-slate-800">{accountToDelete.nip || '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Peran Pengguna:</span>
                  <span className="font-bold uppercase text-emerald-800">{accountToDelete.role}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Unit Kerja:</span>
                  <span className="text-slate-800 truncate max-w-[200px]">{accountToDelete.unit_kerja || '-'}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                  <span>Perhatian Penting</span>
                </div>
                <p>
                  Tindakan ini tidak dapat dibatalkan. Kredensial masuk, catatan verifikasi, dan profil pengguna ini akan dihapus secara permanen dari basis data.
                </p>
              </div>
            </div>

            {/* Tombol Keputusan: Batal vs Yakin Hapus */}
            <div className="p-4 bg-[#F7FBF9] border-t border-[#E4ECE8] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setAccountToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 font-bold text-xs border border-[#E4ECE8] transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Ya, Hapus Akun Ini</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Terpadu untuk Semua Aktivitas */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Portal Dropdown Menu Aksi (...) */}
      {actionMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-action-menu-panel="true"
            role="menu"
            aria-label={`Aksi untuk ${actionMenu.profile.nama_lengkap}`}
            style={{
              position: 'fixed',
              top: actionMenu.top,
              left: actionMenu.left,
              transform: actionMenu.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="w-48 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_12px_32px_rgba(16,42,36,0.14)] z-[9999] p-1.5 space-y-0.5 select-none"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = actionMenu.profile;
                setActionMenu(null);
                handleOpenHistoryModal(target);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#EFF8F4] hover:text-emerald-900 transition-colors cursor-pointer text-left"
            >
              <History className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              <span>Riwayat</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = actionMenu.profile;
                setActionMenu(null);
                handleOpenEdit(target);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#EFF8F4] hover:text-emerald-900 transition-colors cursor-pointer text-left"
            >
              <Edit className="h-3.5 w-3.5 text-slate-600 shrink-0" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = actionMenu.profile;
                setActionMenu(null);
                handleResetPassword(target);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer text-left"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>Reset Password</span>
            </button>

            <div className="border-t border-[#E4ECE8] my-1" />

            <button
              type="button"
              role="menuitem"
              disabled={currentUser?.id === actionMenu.profile.id}
              onClick={() => {
                const target = actionMenu.profile;
                setActionMenu(null);
                handleOpenDelete(target);
              }}
              title={
                currentUser?.id === actionMenu.profile.id
                  ? 'Tidak dapat menghapus akun sendiri'
                  : `Hapus Akun ${actionMenu.profile.nama_lengkap}`
              }
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left ${
                currentUser?.id === actionMenu.profile.id
                  ? 'opacity-40 cursor-not-allowed text-slate-400'
                  : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" />
              <span>Hapus Akun</span>
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};
