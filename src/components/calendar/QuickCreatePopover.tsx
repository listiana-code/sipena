// ====================================================================
// QUICK CREATE POPOVER / MODAL PENJADWALAN CEPAT
// Validasi bentrok jadwal real-time, link Meet otomatis, ruangan offline
// ====================================================================

import React, { useState, useMemo } from 'react';
import { X, Calendar, Clock, Video, MapPin, AlertTriangle, ShieldCheck } from 'lucide-react';
import { UserProfile, MasterLocation, SessionMethod, Session } from '../../lib/types';
import { checkScheduleConflict } from '../../lib/scheduleConflict';
import { db } from '../../lib/storage';

interface QuickCreatePopoverProps {
  initialDate?: string;
  initialTime?: string;
  employees: UserProfile[];
  psychologists: UserProfile[];
  locations: MasterLocation[];
  onClose: () => void;
  onSave: (sessionData: Partial<Session>, notifyWhatsApp: boolean) => void;
}

export const QuickCreatePopover: React.FC<QuickCreatePopoverProps> = ({
  initialDate = new Date().toISOString().split('T')[0],
  initialTime = '09:00',
  employees,
  psychologists,
  locations,
  onClose,
  onSave,
}) => {
  const [pegawaiId, setPegawaiId] = useState(employees[0]?.id || '');
  const [psikologId, setPsikologId] = useState(psychologists[0]?.id || '');
  const [tanggal, setTanggal] = useState(initialDate);
  const [jamMulai, setJamMulai] = useState(initialTime);
  const [durasiMenit, setDurasiMenit] = useState(60);
  const [metode, setMetode] = useState<SessionMethod>('online');
  const [platformOnline, setPlatformOnline] = useState('Google Meet');
  const [linkMeeting, setLinkMeeting] = useState('https://meet.google.com/basarnas-sar-konseling');
  const [kantor, setKantor] = useState(locations[0]?.nama || '');
  const [lantai, setLantai] = useState(locations[0]?.lantai || '');
  const [ruangan, setRuangan] = useState(locations[0]?.ruangan || '');
  const [catatanAdmin, setCatatanAdmin] = useState('');
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(true);
  const [overrideWarnings, setOverrideWarnings] = useState(false);

  // Hitung jam selesai otomatis berdasarkan jam mulai + durasi
  const jamSelesai = useMemo(() => {
    const [h, m] = jamMulai.split(':').map(Number);
    const totalMinutes = h * 60 + (m || 0) + durasiMenit;
    const endH = Math.floor(totalMinutes / 60) % 24;
    const endM = totalMinutes % 60;
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  }, [jamMulai, durasiMenit]);

  // Validasi bentrok jadwal real-time
  const conflictResult = useMemo(() => {
    return checkScheduleConflict({
      psikologId,
      pegawaiId,
      tanggal,
      jamMulai,
      jamSelesai,
      metode,
      existingSessions: db.getSessions(),
      psikologAvailabilities: db.getAvailabilities(),
      psikologTimeOffs: db.getTimeOffs(),
      blockedDates: db.getBlockedDates(),
      operationalHours: { start: '08:00', end: '17:00' },
      workingDays: [1, 2, 3, 4, 5],
    });
  }, [psikologId, pegawaiId, tanggal, jamMulai, jamSelesai, metode]);

  const handleGenerateMeet = () => {
    const randCode = Math.random().toString(36).substring(2, 5) + '-' + Math.random().toString(36).substring(2, 6) + '-' + Math.random().toString(36).substring(2, 5);
    setLinkMeeting(`https://meet.google.com/${randCode}`);
  };

  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!pegawaiId || !psikologId) {
      setFormError('Harap pastikan data Pegawai dan Psikolog Penanggung Jawab sudah terdaftar dan dipilih.');
      return;
    }

    if (conflictResult.hasConflict && !overrideWarnings) {
      setFormError('Harap periksa bentrok jadwal atau centang konfirmasi penimpaan admin di atas.');
      return;
    }

    const sessionPayload: Partial<Session> = {
      kode_sesi: `SES-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      pegawai_id: pegawaiId,
      psikolog_id: psikologId,
      tanggal,
      jam_mulai: jamMulai,
      jam_selesai: jamSelesai,
      durasi_menit: durasiMenit,
      metode,
      platform_online: metode === 'online' ? platformOnline : undefined,
      link_meeting: metode === 'online' ? linkMeeting : undefined,
      lokasi_offline: metode === 'offline' ? (kantor.trim() || 'Kantor SAR') : undefined,
      gedung: metode === 'offline' ? (kantor.trim() || 'Kantor SAR') : undefined,
      lantai: metode === 'offline' ? (lantai.trim() || '-') : undefined,
      ruangan: metode === 'offline' ? (ruangan.trim() || 'Ruang Konseling SAR') : undefined,
      status: 'dikonfirmasi',
      catatan_admin: catatanAdmin,
    };

    onSave(sessionPayload, notifyWhatsApp);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Jadwalkan Sesi Konseling Baru"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 overscroll-contain"
    >
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#E4ECE8] bg-[#F7FBF9] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1D9B7E] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 truncate">
              Jadwalkan Sesi Konseling Baru
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal jadwalkan sesi"
            className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
          {/* Pegawai */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pilih Pegawai (Klien)
            </label>
            <select
              value={pegawaiId}
              onChange={(e) => setPegawaiId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
            >
              {employees.length === 0 ? (
                <option value="">-- Belum ada Pegawai terdaftar --</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama_lengkap} - NIP: {emp.nip} ({emp.unit_kerja})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Psikolog */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tugaskan Psikolog Penanggung Jawab
            </label>
            <select
              value={psikologId}
              onChange={(e) => setPsikologId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
            >
              {psychologists.length === 0 ? (
                <option value="">-- Belum ada Psikolog terdaftar --</option>
              ) : (
                psychologists.map((psi) => (
                  <option key={psi.id} value={psi.id}>
                    {psi.nama_lengkap} ({psi.spesialisasi || 'Psikolog Klinis'})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Tanggal & Waktu */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Sesi
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jam Mulai
              </label>
              <input
                type="time"
                value={jamMulai}
                onChange={(e) => setJamMulai(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Durasi
              </label>
              <select
                value={durasiMenit}
                onChange={(e) => setDurasiMenit(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              >
                <option value={45}>45 Menit</option>
                <option value={60}>60 Menit (Standar)</option>
                <option value={90}>90 Menit</option>
                <option value={120}>120 Menit</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Jam perkiraan: <span className="font-semibold text-slate-800">{jamMulai} - {jamSelesai} WIB</span>
          </div>

          {/* Metode */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Metode Konseling
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMetode('online')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  metode === 'online'
                    ? 'border-[#1D9B7E] bg-[#EAF7F2] text-emerald-800'
                    : 'border-[#E4ECE8] text-slate-600 hover:bg-[#F7FBF9]'
                }`}
              >
                <Video className="h-4 w-4" />
                <span>Online (Daring)</span>
              </button>
              <button
                type="button"
                onClick={() => setMetode('offline')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  metode === 'offline'
                    ? 'border-[#1D9B7E] bg-[#EAF7F2] text-emerald-800'
                    : 'border-[#E4ECE8] text-slate-600 hover:bg-[#F7FBF9]'
                }`}
              >
                <MapPin className="h-4 w-4" />
                <span>Offline (Tatap Muka)</span>
              </button>
            </div>
          </div>

          {/* Field Spesifik Online / Offline */}
          {metode === 'online' ? (
            <div className="space-y-2 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700">
                  Tautan Video Conference
                </label>
                <button
                  type="button"
                  onClick={handleGenerateMeet}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Buat Link Meet Otomatis
                </button>
              </div>
              <input
                type="url"
                value={linkMeeting}
                onChange={(e) => setLinkMeeting(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700"
              />
            </div>
          ) : (
            <div className="space-y-3 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 border-b border-[#E4ECE8] pb-1.5">
                <MapPin className="h-4 w-4 text-emerald-700" />
                <span>Rincian Lokasi Tatap Muka (Offline)</span>
              </div>

              {/* Input Kantor Mana */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Kantor Mana
                  </label>
                  <span className="text-[10px] text-slate-400">Pilih atau ketik langsung</span>
                </div>
                <input
                  type="text"
                  list="list-kantor-basarnas"
                  value={kantor}
                  onChange={(e) => setKantor(e.target.value)}
                  placeholder="Contoh: Kantor Pusat BASARNAS Kemayoran"
                  required
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700"
                />
                <datalist id="list-kantor-basarnas">
                  <option value="Kantor Pusat BASARNAS (Jl. Angkasa Kemayoran)" />
                  <option value="Kantor SAR Kelas A Jakarta (Sunter)" />
                  <option value="Kantor SAR Kelas A Surabaya" />
                  <option value="Kantor SAR Kelas A Medan" />
                  <option value="Kantor SAR Kelas A Semarang" />
                  <option value="Kantor SAR Kelas B Denpasar" />
                  <option value="Kantor SAR Kelas B Makassar" />
                  <option value="Kantor SAR Kelas B Balikpapan" />
                  <option value="Kantor SAR Kelas B Natuna" />
                  <option value="Pos SAR Banten / Selat Sunda" />
                </datalist>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[
                    'Kantor Pusat Kemayoran',
                    'Kantor SAR Jakarta',
                    'Kantor SAR Surabaya',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setKantor(preset)}
                      className={`text-[10px] px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                        kantor === preset
                          ? 'bg-teal-100 text-teal-800 border-teal-300 font-bold'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid 2 Kolom: Lantai Berapa & Ruangan Apa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Lantai Berapa */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lantai Berapa
                  </label>
                <input
                  type="text"
                  list="list-lantai-basarnas"
                  value={lantai}
                  onChange={(e) => setLantai(e.target.value)}
                  placeholder="Contoh: Lantai 2"
                  required
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700"
                />
                <datalist id="list-lantai-basarnas">
                  <option value="Lantai Dasar" />
                  <option value="Lantai 1" />
                  <option value="Lantai 2" />
                  <option value="Lantai 3" />
                  <option value="Lantai 4" />
                  <option value="Lantai 5" />
                </datalist>
                <div className="flex flex-wrap gap-1 mt-1">
                  {['Lantai 1', 'Lantai 2', 'Lantai 3'].map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLantai(l)}
                      className={`text-[10px] px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                        lantai === l
                          ? 'bg-[#EAF7F2] text-emerald-800 border-emerald-300 font-bold'
                          : 'bg-white text-slate-600 border-[#E4ECE8] hover:bg-[#F7FBF9]'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ruangan Apa */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ruangan Apa
                </label>
                <input
                  type="text"
                  list="list-ruangan-basarnas"
                  value={ruangan}
                  onChange={(e) => setRuangan(e.target.value)}
                  placeholder="Contoh: Ruang Konseling Psikologis"
                  required
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700"
                />
                <datalist id="list-ruangan-basarnas">
                  <option value="Ruang Konseling & Relaksasi SAR" />
                  <option value="Ruang Psikologi Klinis" />
                  <option value="Ruang Konsultasi Rescuer" />
                  <option value="Ruang Medis & Kesehatan Jiwa" />
                  <option value="Ruang Rapat Penanganan Khusus" />
                </datalist>
                <div className="flex flex-wrap gap-1 mt-1">
                  {['Ruang Konseling SAR', 'Ruang Psikologi'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRuangan(r)}
                      className={`text-[10px] px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                        ruangan === r
                          ? 'bg-[#EAF7F2] text-emerald-800 border-emerald-300 font-bold'
                          : 'bg-white text-slate-600 border-[#E4ECE8] hover:bg-[#F7FBF9]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Catatan Admin */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Catatan Instruksi Tambahan (Opsional)
          </label>
          <input
            type="text"
            value={catatanAdmin}
            onChange={(e) => setCatatanAdmin(e.target.value)}
            placeholder="Contoh: Penanganan trauma SAR prioritas atau arahan pakaian dinas"
            className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
          />
        </div>

          {/* Validasi Bentrok Jadwal Real-time */}
          {(conflictResult.hasConflict || conflictResult.warnings.length > 0) && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span>Peringatan Validasi Jadwal:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-amber-700">
                {conflictResult.conflicts.map((c, i) => (
                  <li key={`conf-${i}`} className="font-medium text-rose-600">
                    {c}
                  </li>
                ))}
                {conflictResult.warnings.map((w, i) => (
                  <li key={`warn-${i}`}>{w}</li>
                ))}
              </ul>

              {conflictResult.hasConflict && (
                <label className="flex items-center gap-2 pt-1 font-medium text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overrideWarnings}
                    onChange={(e) => setOverrideWarnings(e.target.checked)}
                    className="rounded border-amber-400 text-emerald-700 focus:ring-emerald-700"
                  />
                  <span>Saya memahami bentrok jadwal di atas dan tetap menjadwalkan (Wewenang Admin).</span>
                </label>
              )}
            </div>
          )}

          {/* Checkbox Kirim Notifikasi WhatsApp */}
          <label className="flex items-center gap-2 pt-1 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyWhatsApp}
              onChange={(e) => setNotifyWhatsApp(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
            />
            <span>Kirim notifikasi jadwal otomatis via WhatsApp ke Pegawai dan Psikolog</span>
          </label>

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-5 py-3.5 border-t border-[#E4ECE8] bg-[#F7FBF9] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-xs font-medium text-slate-700 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Simpan Jadwal Sesi
          </button>
        </div>
      </div>
    </div>
  );
};
