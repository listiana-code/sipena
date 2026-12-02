// ====================================================================
// ADMIN KANTOR: KELOLA BIRO & ADMIN BIRO
// Khusus Admin Kantor: Mengelola struktur Biro/Kedeputian di kantornya
// dan menetapkan akun Admin Biro (tidak mengelola Pegawai/Psikolog langsung)
// ====================================================================

import React, { useState } from 'react';
import {
  Landmark,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Edit3,
  UserCheck,
  Building2,
  Lock,
  Users,
  AlertCircle,
  X,
  Shield,
  Layers,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { hashPassword } from '../../lib/encryption';
import { Biro, UserProfile } from '../../lib/types';
import { ConfirmModal } from '../common/ConfirmModal';

interface AdminKantorBiroProps {
  initialTab?: 'biro' | 'admin_biro';
}

export const AdminKantorBiro: React.FC<AdminKantorBiroProps> = ({ initialTab = 'biro' }) => {
  const { currentKantor, currentUser, kantors, biros, refreshBiros, refreshProfiles } = useApp();

  // Pastikan biro difilter HANYA untuk kantor milik Admin Kantor ini (atau kantor pertama jika Super Admin)
  const myKantorObj = currentKantor || (currentUser.kantor_id ? kantors.find((k) => k.id === currentUser.kantor_id) : kantors[0]);
  const myKantorId = currentUser.kantor_id || myKantorObj?.id || '';
  const myKantorName = myKantorObj?.nama || currentUser.nama_kantor || 'Kantor SAR';

  const [activeTab, setActiveTab] = useState<'biro' | 'admin_biro'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State Biro
  const [isBiroModalOpen, setIsBiroModalOpen] = useState(false);
  const [editingBiro, setEditingBiro] = useState<Biro | null>(null);
  const [biroNama, setBiroNama] = useState('');
  const [biroKode, setBiroKode] = useState('');
  const [biroAktif, setBiroAktif] = useState(true);

  // Modal State Admin Biro
  const [isAdminBiroModalOpen, setIsAdminBiroModalOpen] = useState(false);
  const [editingAdminBiro, setEditingAdminBiro] = useState<UserProfile | null>(null);
  const [adminBiroId, setAdminBiroId] = useState('');
  const [adminNama, setAdminNama] = useState('');
  const [adminNip, setAdminNip] = useState('');
  const [adminJabatan, setAdminJabatan] = useState('Kepala Seksi');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminNoWa, setAdminNoWa] = useState('');
  const [adminPassword, setAdminPassword] = useState('basarnas123');
  const [adminStatus, setAdminStatus] = useState<'aktif' | 'dinonaktifkan'>('aktif');

  // Feedback notifications
  const [alertNotice, setAlertNotice] = useState<{ tipe: 'sukses' | 'error'; pesan: string } | null>(null);

  // Dialog Konfirmasi Aksi (Alert Konfirmasi CRUD)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: 'danger' | 'warning' | 'primary' | 'info';
    confirmText: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'danger',
    confirmText: 'Ya, Lanjutkan',
    onConfirm: () => {},
  });

  const showAlert = (tipe: 'sukses' | 'error', pesan: string) => {
    setAlertNotice({ tipe, pesan });
    setTimeout(() => setAlertNotice(null), 4000);
  };

  // Daftar Biro khusus kantor ini
  const myBiros = biros.filter((b: Biro) => b.kantor_id === myKantorId);

  // Daftar Admin Biro khusus kantor ini
  const adminBiroList = db
    .getProfiles()
    .filter((p) => (p.role === 'admin_biro' || p.role === 'admin') && p.kantor_id === myKantorId);

  // Handle Biro Form
  const handleOpenBiroModal = (item?: Biro) => {
    if (!item && !myKantorId) {
      showAlert('error', 'Belum ada Kantor SAR terdaftar. Silakan buat Kantor SAR terlebih dahulu.');
      return;
    }
    if (item) {
      setEditingBiro(item);
      setBiroNama(item.nama);
      setBiroKode(item.kode || '');
      setBiroAktif(item.status_aktif);
    } else {
      setEditingBiro(null);
      setBiroNama('');
      setBiroKode('');
      setBiroAktif(true);
    }
    setIsBiroModalOpen(true);
  };

  const handleSaveBiro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!biroNama.trim()) {
      showAlert('error', 'Nama Biro / Bagian wajib diisi.');
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: editingBiro ? 'Konfirmasi Perubahan Biro' : 'Konfirmasi Pendaftaran Biro Baru',
      message: `Apakah Anda yakin data Biro "${biroNama.trim()}" (${(biroKode || 'BIRO').trim().toUpperCase()}) ingin disimpan ke dalam ${myKantorName}?`,
      variant: 'primary',
      confirmText: editingBiro ? 'Simpan Perubahan' : 'Daftarkan Biro',
      onConfirm: () => {
        const payload: Biro = {
          id: editingBiro
            ? editingBiro.id
            : `biro-${(biroKode || biroNama).toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`,
          kantor_id: myKantorId, // Terkunci otomatis ke kantor milik Admin Kantor
          nama: biroNama.trim(),
          kode: biroKode.trim().toUpperCase() || 'BAG',
          status_aktif: biroAktif,
          created_at: editingBiro ? editingBiro.created_at : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveBiro(payload);
        db.logActivity({
          actor: currentUser,
          section: 'BIRO_BAGIAN',
          action: editingBiro ? 'UBAH_BIRO' : 'TAMBAH_BIRO',
          keterangan: editingBiro
            ? `Memperbarui data Biro/Bagian "${payload.nama}" (${payload.kode}) di ${myKantorName}`
            : `Menambahkan Biro/Bagian baru "${payload.nama}" (${payload.kode}) ke ${myKantorName}`,
          new_value: { id: payload.id, nama: payload.nama, kode: payload.kode, kantor_id: payload.kantor_id },
        });
        refreshBiros();
        setIsBiroModalOpen(false);
        showAlert('sukses', `Biro/Bagian "${payload.nama}" berhasil disimpan.`);
      },
    });
  };

  const handleDeleteBiroPrompt = (b: Biro) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Biro / Bagian',
      message: `Apakah Anda yakin ingin menghapus "${b.nama}" (${b.kode}) secara permanen? Data personel yang dinaungi biro ini akan terlepas dari unit kerja terkait.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Biro',
      onConfirm: () => {
        db.deleteBiro(b.id);
        db.logActivity({
          actor: currentUser,
          section: 'BIRO_BAGIAN',
          action: 'HAPUS_BIRO',
          keterangan: `Menghapus permanen Biro/Bagian "${b.nama}" (${b.kode}) dari ${myKantorName}`,
          new_value: { id: b.id, nama: b.nama, kode: b.kode },
        });
        refreshBiros();
        showAlert('sukses', `Biro "${b.nama}" berhasil dihapus secara permanen.`);
      },
    });
  };

  const handleToggleStatusBiro = (item: Biro) => {
    const nextStatus = !item.status_aktif;
    setConfirmModal({
      isOpen: true,
      title: nextStatus ? 'Aktifkan Biro' : 'Nonaktifkan Biro',
      message: `Apakah Anda yakin ingin mengubah status Biro "${item.nama}" menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}?`,
      variant: nextStatus ? 'primary' : 'warning',
      confirmText: nextStatus ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onConfirm: () => {
        const updated: Biro = {
          ...item,
          status_aktif: nextStatus,
          updated_at: new Date().toISOString(),
        };
        db.saveBiro(updated);
        db.logActivity({
          actor: currentUser,
          section: 'BIRO_BAGIAN',
          action: 'STATUS_BIRO',
          keterangan: `Mengubah status operasional Biro "${item.nama}" menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}`,
          new_value: { id: item.id, status_aktif: nextStatus },
        });
        refreshBiros();
        showAlert(
          'sukses',
          `Status Biro ${item.nama} diubah menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}.`
        );
      },
    });
  };

  // Handle Admin Biro Form
  const handleOpenAdminBiroModal = (user?: UserProfile) => {
    if (!user && myBiros.length === 0) {
      showAlert('error', 'Harap tambahkan minimal satu Biro / Seksi terlebih dahulu sebelum membuat akun Admin Biro.');
      return;
    }
    if (user) {
      setEditingAdminBiro(user);
      setAdminBiroId(user.biro_id || (myBiros[0]?.id || ''));
      setAdminNama(user.nama_lengkap);
      setAdminNip(user.nip);
      setAdminJabatan(user.jabatan);
      setAdminEmail(user.email);
      setAdminNoWa(user.no_wa);
      setAdminPassword('');
      setAdminStatus(user.status_akun === 'aktif' ? 'aktif' : 'dinonaktifkan');
    } else {
      setEditingAdminBiro(null);
      setAdminBiroId(myBiros[0]?.id || '');
      setAdminNama('');
      setAdminNip('');
      setAdminJabatan('Kepala Seksi / Penanggung Jawab Biro');
      setAdminEmail('');
      setAdminNoWa('');
      setAdminPassword('basarnas123');
      setAdminStatus('aktif');
    }
    setIsAdminBiroModalOpen(true);
  };

  const handleSaveAdminBiro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminBiroId) {
      showAlert('error', 'Pilih Biro / Bagian penugasan untuk Admin Biro.');
      return;
    }
    if (!adminNama.trim() || !adminNip.trim() || !adminEmail.trim()) {
      showAlert('error', 'Harap lengkapi Nama, NIP, dan Email.');
      return;
    }
    const cleanNip = adminNip.trim();
    if (!/^\d{9,18}$/.test(cleanNip)) {
      showAlert('error', 'Format NIP harus berupa angka dengan batas maksimal 18 digit (minimal 9 digit).');
      return;
    }
    if (!editingAdminBiro && !adminPassword.trim()) {
      showAlert('error', 'Harap masukkan kata sandi awal untuk akun Admin Biro baru.');
      return;
    }

    const hashedBiroPass = adminPassword.trim() ? await hashPassword(adminPassword.trim()) : undefined;
    const assignedBiro = myBiros.find((b: Biro) => b.id === adminBiroId);

    setConfirmModal({
      isOpen: true,
      title: editingAdminBiro ? 'Konfirmasi Perubahan Akun Admin Biro' : 'Konfirmasi Pembuatan Akun Admin Biro',
      message: `Apakah Anda yakin ingin menetapkan akun Admin Biro "${adminNama.trim()}" (NIP: ${adminNip.trim()}) untuk ${assignedBiro?.nama || 'Biro'}?`,
      variant: 'primary',
      confirmText: editingAdminBiro ? 'Simpan Perubahan' : 'Buat Akun Admin Biro',
      onConfirm: () => {
        const payload: UserProfile = {
          id: editingAdminBiro ? editingAdminBiro.id : `adminbiro_${Date.now()}`,
          nip: adminNip.trim(),
          nama_lengkap: adminNama.trim(),
          email: adminEmail.trim(),
          no_wa: adminNoWa.trim() || '081234567890',
          no_wa_terverifikasi: true,
          role: 'admin_biro', // Dibatasi ketat hanya admin_biro
          kantor_id: myKantorId, // Otomatis terkunci pada kantor admin ini
          biro_id: adminBiroId, // Terikat pada biro yang dipilih
          nama_kantor: myKantorName,
          nama_biro: assignedBiro?.nama,
          unit_kerja: `${assignedBiro?.nama || 'Biro'} - ${myKantorName}`,
          pangkat_golongan: 'Penata (III/c)',
          jabatan: adminJabatan.trim(),
          status_akun: adminStatus,
          custom_data: {},
          preferensi_tampilan: editingAdminBiro?.preferensi_tampilan || {
            tema: 'terang',
            kurangi_animasi: false,
            kepadatan: 'nyaman',
            baris_per_halaman: 10,
            format_tanggal: 'DD/MM/YYYY',
            format_jam: '24',
            zona_waktu: 'Asia/Makassar',
            awal_pekan: 1,
            pintasan_keyboard: true,
          },
          password: '',
          password_hash: hashedBiroPass || editingAdminBiro?.password_hash || '',
          created_at: editingAdminBiro ? editingAdminBiro.created_at : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveProfile(payload);
        db.logActivity({
          actor: currentUser,
          section: 'ADMIN_BIRO',
          action: editingAdminBiro ? 'UBAH_ADMIN_BIRO' : 'TAMBAH_ADMIN_BIRO',
          keterangan: editingAdminBiro
            ? `Memperbarui akun Admin Biro "${payload.nama_lengkap}" (NIP: ${payload.nip})`
            : `Menambahkan akun Admin Biro baru "${payload.nama_lengkap}" (NIP: ${payload.nip}) untuk ${assignedBiro?.nama || 'Biro'}`,
          new_value: { id: payload.id, nama: payload.nama_lengkap, nip: payload.nip, biro_id: payload.biro_id },
        });
        refreshProfiles();
        setIsAdminBiroModalOpen(false);
        showAlert('sukses', `Akun Admin Biro untuk "${payload.nama_lengkap}" berhasil disimpan.`);
      },
    });
  };

  const handleDeleteAdminBiroPrompt = (user: UserProfile) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Akun Admin Biro',
      message: `Apakah Anda yakin ingin menghapus akun Admin Biro "${user.nama_lengkap}" (NIP: ${user.nip})? Tindakan ini tidak dapat dipulihkan.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Akun',
      onConfirm: () => {
        db.deleteProfile(user.id);
        db.logActivity({
          actor: currentUser,
          section: 'ADMIN_BIRO',
          action: 'HAPUS_ADMIN_BIRO',
          keterangan: `Menghapus akun Admin Biro "${user.nama_lengkap}" (NIP: ${user.nip})`,
          new_value: { id: user.id, nama: user.nama_lengkap, nip: user.nip },
        });
        refreshProfiles();
        showAlert('sukses', `Akun Admin Biro "${user.nama_lengkap}" berhasil dihapus.`);
      },
    });
  };

  const handleToggleAdminStatus = (user: UserProfile) => {
    const nextStatus = user.status_akun === 'aktif' ? 'dinonaktifkan' : 'aktif';
    setConfirmModal({
      isOpen: true,
      title: nextStatus === 'aktif' ? 'Aktifkan Akun Admin Biro' : 'Nonaktifkan Akun Admin Biro',
      message: `Apakah Anda yakin ingin mengubah status akun "${user.nama_lengkap}" menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Dinonaktifkan'}?`,
      variant: nextStatus === 'aktif' ? 'primary' : 'warning',
      confirmText: nextStatus === 'aktif' ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onConfirm: () => {
        const updated = {
          ...user,
          status_akun: nextStatus,
          updated_at: new Date().toISOString(),
        };
        db.saveProfile(updated as UserProfile);
        db.logActivity({
          actor: currentUser,
          section: 'ADMIN_BIRO',
          action: 'STATUS_ADMIN_BIRO',
          keterangan: `Mengubah status akun Admin Biro "${user.nama_lengkap}" menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Dinonaktifkan'}`,
          new_value: { id: user.id, status_akun: nextStatus },
        });
        refreshProfiles();
        showAlert(
          'sukses',
          `Akun Admin Biro ${user.nama_lengkap} diubah menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Dinonaktifkan'}.`
        );
      },
    });
  };

  // Filtered lists
  const filteredBiros = myBiros.filter((b: Biro) =>
    b.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (b.kode || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAdmins = adminBiroList.filter((a) =>
    a.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.nip.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (a.nama_biro || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            <Building2 className="h-3.5 w-3.5" />
            <span>Kewenangan Admin Kantor SAR: {myKantorName}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Struktur Biro & Admin Kedeputian
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Kelola daftar Seksi/Biro di lingkungan {myKantorName} dan tetapkan Admin Biro yang bertugas mengelola Pegawai dan Psikolog pada bironya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenBiroModal()}
            className="px-4 py-2 rounded-xl bg-white hover:bg-[#EFF8F4] border border-[#E4ECE8] text-slate-700 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-emerald-700" />
            <span>Tambah Biro / Seksi</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenAdminBiroModal()}
            className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Users className="h-4 w-4" />
            <span>Buat Admin Biro</span>
          </button>
        </div>
      </div>

      {/* Info Aturan Akses Admin Kantor */}
      <div className="bg-amber-50/90 border border-amber-200 p-4 rounded-2xl flex items-start gap-3 shadow-2xs text-xs sm:text-sm text-amber-950">
        <Shield className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold">Batasan Kewenangan Admin Kantor:</span> Admin Kantor bertanggung jawab atas seluruh struktur Biro di {myKantorName}. Admin Kantor <b>tidak mengelola Pegawai dan Psikolog secara langsung</b>. Wewenang penambahan akun Pegawai dan pendaftaran nomor SIPP/STR Psikolog dilakukan langsung oleh masing-masing Admin Biro terkait.
        </div>
      </div>

      {/* Alert Notice */}
      {alertNotice && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-3 shadow-xs transition-all ${
            alertNotice.tipe === 'sukses'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {alertNotice.tipe === 'sukses' ? (
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
          )}
          <span>{alertNotice.pesan}</span>
        </div>
      )}

      {/* Tabs & Search Filter */}
      <div className="bg-white rounded-2xl border border-[#E4ECE8] p-4 shadow-[0_1px_2px_rgba(16,42,36,0.03)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Tab Switcher */}
        <div className="flex flex-wrap sm:flex-nowrap overflow-x-auto bg-[#F2F7F5] border border-[#E4ECE8] p-1 rounded-xl text-xs font-bold gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('biro');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'biro'
                ? 'bg-white text-emerald-800 shadow-2xs border border-[#E4ECE8]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Landmark className="h-4 w-4 text-emerald-700" />
            <span>Biro di {currentKantor?.kode || 'Kantor'} ({myBiros.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin_biro');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'admin_biro'
                ? 'bg-white text-emerald-800 shadow-2xs border border-[#E4ECE8]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4 text-emerald-700" />
            <span>Akun Admin Biro ({adminBiroList.length})</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-64 min-w-0">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'biro'
                ? 'Cari nama biro / seksi...'
                : 'Cari nama / NIP admin biro...'
            }
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] text-xs sm:text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
          />
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: DAFTAR BIRO / SEKSI DI KANTOR INI */}
      {/* ==================================================================== */}
      {activeTab === 'biro' && (
        <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#E4ECE8] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Struktur Biro / Bagian di {myKantorName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap Biro memiliki penanggung jawab Admin Biro untuk mengurus Pegawai & Psikolog.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700">
              <thead className="bg-[#F7FBF9] border-b border-[#E4ECE8] text-slate-600 text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Nama Biro & Kode</th>
                  <th className="py-3.5 px-4">Admin Penanggung Jawab</th>
                  <th className="py-3.5 px-4 text-center">Personel Terdaftar</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4ECE8]/70">
                {filteredBiros.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-6 text-center text-xs sm:text-sm text-slate-500">
                      {myBiros.length === 0
                        ? 'Belum ada Biro / Seksi yang terdaftar pada Kantor SAR ini. Klik "Tambah Biro / Seksi" untuk menambahkan.'
                        : 'Tidak ada Biro / Seksi yang sesuai dengan pencarian.'}
                    </td>
                  </tr>
                ) : (
                  filteredBiros.map((b: Biro) => {
                  const adminOfBiro = adminBiroList.find((a) => a.biro_id === b.id);
                  const memberCount = db
                    .getProfiles()
                    .filter((p) => p.kantor_id === myKantorId && p.biro_id === b.id && p.role !== 'admin_biro').length;

                  return (
                    <tr key={b.id} className="hover:bg-[#F7FBF9] transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-10 min-w-[64px] px-2.5 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 whitespace-nowrap shadow-2xs">
                            {b.kode || 'BIRO'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 text-sm leading-snug">{b.nama}</div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              ID: {b.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {adminOfBiro ? (
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                              {adminOfBiro.nama_lengkap.charAt(0)}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900 text-xs">
                                {adminOfBiro.nama_lengkap}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                NIP: {adminOfBiro.nip}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-700 italic bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Belum ada Admin Biro
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200">
                          {memberCount} Personel
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatusBiro(b)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            b.status_aktif
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          {b.status_aktif ? (
                            <>
                              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Aktif</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5 text-rose-600" />
                              <span>Nonaktif</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenBiroModal(b)}
                          className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 hover:text-emerald-700 hover:bg-[#EFF8F4] hover:border-emerald-300 transition-colors cursor-pointer"
                          title="Ubah Data Biro"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBiroPrompt(b)}
                          className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                          title="Hapus Biro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: AKUN ADMIN BIRO */}
      {/* ==================================================================== */}
      {activeTab === 'admin_biro' && (
        <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#E4ECE8] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Akun Admin Biro di {myKantorName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap Admin Biro hanya dapat mengelola data Pegawai & Psikolog di biro-nya sendiri.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700">
              <thead className="bg-[#F7FBF9] border-b border-[#E4ECE8] text-slate-600 text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Nama & NIP Admin Biro</th>
                  <th className="py-3.5 px-4">Biro Penugasan</th>
                  <th className="py-3.5 px-4">Jabatan</th>
                  <th className="py-3.5 px-4">Kontak</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4ECE8]/70">
                {filteredAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-6 text-center text-xs sm:text-sm text-slate-500">
                      {adminBiroList.length === 0
                        ? 'Belum ada akun Admin Biro yang terdaftar. Klik "Buat Admin Biro" setelah mendaftarkan Biro.'
                        : 'Tidak ada akun Admin Biro yang sesuai dengan pencarian.'}
                    </td>
                  </tr>
                ) : (
                  filteredAdmins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-[#F7FBF9] transition-colors">
                    <td className="py-4 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                          {admin.nama_lengkap.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{admin.nama_lengkap}</div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            NIP: {admin.nip}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF7F2] border border-emerald-200/80 text-emerald-900 text-xs font-semibold">
                        <Landmark className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{admin.nama_biro || 'Biro Terdaftar'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-700">
                      {admin.jabatan}
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <div className="text-slate-800 font-medium">{admin.email}</div>
                      <div className="text-slate-500 font-mono text-[11px] mt-0.5">{admin.no_wa}</div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAdminStatus(admin)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          admin.status_akun === 'aktif'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {admin.status_akun === 'aktif' ? (
                          <>
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5 text-rose-600" />
                            <span>Nonaktif</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenAdminBiroModal(admin)}
                        className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 hover:text-emerald-700 hover:bg-[#EFF8F4] hover:border-emerald-300 transition-colors cursor-pointer"
                        title="Ubah Data Admin Biro"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAdminBiroPrompt(admin)}
                        className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                        title="Hapus Akun Admin Biro"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: FORM TAMBAH / UBAH BIRO */}
      {/* ==================================================================== */}
      {isBiroModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto overscroll-contain">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                  <Landmark className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {editingBiro ? 'Ubah Biro / Seksi' : 'Tambah Biro / Seksi Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Unit kerja di bawah {myKantorName}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal biro"
                onClick={() => setIsBiroModalOpen(false)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBiro} className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Nama Biro / Seksi / Bagian <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={biroNama}
                  onChange={(e) => setBiroNama(e.target.value)}
                  placeholder="Contoh: Seksi Operasi dan Siaga"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Kode Singkat / Inisial
                </label>
                <input
                  type="text"
                  value={biroKode}
                  onChange={(e) => setBiroKode(e.target.value)}
                  placeholder="Contoh: OPS, UMUM, SARPRAS"
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono font-bold uppercase transition-colors"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={biroAktif}
                    onChange={(e) => setBiroAktif(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 h-4 w-4"
                  />
                  <span>Biro Aktif</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E4ECE8] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBiroModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] font-bold text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan Biro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: FORM TAMBAH / UBAH AKUN ADMIN BIRO */}
      {/* ==================================================================== */}
      {isAdminBiroModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto overscroll-contain">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {editingAdminBiro ? 'Ubah Akun Admin Biro' : 'Buat Akun Admin Biro Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Penanggung jawab Pegawai & Psikolog di biro terpilih
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal akun admin biro"
                onClick={() => setIsAdminBiroModalOpen(false)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdminBiro} className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              {/* Pilih Biro */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Biro / Bagian Penugasan <span className="text-rose-500">*</span>
                </label>
                <select
                  value={adminBiroId}
                  onChange={(e) => setAdminBiroId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-bold transition-colors"
                >
                  {myBiros.map((b: Biro) => (
                    <option key={b.id} value={b.id}>
                      {b.nama} ({b.kode || 'BIRO'})
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Admin Biro ini hanya akan mengelola Pegawai dan Psikolog di biro ini.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={adminNama}
                  onChange={(e) => setAdminNama(e.target.value)}
                  placeholder="Contoh: Kapt. (SAR) Faisal Amir, S.T."
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-800">
                      NIP Resmi (Maks. 18 Digit) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">{adminNip.length}/18</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    value={adminNip}
                    onChange={(e) => setAdminNip(e.target.value.replace(/\D/g, '').slice(0, 18))}
                    placeholder="Contoh: 198709142011011003"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono font-bold tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Jabatan Resmi
                  </label>
                  <input
                    type="text"
                    value={adminJabatan}
                    onChange={(e) => setAdminJabatan(e.target.value)}
                    placeholder="Contoh: Kepala Seksi Operasi & Siaga"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    E-mail Dinas <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin.biro@basarnas.go.id"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    type="tel"
                    value={adminNoWa}
                    onChange={(e) => setAdminNoWa(e.target.value)}
                    placeholder="Contoh: 081255667788"
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono font-medium transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Kata Sandi Akun
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder={editingAdminBiro ? 'Kosongkan jika tidak ingin mengubah kata sandi' : 'Masukkan kata sandi...'}
                    required={!editingAdminBiro}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono transition-colors"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4ECE8] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdminBiroModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] font-bold text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan Akun Admin Biro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Dialog Konfirmasi Aksi Terpadu */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmText={confirmModal.confirmText}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
      />
    </div>
  );
};
