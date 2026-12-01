// ====================================================================
// SUPER ADMIN: KELOLA KANTOR SAR & ADMIN KANTOR
// Wewenang penuh mendaftarkan kantor SAR nasional dan menetapkan Admin Kantor
// ====================================================================

import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Edit3,
  Trash2,
  UserCheck,
  UserCog,
  Shield,
  Phone,
  MapPin,
  Lock,
  Globe,
  Users,
  AlertCircle,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { hashPassword } from '../../lib/encryption';
import { Kantor, Biro, UserProfile } from '../../lib/types';
import { ConfirmModal } from '../common/ConfirmModal';

interface SuperAdminKantorProps {
  initialTab?: 'kantor' | 'admin_kantor';
}

export const SuperAdminKantor: React.FC<SuperAdminKantorProps> = ({ initialTab = 'kantor' }) => {
  const { kantors, biros, refreshKantors, refreshProfiles, currentUser } = useApp();

  const [activeTab, setActiveTab] = useState<'kantor' | 'admin_kantor'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State Kantor
  const [isKantorModalOpen, setIsKantorModalOpen] = useState(false);
  const [editingKantor, setEditingKantor] = useState<Kantor | null>(null);
  const [kantorNama, setKantorNama] = useState('');
  const [kantorKode, setKantorKode] = useState('');
  const [kantorAlamat, setKantorAlamat] = useState('');
  const [kantorWilayah, setKantorWilayah] = useState('');
  const [kantorTelepon, setKantorTelepon] = useState('');
  const [kantorAktif, setKantorAktif] = useState(true);

  // Modal State Admin Kantor
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<UserProfile | null>(null);
  const [adminKantorId, setAdminKantorId] = useState('');
  const [adminNama, setAdminNama] = useState('');
  const [adminNip, setAdminNip] = useState('');
  const [adminJabatan, setAdminJabatan] = useState('Kepala Bagian Tata Usaha');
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

  // List Admin Kantor
  const adminKantorList = db.getProfiles().filter((p) => p.role === 'admin_kantor');

  // Handle Kantor Form
  const handleOpenKantorModal = (item?: Kantor) => {
    if (item) {
      setEditingKantor(item);
      setKantorNama(item.nama);
      setKantorKode(item.kode);
      setKantorAlamat(item.alamat);
      setKantorWilayah(item.wilayah_operasi || '');
      setKantorTelepon(item.telepon || '');
      setKantorAktif(item.status_aktif);
    } else {
      setEditingKantor(null);
      setKantorNama('');
      setKantorKode('');
      setKantorAlamat('');
      setKantorWilayah('');
      setKantorTelepon('');
      setKantorAktif(true);
    }
    setIsKantorModalOpen(true);
  };

  const handleSaveKantor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kantorNama.trim() || !kantorKode.trim() || !kantorAlamat.trim()) {
      showAlert('error', 'Nama kantor, kode, dan alamat wajib diisi.');
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: editingKantor ? 'Konfirmasi Perubahan Kantor SAR' : 'Konfirmasi Pendaftaran Kantor SAR Baru',
      message: `Apakah Anda yakin data Kantor SAR "${kantorNama.trim()}" (${kantorKode.trim().toUpperCase()}) sudah lengkap dan benar untuk disimpan?`,
      variant: 'primary',
      confirmText: editingKantor ? 'Simpan Perubahan' : 'Daftarkan Kantor',
      onConfirm: () => {
        const payload: Kantor = {
          id: editingKantor ? editingKantor.id : `kantor-${kantorKode.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`,
          nama: kantorNama.trim(),
          kode: kantorKode.trim().toUpperCase(),
          alamat: kantorAlamat.trim(),
          wilayah_operasi: kantorWilayah.trim(),
          telepon: kantorTelepon.trim(),
          status_aktif: kantorAktif,
          created_at: editingKantor ? editingKantor.created_at : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveKantor(payload);
        db.logActivity({
          actor: currentUser,
          section: 'KANTOR_SAR',
          action: editingKantor ? 'UBAH_KANTOR_SAR' : 'TAMBAH_KANTOR_SAR',
          keterangan: editingKantor
            ? `Memperbarui data Kantor SAR "${payload.nama}" (${payload.kode})`
            : `Menambahkan Kantor SAR baru "${payload.nama}" (${payload.kode})`,
          new_value: { id: payload.id, nama: payload.nama, kode: payload.kode, status_aktif: payload.status_aktif },
        });
        refreshKantors();
        setIsKantorModalOpen(false);
        showAlert('sukses', `Kantor SAR "${payload.nama}" berhasil disimpan.`);
      },
    });
  };

  const handleDeleteKantorPrompt = (k: Kantor) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Kantor SAR Permanen',
      message: `Apakah Anda yakin ingin menghapus "${k.nama}" (${k.kode})? Tindakan ini akan menghapus kantor dan seluruh biro di dalamnya secara permanen dari sistem.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Kantor',
      onConfirm: () => {
        db.deleteKantor(k.id);
        db.logActivity({
          actor: currentUser,
          section: 'KANTOR_SAR',
          action: 'HAPUS_KANTOR_SAR',
          keterangan: `Menghapus permanen Kantor SAR "${k.nama}" (${k.kode}) beserta seluruh unit kerjanya`,
          new_value: { id: k.id, nama: k.nama, kode: k.kode },
        });
        refreshKantors();
        showAlert('sukses', `Kantor SAR "${k.nama}" telah berhasil dihapus secara permanen.`);
      },
    });
  };

  const handleToggleStatusKantor = (item: Kantor) => {
    const nextStatus = !item.status_aktif;
    setConfirmModal({
      isOpen: true,
      title: nextStatus ? 'Aktifkan Kantor SAR' : 'Nonaktifkan Kantor SAR',
      message: `Apakah Anda yakin ingin mengubah status operasional Kantor SAR "${item.nama}" menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}?`,
      variant: nextStatus ? 'primary' : 'warning',
      confirmText: nextStatus ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onConfirm: () => {
        const updated: Kantor = {
          ...item,
          status_aktif: nextStatus,
          updated_at: new Date().toISOString(),
        };
        db.saveKantor(updated);
        db.logActivity({
          actor: currentUser,
          section: 'KANTOR_SAR',
          action: 'STATUS_KANTOR_SAR',
          keterangan: `Mengubah status operasional Kantor SAR "${item.nama}" menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}`,
          new_value: { id: item.id, status_aktif: nextStatus },
        });
        refreshKantors();
        showAlert(
          'sukses',
          `Status Kantor SAR ${item.nama} diubah menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}.`
        );
      },
    });
  };

  // Handle Admin Kantor Form
  const handleOpenAdminModal = (user?: UserProfile) => {
    if (!user && kantors.length === 0) {
      showAlert('error', 'Harap daftarkan minimal satu Kantor SAR terlebih dahulu sebelum membuat akun Admin Kantor.');
      return;
    }
    if (user) {
      setEditingAdmin(user);
      setAdminKantorId(user.kantor_id || (kantors[0]?.id || ''));
      setAdminNama(user.nama_lengkap);
      setAdminNip(user.nip);
      setAdminJabatan(user.jabatan);
      setAdminEmail(user.email);
      setAdminNoWa(user.no_wa);
      setAdminPassword('');
      setAdminStatus(user.status_akun === 'aktif' ? 'aktif' : 'dinonaktifkan');
    } else {
      setEditingAdmin(null);
      setAdminKantorId(kantors[0]?.id || '');
      setAdminNama('');
      setAdminNip('');
      setAdminJabatan('Kepala Bagian Tata Usaha');
      setAdminEmail('');
      setAdminNoWa('');
      setAdminPassword('basarnas123');
      setAdminStatus('aktif');
    }
    setIsAdminModalOpen(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminKantorId) {
      showAlert('error', 'Pilih Kantor SAR penugasan untuk Admin Kantor.');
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
    if (!editingAdmin && !adminPassword.trim()) {
      showAlert('error', 'Harap masukkan kata sandi awal untuk akun Admin Kantor baru.');
      return;
    }

    const hashedAdminPass = adminPassword.trim() ? await hashPassword(adminPassword.trim()) : undefined;
    const assignedKantor = kantors.find((k: Kantor) => k.id === adminKantorId);

    setConfirmModal({
      isOpen: true,
      title: editingAdmin ? 'Konfirmasi Perubahan Akun Admin Kantor' : 'Konfirmasi Pembuatan Akun Admin Kantor',
      message: `Apakah Anda yakin ingin menetapkan akun Admin Kantor "${adminNama.trim()}" (NIP: ${adminNip.trim()}) untuk ${assignedKantor?.nama || 'Kantor SAR'}?`,
      variant: 'primary',
      confirmText: editingAdmin ? 'Simpan Perubahan' : 'Buat Akun Admin',
      onConfirm: () => {
        const payload: UserProfile = {
          id: editingAdmin ? editingAdmin.id : `adminkantor_${Date.now()}`,
          nip: adminNip.trim(),
          nama_lengkap: adminNama.trim(),
          email: adminEmail.trim(),
          no_wa: adminNoWa.trim() || '081234567890',
          no_wa_terverifikasi: true,
          role: 'admin_kantor', // Dibatasi ketat hanya admin_kantor
          kantor_id: adminKantorId,
          biro_id: null, // Admin kantor mengawasi seluruh kantor, biro_id = null
          nama_kantor: assignedKantor?.nama,
          unit_kerja: assignedKantor?.nama || 'Kantor SAR',
          pangkat_golongan: 'Pembina (IV/a)',
          jabatan: adminJabatan.trim(),
          status_akun: adminStatus,
          custom_data: {},
          preferensi_tampilan: editingAdmin?.preferensi_tampilan || {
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
          password: '',
          password_hash: hashedAdminPass || editingAdmin?.password_hash || '',
          created_at: editingAdmin ? editingAdmin.created_at : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveProfile(payload);
        db.logActivity({
          actor: currentUser,
          section: 'ADMIN_KANTOR',
          action: editingAdmin ? 'UBAH_ADMIN_KANTOR' : 'TAMBAH_ADMIN_KANTOR',
          keterangan: editingAdmin
            ? `Memperbarui akun Admin Kantor "${payload.nama_lengkap}" (NIP: ${payload.nip})`
            : `Menambahkan akun Admin Kantor baru "${payload.nama_lengkap}" (NIP: ${payload.nip}) di ${assignedKantor?.nama || 'Kantor SAR'}`,
          new_value: { id: payload.id, nama: payload.nama_lengkap, nip: payload.nip, kantor_id: payload.kantor_id },
        });
        refreshProfiles();
        setIsAdminModalOpen(false);
        showAlert('sukses', `Akun Admin Kantor untuk "${payload.nama_lengkap}" berhasil disimpan.`);
      },
    });
  };

  const handleDeleteAdminPrompt = (user: UserProfile) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Akun Admin Kantor',
      message: `Apakah Anda yakin ingin menghapus akun Admin Kantor "${user.nama_lengkap}" (NIP: ${user.nip})? Tindakan ini tidak dapat dipulihkan.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Akun',
      onConfirm: () => {
        db.deleteProfile(user.id);
        db.logActivity({
          actor: currentUser,
          section: 'ADMIN_KANTOR',
          action: 'HAPUS_ADMIN_KANTOR',
          keterangan: `Menghapus akun Admin Kantor "${user.nama_lengkap}" (NIP: ${user.nip})`,
          new_value: { id: user.id, nama: user.nama_lengkap, nip: user.nip },
        });
        refreshProfiles();
        showAlert('sukses', `Akun Admin Kantor "${user.nama_lengkap}" berhasil dihapus.`);
      },
    });
  };

  const handleToggleAdminStatus = (user: UserProfile) => {
    const nextStatus = user.status_akun === 'aktif' ? 'dinonaktifkan' : 'aktif';
    setConfirmModal({
      isOpen: true,
      title: nextStatus === 'aktif' ? 'Aktifkan Akun Admin Kantor' : 'Nonaktifkan Akun Admin Kantor',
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
          section: 'ADMIN_KANTOR',
          action: 'STATUS_ADMIN_KANTOR',
          keterangan: `Mengubah status akun Admin Kantor "${user.nama_lengkap}" menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Dinonaktifkan'}`,
          new_value: { id: user.id, status_akun: nextStatus },
        });
        refreshProfiles();
        showAlert(
          'sukses',
          `Akun Admin Kantor ${user.nama_lengkap} diubah menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Dinonaktifkan'}.`
        );
      },
    });
  };

  // Filtered lists
  const filteredKantors = kantors.filter((k: Kantor) =>
    k.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    k.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (k.wilayah_operasi || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAdmins = adminKantorList.filter((a) =>
    a.nama_lengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.nip.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (a.nama_kantor || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            <Globe className="h-3.5 w-3.5" />
            <span>Kewenangan Super Administrator Nasional</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Multi-Kantor SAR & Admin Wilayah
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Daftarkan Kantor SAR, tentukan wilayah operasi, dan terbitkan kredensial akun Admin Kantor SAR resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenKantorModal()}
            className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kantor SAR</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenAdminModal()}
            className="px-4 py-2 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            <UserCog className="h-4 w-4" />
            <span>Buat Admin Kantor</span>
          </button>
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
              setActiveTab('kantor');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'kantor'
                ? 'bg-white text-emerald-800 shadow-2xs border border-[#E4ECE8]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4 text-emerald-700" />
            <span>Daftar Kantor SAR ({kantors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin_kantor');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'admin_kantor'
                ? 'bg-white text-emerald-800 shadow-2xs border border-[#E4ECE8]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCog className="h-4 w-4 text-emerald-700" />
            <span>Akun Admin Kantor ({adminKantorList.length})</span>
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
              activeTab === 'kantor'
                ? 'Cari nama / kode kantor SAR...'
                : 'Cari nama / NIP admin kantor...'
            }
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] text-xs sm:text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition-all font-medium"
          />
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: DAFTAR KANTOR SAR */}
      {/* ==================================================================== */}
      {activeTab === 'kantor' && (
        <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#E4ECE8] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Data Master Kantor SAR (Unit Wilayah)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap kantor memiliki Admin Kantor sendiri dan struktur Biro / Bagian yang terisolasi.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700">
              <thead className="bg-[#F7FBF9] border-b border-[#E4ECE8] text-slate-600 text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Kantor SAR & Kode</th>
                  <th className="py-3.5 px-4">Alamat & Kontak</th>
                  <th className="py-3.5 px-4">Wilayah Operasi</th>
                  <th className="py-3.5 px-4 text-center">Biro Terdaftar</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4ECE8]/70">
                {filteredKantors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-6 text-center text-xs sm:text-sm text-slate-500">
                      {kantors.length === 0
                        ? 'Belum ada Kantor SAR yang terdaftar. Klik tombol "Tambah Kantor SAR" untuk mendaftarkan unit wilayah pertama.'
                        : 'Tidak ada Kantor SAR yang sesuai dengan kata kunci pencarian.'}
                    </td>
                  </tr>
                ) : (
                  filteredKantors.map((k: Kantor) => {
                  const biroCount = biros.filter((b: Biro) => b.kantor_id === k.id).length;
                  const adminOfKantor = adminKantorList.find((a) => a.kantor_id === k.id);

                  return (
                    <tr key={k.id} className="hover:bg-[#F7FBF9] transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="px-2.5 py-1.5 min-w-[64px] rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center shrink-0 font-bold text-xs tracking-wide whitespace-nowrap shadow-2xs text-center">
                            {k.kode}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 text-sm leading-snug">{k.nama}</div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              ID: {k.id}
                            </div>
                            {adminOfKantor && (
                              <div className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold mt-1">
                                <UserCheck className="h-3 w-3 shrink-0" />
                                <span>Admin: {adminOfKantor.nama_lengkap.split(',')[0]}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-1.5 text-xs text-slate-600 max-w-xs">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{k.alamat}</span>
                        </div>
                        {k.telepon && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1 font-mono">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{k.telepon}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-xs text-slate-700 font-medium">
                          {k.wilayah_operasi || 'Seluruh Area Wilayah Kerja'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-[#F2F7F5] text-slate-800 text-xs font-semibold border border-[#E4ECE8]">
                          {biroCount} Biro
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatusKantor(k)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            k.status_aktif
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          {k.status_aktif ? (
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
                          onClick={() => handleOpenKantorModal(k)}
                          className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 hover:text-emerald-700 hover:bg-[#EFF8F4] hover:border-emerald-300 transition-colors cursor-pointer"
                          title="Ubah Data Kantor"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKantorPrompt(k)}
                          className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                          title="Hapus Kantor SAR"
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
      {/* TAB 2: AKUN ADMIN KANTOR SAR */}
      {/* ==================================================================== */}
      {activeTab === 'admin_kantor' && (
        <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#E4ECE8] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Akun Admin Kantor SAR
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap Admin Kantor hanya memiliki wewenang pada kantor yang ditetapkan, membuat Admin Biro, dan tidak dapat mengelola kantor lain.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700">
              <thead className="bg-[#F7FBF9] border-b border-[#E4ECE8] text-slate-600 text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Nama & NIP Pegawai</th>
                  <th className="py-3.5 px-4">Kantor Penugasan</th>
                  <th className="py-3.5 px-4">Jabatan</th>
                  <th className="py-3.5 px-4">Kontak Resmi</th>
                  <th className="py-3.5 px-4 text-center">Status Akun</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4ECE8]/70">
                {filteredAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-6 text-center text-xs sm:text-sm text-slate-500">
                      {adminKantorList.length === 0
                        ? 'Belum ada akun Admin Kantor SAR yang terdaftar. Klik "Buat Admin Kantor" setelah mendaftarkan Kantor SAR.'
                        : 'Tidak ada akun Admin Kantor yang sesuai dengan pencarian.'}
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
                        <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{admin.nama_kantor || 'Kantor SAR'}</span>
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
                            <span>Dinonaktifkan</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenAdminModal(admin)}
                        className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 hover:text-emerald-700 hover:bg-[#EFF8F4] hover:border-emerald-300 transition-colors cursor-pointer"
                        title="Ubah Data Admin Kantor"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAdminPrompt(admin)}
                        className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                        title="Hapus Akun Admin Kantor"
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
      {/* MODAL 1: FORM TAMBAH / UBAH KANTOR SAR */}
      {/* ==================================================================== */}
      {isKantorModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2B24]/50 p-3 sm:p-4 overflow-y-auto overscroll-contain">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {editingKantor ? 'Ubah Kantor SAR' : 'Tambah Kantor SAR Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Master unit kerja wilayah operasional SAR</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal kantor SAR"
                onClick={() => setIsKantorModalOpen(false)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveKantor} className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Nama Kantor SAR <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={kantorNama}
                  onChange={(e) => setKantorNama(e.target.value)}
                  placeholder="Contoh: Kantor SAR Kelas A Makassar"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Kode Singkat <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={kantorKode}
                    onChange={(e) => setKantorKode(e.target.value)}
                    placeholder="Contoh: SAR-MKS"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono font-bold uppercase transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    type="text"
                    value={kantorTelepon}
                    onChange={(e) => setKantorTelepon(e.target.value)}
                    placeholder="Contoh: (0411) 555-115"
                    className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Alamat Kantor <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={kantorAlamat}
                  onChange={(e) => setKantorAlamat(e.target.value)}
                  placeholder="Alamat lengkap lokasi kantor SAR..."
                  rows={2}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Wilayah Kerja / Operasi
                </label>
                <input
                  type="text"
                  value={kantorWilayah}
                  onChange={(e) => setKantorWilayah(e.target.value)}
                  placeholder="Contoh: Sulawesi Selatan, Selat Makassar, Teluk Bone"
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-medium transition-colors"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={kantorAktif}
                    onChange={(e) => setKantorAktif(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 h-4 w-4"
                  />
                  <span>Kantor SAR Aktif & Beroperasi</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E4ECE8] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsKantorModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
                  <span>Kembali / Batal</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan Kantor SAR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: FORM TAMBAH / UBAH AKUN ADMIN KANTOR SAR */}
      {/* ==================================================================== */}
      {isAdminModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2B24]/50 p-3 sm:p-4 overflow-y-auto overscroll-contain">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                  <UserCog className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {editingAdmin ? 'Ubah Akun Admin Kantor' : 'Buat Akun Admin Kantor Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Penetapan Administrator Tingkat Kantor SAR</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal akun admin kantor"
                onClick={() => setIsAdminModalOpen(false)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdmin} className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              {/* Pilih Kantor SAR */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Kantor SAR Penugasan <span className="text-rose-500">*</span>
                </label>
                <select
                  value={adminKantorId}
                  onChange={(e) => setAdminKantorId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-bold transition-colors"
                >
                  {kantors.map((k: Kantor) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} ({k.kode})
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Admin Kantor ini hanya dapat mengelola data dan Admin Biro pada kantor yang dipilih.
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
                  placeholder="Contoh: Mayor (SAR) Andi Muhammad, S.Sos."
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
                    placeholder="Contoh: 198305122008121002"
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
                    placeholder="Contoh: Kepala Bagian Tata Usaha"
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
                    placeholder="admin.kantor@basarnas.go.id"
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
                    placeholder="Contoh: 081244556677"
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
                    placeholder={editingAdmin ? 'Kosongkan jika tidak ingin mengubah kata sandi' : 'Masukkan kata sandi...'}
                    required={!editingAdmin}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-900 font-mono transition-colors"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4ECE8] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
                  <span>Kembali / Batal</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white font-bold text-xs shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan Akun Admin Kantor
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
