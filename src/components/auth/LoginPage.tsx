// ====================================================================
// HALAMAN AUTENTIKASI RESMI SISTEM KONSELING BASARNAS
// 1. Login Pegawai & Admin: Menggunakan NIP Resmi
// 2. Login Psikolog: Menggunakan Nomor SIPP / STR Terdaftar dari Admin
// 3. Registrasi Mandiri: Khusus Pegawai (Psikolog didaftarkan oleh Admin)
// ====================================================================

import React, { useState } from 'react';
import {
  Shield,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  PhoneCall,
  CheckCircle,
  UserPlus,
  Check,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { db } from '../../lib/storage';
import { UserProfile } from '../../lib/types';
import { verifyPassword, hashPassword } from '../../lib/encryption';

interface LoginPageProps {
  onLogin: (userId: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginRoleTab, setLoginRoleTab] = useState<'pegawai_admin' | 'psikolog'>('pegawai_admin');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);

  const [kantorList] = useState(() => db.getKantors().filter((k) => k.status_aktif));
  const [regKantorId, setRegKantorId] = useState<string>(() => db.getKantors().filter((k) => k.status_aktif)[0]?.id || '');
  const [regBiroId, setRegBiroId] = useState<string>(() => {
    const firstKantor = db.getKantors().filter((k) => k.status_aktif)[0];
    if (!firstKantor) return '';
    const biros = db.getBiros(firstKantor.id).filter((b) => b.status_aktif);
    return biros[0]?.id || '';
  });

  const [regNama, setRegNama] = useState('');
  const [regNip, setRegNip] = useState('');
  const [regJabatan, setRegJabatan] = useState('');
  const [regUnitKerja, setRegUnitKerja] = useState(() => {
    const firstKantor = db.getKantors().filter((k) => k.status_aktif)[0];
    if (!firstKantor) return '';
    const firstBiro = db.getBiros(firstKantor.id).filter((b) => b.status_aktif)[0];
    return firstBiro ? `${firstKantor.nama} - ${firstBiro.nama}` : firstKantor.nama;
  });
  const [regJenisKelamin, setRegJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [regNoWa, setRegNoWa] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');
  const [regIsSubmitting, setRegIsSubmitting] = useState(false);

  const handleKantorChange = (kId: string) => {
    setRegKantorId(kId);
    const bList = db.getBiros(kId).filter((b) => b.status_aktif);
    const firstBiro = bList[0];
    setRegBiroId(firstBiro ? firstBiro.id : '');
    const kObj = db.getKantors().find((k) => k.id === kId);
    if (kObj) {
      setRegUnitKerja(firstBiro ? `${kObj.nama} - ${firstBiro.nama}` : kObj.nama);
    }
  };

  const handleBiroChange = (bId: string) => {
    setRegBiroId(bId);
    const kObj = db.getKantors().find((k) => k.id === regKantorId);
    const bObj = db.getBiros(regKantorId).find((b) => b.id === bId);
    if (kObj && bObj) {
      setRegUnitKerja(`${kObj.nama} - ${bObj.nama}`);
    }
  };

  const passwordRules = [
    { id: 'length', label: 'Minimal 8 karakter', valid: regPassword.length >= 8 },
    { id: 'letter', label: 'Mengandung huruf (A-Z / a-z)', valid: /[A-Za-z]/.test(regPassword) },
    { id: 'number', label: 'Mengandung angka (0-9)', valid: /[0-9]/.test(regPassword) },
    { id: 'uppercase', label: 'Huruf besar (opsional)', valid: /[A-Z]/.test(regPassword) },
    { id: 'symbol', label: 'Simbol khusus (opsional)', valid: /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(regPassword) },
  ];

  const validCount = passwordRules.filter((r) => r.valid).length;
  const isPasswordFullyValid =
    regPassword.length >= 8 && /[A-Za-z]/.test(regPassword) && /[0-9]/.test(regPassword);

  const generateStrongPassword = () => {
    const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lowers = 'abcdefghijkmnpqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '!@#$%&*';
    const pick = (str: string) => str[Math.floor(Math.random() * str.length)];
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
    const generated = chars.sort(() => Math.random() - 0.5).join('');
    setRegPassword(generated);
    setRegConfirmPassword(generated);
  };

  const handleSwitchLoginTab = (tab: 'pegawai_admin' | 'psikolog') => {
    setLoginRoleTab(tab);
    setErrorMsg('');
    setSuccessMsg('');
    setIdentifier('');
    setPassword('');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const now = Date.now();
    if (lockoutUntil > now) {
      const remainingSeconds = Math.ceil((lockoutUntil - now) / 1000);
      setErrorMsg(`Akses Dibekukan: Terlalu banyak percobaan masuk yang salah. Silakan tunggu ${remainingSeconds} detik sebelum mencoba lagi.`);
      return;
    }

    setIsLoading(true);
    const profiles = db.getProfiles();
    const trimmedInput = identifier.trim().toLowerCase();

    if (loginRoleTab === 'psikolog') {
      const psikologUser = profiles.find((p) => {
        if (p.role !== 'psikolog') return false;
        const userStrSip = (p.str_sip || '').trim().toLowerCase();
        return userStrSip === trimmedInput;
      });

      if (!psikologUser) {
        setIsLoading(false);
        setErrorMsg(
          'Nomor SIPP / STR tidak ditemukan dalam basis data Psikolog BASARNAS. Psikolog tidak dapat registrasi mandiri, pastikan nomor SIPP / STR Anda sudah didaftarkan resmi oleh Administrator.'
        );
        return;
      }

      const validPassword = await verifyPassword(
        password,
        psikologUser.password_hash,
        psikologUser.password
      );

      setIsLoading(false);

      if (!validPassword) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setLockoutUntil(Date.now() + 60000);
          setErrorMsg('Keamanan: Terlalu banyak percobaan gagal (5x). Akun dibekukan sementara selama 60 detik.');
        } else {
          setErrorMsg(`Kata sandi yang Anda masukkan salah. Sisa kesempatan: ${5 - nextAttempts} kali.`);
        }
        return;
      }

      if (psikologUser.status_akun === 'dinonaktifkan') {
        setErrorMsg('Akun Psikolog Anda telah dinonaktifkan oleh Administrator. Hubungi Biro Kepegawaian BASARNAS.');
        return;
      }

      setFailedAttempts(0);
      setLockoutUntil(0);
      onLogin(psikologUser.id);
    } else {
      const cleanNip = identifier.replace(/\D/g, '').slice(0, 18);
      if (!/^\d{1,18}$/.test(cleanNip)) {
        setIsLoading(false);
        setErrorMsg('Format NIP harus berupa angka (maksimal 18 digit).');
        return;
      }

      const user = profiles.find((p) => p.nip === cleanNip);

      if (!user) {
        setIsLoading(false);
        setErrorMsg(
          'NIP tidak terdaftar dalam sistem BASARNAS. Bagi personel SAR / Pegawai baru, silakan gunakan tab "Daftar Pegawai Baru".'
        );
        return;
      }

      if (user.role === 'psikolog') {
        setIsLoading(false);
        setErrorMsg(
          'Akun Psikolog Klinis wajib masuk menggunakan Nomor SIPP / STR. Silakan beralih ke tab "Psikolog Klinis (SIPP/STR)".'
        );
        return;
      }

      const validPassword = await verifyPassword(
        password,
        user.password_hash,
        user.password
      );

      setIsLoading(false);

      if (!validPassword) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setLockoutUntil(Date.now() + 60000);
          setErrorMsg('Keamanan: Terlalu banyak percobaan gagal (5x). Akun dibekukan sementara selama 60 detik.');
        } else {
          setErrorMsg(`Kata sandi yang Anda masukkan salah. Sisa kesempatan: ${5 - nextAttempts} kali.`);
        }
        return;
      }

      if (user.status_akun === 'menunggu_persetujuan') {
        setErrorMsg(
          'Pendaftaran akun Pegawai Anda sedang menunggu persetujuan Administrator Biro Kepegawaian BASARNAS. Notifikasi WhatsApp akan dikirimkan begitu akun disetujui.'
        );
        return;
      }

      if (user.status_akun === 'ditolak') {
        setErrorMsg('Pendaftaran akun Pegawai Anda ditolak. Hubungi Administrator Biro Kepegawaian BASARNAS.');
        return;
      }

      if (user.status_akun === 'dinonaktifkan') {
        setErrorMsg('Akun Anda sedang dinonaktifkan oleh Administrator BASARNAS.');
        return;
      }

      setFailedAttempts(0);
      setLockoutUntil(0);
      onLogin(user.id);
    }
  };

  const handleRegisterPegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');

    if (
      !regNama.trim() ||
      !regNip.trim() ||
      !regJabatan.trim() ||
      !regUnitKerja.trim() ||
      !regNoWa.trim() ||
      !regEmail.trim()
    ) {
      setRegErrorMsg('Harap lengkapi semua kolom pendaftaran yang bertanda wajib (*).');
      return;
    }

    const cleanNip = regNip.trim();
    if (!/^\d{1,18}$/.test(cleanNip)) {
      setRegErrorMsg('Format NIP harus berupa angka dengan batas maksimal 18 digit.');
      return;
    }

    if (!isPasswordFullyValid) {
      setRegErrorMsg('Kata sandi minimal 8 karakter dan wajib mengandung huruf serta angka.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('Konfirmasi kata sandi tidak cocok. Harap periksa kembali.');
      return;
    }

    const existing = db.getProfiles().find(
      (p) =>
        p.nip.toLowerCase() === cleanNip.toLowerCase() ||
        p.email.toLowerCase() === regEmail.trim().toLowerCase()
    );

    if (existing) {
      setRegErrorMsg(`Akun dengan NIP "${cleanNip}" atau Email "${regEmail}" sudah terdaftar sebelumnya dalam sistem.`);
      return;
    }

    setRegIsSubmitting(true);

    try {
      const hashedPassword = await hashPassword(regPassword);
      // Pendaftaran mandiri pegawai langsung aktif tanpa perlu persetujuan admin
      const newEmployee: UserProfile = {
        id: `pegawai_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        nip: cleanNip,
        nama_lengkap: regNama.trim(),
        email: regEmail.trim(),
        no_wa: regNoWa.trim(),
        no_wa_terverifikasi: false,
        role: 'pegawai',
        unit_kerja: regUnitKerja.trim(),
        pangkat_golongan: 'Penata Muda (III/a)',
        jabatan: regJabatan.trim(),
        jenis_kelamin: regJenisKelamin,
        status_akun: 'aktif',
        kantor_id: regKantorId || undefined,
        biro_id: regBiroId || null,
        custom_data: {
          terdaftar_mandiri: true,
          tanggal_daftar: new Date().toISOString(),
        },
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
        password: '',
        password_hash: hashedPassword,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      db.saveProfile(newEmployee);

      const adminTargets = db.getProfiles().filter(
        (p) =>
          p.status_akun === 'aktif' &&
          (p.role === 'super_admin' ||
            (p.role === 'admin_kantor' && regKantorId && p.kantor_id === regKantorId) ||
            ((p.role === 'admin_biro' || p.role === 'admin') && regBiroId && p.biro_id === regBiroId))
      );
      const targetIds = adminTargets.length > 0 ? adminTargets.map((a) => a.id) : ['user-admin-01'];
      targetIds.forEach((adminId) => {
        db.saveNotification({
          id: `notif_reg_${Date.now()}_${adminId}`,
          user_id: adminId,
          tipe: 'info',
          judul: 'Pendaftaran Pegawai Baru Berhasil',
          pesan: `${newEmployee.nama_lengkap} (NIP: ${newEmployee.nip}) telah mendaftar mandiri ke SIPENA dan akun langsung aktif.`,
          tautan: '/admin/akun',
          is_read: false,
          created_at: new Date().toISOString(),
        });
      });

      window.dispatchEvent(new Event('basarnas_profile_updated'));
      setRegIsSubmitting(false);

      const registeredPassword = regPassword;
      setRegNama('');
      setRegNip('');
      setRegJabatan('');
      setRegUnitKerja('');
      setRegNoWa('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');

      setAuthMode('login');
      setLoginRoleTab('pegawai_admin');
      setIdentifier(newEmployee.nip);
      setPassword(registeredPassword);
      setSuccessMsg(
        `Pendaftaran akun pegawai "${newEmployee.nama_lengkap}" berhasil dan langsung aktif tanpa perlu persetujuan admin. Klik "Masuk ke Sistem" untuk melanjutkan.`
      );
    } catch (err: any) {
      setRegErrorMsg(`Gagal memproses pendaftaran: ${err?.message || 'Kesalahan sistem'}`);
      setRegIsSubmitting(false);
    }
  };

  const handleQuickLoginUser = (userId: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    const profiles = db.getProfiles();
    const user = profiles.find((p) => p.id === userId && p.status_akun === 'aktif');

    if (user) {
      if (user.role === 'psikolog') {
        setLoginRoleTab('psikolog');
        setIdentifier(user.str_sip || '');
      } else {
        setLoginRoleTab('pegawai_admin');
        setIdentifier(user.nip);
      }
      onLogin(user.id);
    }
  };

  const ROLE_QUICK_LABELS: Record<string, string> = {
    super_admin: 'Super Admin',
    admin_kantor: 'Admin Kantor',
    admin_biro: 'Admin Biro',
    admin: 'Admin',
    psikolog: 'Psikolog Klinis',
    pegawai: 'Pegawai',
  };

  const quickUsers = db
    .getProfiles()
    .filter((p) => p.status_akun === 'aktif')
    .map((p) => ({
      id: p.id,
      role: ROLE_QUICK_LABELS[p.role] || p.role,
      scope: `${p.nama_lengkap} (${p.role === 'psikolog' ? p.str_sip || p.nip : p.nip})`,
    }));

  const appSettings = db.getSettings();

  return (
    <div className="min-h-screen bg-[#F4F8F6] flex flex-col justify-between text-slate-900">
      <header className="h-16 border-b border-[#E4ECE8] bg-white px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {appSettings.identitas?.logo_url ? (
            <img
              src={appSettings.identitas.logo_url}
              alt={appSettings.identitas?.nama_aplikasi || 'SIPENA'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl object-contain shrink-0 bg-white border border-[#E4ECE8] p-0.5"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#23B091] text-white font-bold text-xs tracking-wider shrink-0">
              {appSettings.identitas?.logo_teks || 'SAR'}
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
              {appSettings.identitas?.nama_aplikasi || 'SIPENA'}
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline text-xs text-slate-500">
              Biro Kepegawaian dan Organisasi BASARNAS
            </span>
          </div>
        </div>

        <a
          href="tel:115"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-800 transition-colors"
        >
          <PhoneCall className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          <span>Siaga SAR 115</span>
        </a>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Kolom Kiri: Brief Institusional & Akses Simulasi */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-emerald-800">
                Badan Nasional Pencarian dan Pertolongan
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
                Portal Layanan Konseling Psikologis Personel SAR
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sistem informasi internal untuk pengajuan konseling, penjadwalan psikolog klinis, catatan pemulihan pasca operasi, dan penerbitan surat rujukan medis secara rahasia.
              </p>
            </div>

            <div className="border-t border-[#E4ECE8] pt-5 space-y-3 text-xs text-slate-600">
              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <span className="font-semibold text-slate-900 block">Pegawai & Administrator</span>
                  <span>Masuk menggunakan NIP resmi ASN (maksimal 18 digit angka).</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900 block">Psikolog Klinis</span>
                  <span>Masuk menggunakan nomor SIPP / STR yang terdaftar melalui Admin Biro.</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900 block">Kerahasiaan Data</span>
                  <span>Catatan konseling dilindungi kode etik psikologi HIMPSI dan akses terbatas per unit kerja.</span>
                </div>
              </div>
            </div>

            {/* Pemilih Akses Akun Terdaftar */}
            <div className="bg-white border border-[#E4ECE8] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E4ECE8] bg-[#F2F7F5]">
                <h2 className="text-xs font-semibold text-slate-800">
                  Akses Akun Aktif Terdaftar ({quickUsers.length})
                </h2>
              </div>
              <div className="divide-y divide-[#E4ECE8]">
                {quickUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleQuickLoginUser(u.id)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#EFF8F4] transition-colors group"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 pr-2">
                      <span className="text-xs font-semibold text-slate-900 group-hover:text-emerald-800 shrink-0">
                        {u.role}
                      </span>
                      <span className="text-slate-300 shrink-0">·</span>
                      <span className="text-xs text-slate-500 font-mono truncate block">
                        {u.scope}
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-800 shrink-0" />
                  </button>
                ))}
              </div>
              <div className="px-4 py-2.5 bg-[#F4F8F6] border-t border-[#E4ECE8] text-[11px] text-slate-500 leading-relaxed">
                {quickUsers.length <= 1
                  ? 'Saat ini hanya akun Super Admin yang tersedia. Masuk sebagai Super Admin untuk menambahkan Kantor SAR, Biro, Admin, Psikolog, atau gunakan tab Daftar Pegawai Baru.'
                  : 'Daftar di atas menampilkan akun aktif yang tersimpan dalam sistem.'}
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Panel Autentikasi & Registrasi */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
            <div className="grid grid-cols-2 border-b border-[#E4ECE8] bg-[#F2F7F5] p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 border border-[#E4ECE8]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className="h-4 w-4 text-emerald-700" />
                <span>Masuk ke Portal</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-slate-900 border border-[#E4ECE8]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="h-4 w-4 text-emerald-700" />
                <span>Daftar Pegawai Baru</span>
              </button>
            </div>

            {authMode === 'login' ? (
              <div>
                <div className="px-6 sm:px-8 pt-6 pb-5 border-b border-[#E4ECE8]">
                  <h2 className="text-lg font-bold text-slate-900">
                    Masuk ke SIPENA BASARNAS
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Pilih jenis akun sesuai kredensial dinas Anda.
                  </p>

                  <div className="mt-4 p-1 bg-[#F2F7F5] rounded-xl border border-[#E4ECE8] grid grid-cols-1 sm:grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => handleSwitchLoginTab('pegawai_admin')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        loginRoleTab === 'pegawai_admin'
                          ? 'bg-white text-slate-900 border border-[#E4ECE8]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <User className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Pegawai & Admin (NIP)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchLoginTab('psikolog')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        loginRoleTab === 'psikolog'
                          ? 'bg-[#12382F] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      <span>Psikolog Klinis (SIPP/STR)</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleFormSubmit} className="p-6 sm:p-8 space-y-4 text-xs sm:text-sm">
                  {successMsg && (
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{successMsg}</span>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{errorMsg}</span>
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                      <label htmlFor="loginIdentifier" className="block text-xs font-semibold text-slate-800">
                        {loginRoleTab === 'psikolog'
                          ? 'Nomor SIPP / STR Psikolog'
                          : 'NIP Resmi Pegawai / Administrator (Maks. 18 Digit)'}
                      </label>
                      {loginRoleTab === 'psikolog' ? (
                        <span className="text-[11px] text-slate-500">
                          Terdaftar oleh Admin
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {identifier.length}/18 digit
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      {loginRoleTab === 'psikolog' ? (
                        <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      ) : (
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      )}

                      <input
                        id="loginIdentifier"
                        type="text"
                        inputMode={loginRoleTab === 'psikolog' ? 'text' : 'numeric'}
                        maxLength={loginRoleTab === 'psikolog' ? undefined : 18}
                        value={identifier}
                        onChange={(e) =>
                          setIdentifier(
                            loginRoleTab === 'psikolog'
                              ? e.target.value
                              : e.target.value.replace(/\D/g, '').slice(0, 18)
                          )
                        }
                        placeholder={
                          loginRoleTab === 'psikolog'
                            ? 'Contoh: 1234/SIP-PSIKOLOG/DKI/2020'
                            : 'Contoh: 198501152010121001 (Maks. 18 Digit)'
                        }
                        required
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-lg outline-none font-mono tabular-nums text-xs sm:text-sm font-medium bg-white border border-slate-300 text-slate-900 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition-colors"
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                      {loginRoleTab === 'psikolog'
                        ? 'Psikolog tidak dapat mendaftar mandiri. Gunakan nomor SIPP / STR yang telah didaftarkan oleh Admin Biro Kepegawaian.'
                        : 'Masukkan NIP pegawai atau administrator Anda (hanya angka, maksimal 18 digit).'}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                      <label htmlFor="loginPassword" className="block text-xs font-semibold text-slate-800">
                        Kata Sandi
                      </label>
                      <span className="text-[11px] text-slate-500">
                        Hubungi Admin Biro jika lupa sandi
                      </span>
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="loginPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan kata sandi akun Anda"
                        required
                        className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 text-slate-900 font-medium transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                      />
                      <span>Ingat sesi pada perangkat ini</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`w-full mt-2 py-2.5 rounded-xl text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${
                      loginRoleTab === 'psikolog'
                        ? 'bg-[#12382F] hover:bg-emerald-900'
                        : 'bg-emerald-700 hover:bg-emerald-800'
                    }`}
                  >
                    <span>
                      {isLoading
                        ? 'Memverifikasi...'
                        : loginRoleTab === 'psikolog'
                        ? 'Masuk sebagai Psikolog'
                        : 'Masuk ke Sistem'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <div className="pt-3 text-center border-t border-slate-200">
                    <p className="text-xs text-slate-600">
                      Belum memiliki akun pegawai BASARNAS?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setErrorMsg('');
                          setSuccessMsg('');
                        }}
                        className="font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1"
                      >
                        <span>Daftar Akun Pegawai Baru</span>
                      </button>
                    </p>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                <div className="p-6 sm:px-8 pb-4 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800 mb-3"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Halaman Masuk</span>
                  </button>

                  <h2 className="text-lg font-bold text-slate-900">
                    Pendaftaran Akun Pegawai Baru
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Khusus personel rescuer dan pegawai BASARNAS. Akun Psikolog didaftarkan oleh Admin Biro melalui nomor SIPP / STR.
                  </p>
                </div>

                <form onSubmit={handleRegisterPegawai} className="p-6 sm:p-8 pt-5 space-y-4 text-xs sm:text-sm">
                  {regErrorMsg && (
                    <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{regErrorMsg}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="regNama" className="block text-xs font-semibold text-slate-800 mb-1">
                      Nama Lengkap <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="regNama"
                      type="text"
                      value={regNama}
                      onChange={(e) => setRegNama(e.target.value)}
                      placeholder="Contoh: Nama Lengkap, S.T."
                      required
                      className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="regNip" className="block text-xs font-semibold text-slate-800">
                        NIP (Nomor Induk Pegawai) <span className="text-rose-600">*</span>
                      </label>
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">{regNip.length}/18 digit</span>
                    </div>
                    <input
                      id="regNip"
                      type="text"
                      inputMode="numeric"
                      maxLength={18}
                      value={regNip}
                      onChange={(e) => setRegNip(e.target.value.replace(/\D/g, '').slice(0, 18))}
                      placeholder="Contoh: 199507112018011003 (Maks. 18 Digit)"
                      required
                      className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900 font-mono tabular-nums"
                    />
                  </div>

                  {kantorList.length === 0 ? (
                    <div className="p-3 bg-[#F4F8F6] border border-[#E4ECE8] rounded-xl text-[11px] text-slate-600">
                      Belum ada Kantor SAR terdaftar oleh Super Admin. Silakan isi nama unit kerja lengkap Anda pada kolom di bawah ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#F4F8F6] border border-[#E4ECE8] rounded-xl">
                      <div>
                        <label htmlFor="regKantor" className="block text-xs font-semibold text-slate-800 mb-1">
                          Kantor SAR <span className="text-rose-600">*</span>
                        </label>
                        <select
                          id="regKantor"
                          value={regKantorId}
                          onChange={(e) => handleKantorChange(e.target.value)}
                          required
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg outline-none font-medium text-xs text-slate-900 focus:border-emerald-700"
                        >
                          {kantorList.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.nama} ({k.kode})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="regBiro" className="block text-xs font-semibold text-slate-800 mb-1">
                          Biro / Seksi
                        </label>
                        <select
                          id="regBiro"
                          value={regBiroId}
                          onChange={(e) => handleBiroChange(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg outline-none font-medium text-xs text-slate-900 focus:border-emerald-700"
                        >
                          {(() => {
                            const biroOptions = db.getBiros(regKantorId).filter((b) => b.status_aktif);
                            if (biroOptions.length === 0) {
                              return <option value="">-- Belum ada Biro --</option>;
                            }
                            return biroOptions.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.nama}
                              </option>
                            ));
                          })()}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="regJabatan" className="block text-xs font-semibold text-slate-800 mb-1">
                        Jabatan <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="regJabatan"
                        type="text"
                        value={regJabatan}
                        onChange={(e) => setRegJabatan(e.target.value)}
                        placeholder="Contoh: Rescuer Mahir"
                        required
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="regUnitKerja" className="block text-xs font-semibold text-slate-800 mb-1">
                        Unit Kerja Lengkap <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="regUnitKerja"
                        type="text"
                        value={regUnitKerja}
                        onChange={(e) => setRegUnitKerja(e.target.value)}
                        placeholder="Contoh: Kantor SAR / Seksi Operasi"
                        required
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-800 mb-1">
                      Jenis Kelamin <span className="text-rose-600">*</span>
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Laki-laki', 'Perempuan'] as const).map((jk) => (
                        <button
                          key={jk}
                          type="button"
                          onClick={() => setRegJenisKelamin(jk)}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                            regJenisKelamin === jk
                              ? 'bg-emerald-50 border-emerald-700 text-emerald-900'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {jk}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="regNoWa" className="block text-xs font-semibold text-slate-800 mb-1">
                        Nomor WhatsApp <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="regNoWa"
                        type="tel"
                        value={regNoWa}
                        onChange={(e) => setRegNoWa(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        required
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900 font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label htmlFor="regEmail" className="block text-xs font-semibold text-slate-800 mb-1">
                        Surel Dinas Aktif <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="regEmail"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="pegawai@basarnas.go.id"
                        required
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-[#F4F8F6] border border-[#E4ECE8] rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <label htmlFor="regPassword" className="text-xs font-semibold text-slate-800">
                        Kata Sandi Baru <span className="text-rose-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={generateStrongPassword}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Buat Otomatis</span>
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        id="regPassword"
                        type={regShowPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 8 karakter dengan huruf, angka, dan simbol"
                        required
                        className="w-full pl-3.5 pr-10 py-2 text-xs rounded-lg outline-none font-mono bg-white border border-slate-300 focus:border-emerald-700 text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setRegShowPassword(!regShowPassword)}
                        aria-label={regShowPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                      >
                        {regShowPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                      {passwordRules.map((r) => (
                        <div
                          key={r.id}
                          className={`flex items-center gap-1.5 ${
                            r.valid ? 'text-emerald-800 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          <Check className={`h-3.5 w-3.5 ${r.valid ? 'text-emerald-700' : 'text-slate-300'}`} />
                          <span>{r.label}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-[#E4ECE8]">
                      <label htmlFor="regConfirmPassword" className="block text-xs font-semibold text-slate-800 mb-1">
                        Ulangi Konfirmasi Kata Sandi <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="regConfirmPassword"
                        type={regShowPassword ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi"
                        required
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-emerald-700 text-slate-900 font-mono text-xs"
                      />
                    </div>
                  </div>

                  {regErrorMsg && (
                    <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{regErrorMsg}</span>
                    </div>
                  )}

                  <div className="pt-1 flex flex-col gap-2">
                    <button
                      type="submit"
                      disabled={regIsSubmitting}
                      className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>{regIsSubmitting ? 'Memproses Pendaftaran...' : 'Daftar Akun Pegawai'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setRegErrorMsg('');
                      }}
                      className="w-full py-2 rounded-xl border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 font-medium text-xs transition-colors"
                    >
                      Sudah memiliki akun? Masuk di sini
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="py-4 px-4 text-center text-xs text-slate-500 border-t border-[#E4ECE8] bg-white">
        <span className="font-semibold text-slate-800">Avignam Jagat Samagram</span>
        <span className="mx-2 text-slate-300">·</span>
        <span>Biro Kepegawaian dan Organisasi BASARNAS Republik Indonesia</span>
      </footer>
    </div>
  );
};
