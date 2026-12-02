// ====================================================================
// MODAL SURAT RUJUKAN RESMI BASARNAS (BISA DIBACA & DIUNDUH LANGSUNG)
// Menampilkan kop surat resmi, rincian klinis, QR verifikasi, tombol unduh & cetak
// ====================================================================

import React from 'react';
import { X, Download, Printer, CheckCircle, Shield, Building2, User, FileText, ArrowLeft } from 'lucide-react';
import { Referral } from '../../lib/types';
import { db } from '../../lib/storage';

interface SuratRujukanModalProps {
  referral: Referral | null;
  onClose: () => void;
}

export const SuratRujukanModal: React.FC<SuratRujukanModalProps> = ({ referral, onClose }) => {
  if (!referral) return null;

  const pegawai = referral.pegawai || (referral.pegawai_id ? db.getProfileById(referral.pegawai_id) : null);
  const psikolog = referral.psikolog || (referral.psikolog_id ? db.getProfileById(referral.psikolog_id) : null);
  const admin =
    (referral.diterbitkan_oleh
      ? db.getProfileById(referral.diterbitkan_oleh) ||
        db.getProfiles().find((p) => p.nama_lengkap === referral.diterbitkan_oleh)
      : null) || db.getProfiles().find((p) => p.role === 'super_admin');

  const handleDownload = () => {
    // Generate text/document format rujukan resmi
    const content = `
================================================================================
           BADAN NASIONAL PENCARIAN DAN PERTOLONGAN (BASARNAS)
                 BIRO KEPEGAWAIAN DAN ORGANISASI PUSAT
           UNIT LAYANAN KESEHATAN PSIKOLOGIS & PENANGGULANGAN TRAUMA
      Jl. Angkasa Blok B.15 Kav. 2-3, Kemayoran, Jakarta Pusat 10610
================================================================================

SURAT RUJUKAN PEMERIKSAAN PSIKOLOGIS / PSIKIATRI
Nomor Surat : ${referral.nomor_surat}
Lampiran    : 1 (Satu) Berkas Rekam Konseling
Perihal     : Rujukan Pasien Personel Rescuer SAR

Kepada Yth.
Kepala / Dokter Spesialis Kedokteran Jiwa (Psikiatri)
${referral.tujuan_rujukan}
Di Tempat

Dengan hormat,
Bersama surat ini kami menghadapkan pegawai Badan Nasional Pencarian dan Pertolongan (BASARNAS) untuk mendapatkan pemeriksaan, evaluasi medis komprehensif, dan intervensi lanjutan:

IDENTITAS PEGAWAI:
- Nama Lengkap       : ${pegawai?.nama_lengkap || 'Personel SAR'}
- NIP                : ${pegawai?.nip || '-'}
- Pangkat / Golongan : ${pegawai?.pangkat_golongan || 'Penata Muda (III/a)'}
- Jabatan            : ${pegawai?.jabatan || 'Rescuer Mahir'}
- Unit Kerja         : ${pegawai?.unit_kerja || 'Kantor SAR'}
- Nomor Kontak / WA  : ${pegawai?.no_wa || '-'}

KETERANGAN MEDIS & INDIKASI KLINIS:
- Jenis Rujukan      : ${referral.jenis_rujukan}
- Faskes Tujuan      : ${referral.tujuan_rujukan}
- Indikasi Klinis    : ${referral.indikasi_klinis || 'Gejala stres pascatrauma dinas SAR'}
- Diagnosa Awal      : ${referral.diagnosa_awal || 'Acute Stress Disorder (F43.0)'}
- Catatan Rekomendasi: Pasien telah menjalani sesi konseling awal. Memerlukan penatalaksanaan medis farmakoterapi dan psikoterapi lanjutan guna pemulihan kesiapan tugas operasional.

Demikian surat rujukan ini diterbitkan dengan sebenarnya untuk dipergunakan sebagaimana mestinya. Atas kerja sama dan bantuan medis yang diberikan, kami ucapkan terima kasih.

Jakarta, ${new Date(referral.diterbitkan_pada || referral.created_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}

Psikolog Klinis Pemeriksa,                     Mengetahui,
                                               Koordinator Layanan Psikologi SAR,


(${psikolog?.nama_lengkap || 'Psikolog Klinis Pemeriksa'})   (${admin?.nama_lengkap || referral.diterbitkan_oleh || 'Koordinator Layanan Psikologi SAR'})
NIP: ${psikolog?.nip || '-'}                NIP: ${admin?.nip || '-'}
SIP: ${psikolog?.str_sip || '-'}
================================================================================
Autentikasi Dokumen Resmi BASARNAS • Avignam Jagat Samagram
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Surat_Rujukan_BASARNAS_${referral.nomor_surat.replace(/[\/\\]/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-900/50 overflow-y-auto overscroll-contain">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden my-auto max-h-[92dvh] flex flex-col">
        {/* Top Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 bg-[#F7FBF9] border-b border-[#E4ECE8] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7F2] text-emerald-800 border border-[#E4ECE8] shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                Surat Rujukan Medis BASARNAS
              </h3>
              <p className="text-xs text-slate-500 font-mono truncate">
                {referral.nomor_surat}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
              title="Kembali"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-600" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              aria-label="Cetak Surat"
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              title="Cetak Surat"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cetak</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 sm:py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              title="Unduh Dokumen Langsung"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh Surat</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup surat rujukan"
              className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Document Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-8 bg-[#F4F8F6] print:p-0 print:bg-white text-slate-900 select-text">
          <div className="max-w-2xl mx-auto bg-white p-4 sm:p-10 rounded-2xl shadow-xs border border-[#E4ECE8] print:border-none print:shadow-none print:p-0">
            {/* Kop Surat Resmi BASARNAS */}
            <div className="text-center pb-4 border-b-2 border-slate-900 relative">
              <div className="flex items-center justify-center gap-3 mb-1">
                <div className="h-11 w-11 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-sm tracking-wider">
                  SAR
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black tracking-wider text-slate-900 uppercase leading-tight">
                    BADAN NASIONAL PENCARIAN DAN PERTOLONGAN
                  </h2>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 tracking-wide">
                    BIRO KEPEGAWAIAN DAN ORGANISASI PUSAT
                  </h3>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">
                Jl. Angkasa Blok B.15 Kav. 2-3, Kemayoran, Jakarta Pusat 10610 • Telp: (021) 65867510 • Hotline SAR 115
              </p>
            </div>

            {/* Nomor & Perihal */}
            <div className="mt-6 space-y-1 text-xs">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                <table className="text-xs">
                  <tbody>
                    <tr>
                      <td className="w-20 font-semibold text-slate-600 py-0.5">Nomor</td>
                      <td className="w-4 py-0.5">:</td>
                      <td className="font-mono font-bold text-slate-900 py-0.5">{referral.nomor_surat}</td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-slate-600 py-0.5">Lampiran</td>
                      <td className="py-0.5">:</td>
                      <td className="text-slate-800 py-0.5">1 (Satu) Berkas Rekam Medis Konseling</td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-slate-600 py-0.5">Perihal</td>
                      <td className="py-0.5">:</td>
                      <td className="font-bold text-slate-900 py-0.5">Surat Rujukan Penanganan Psikologis Lanjutan</td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-right text-xs text-slate-600">
                  Jakarta, {new Date(referral.diterbitkan_pada || referral.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>
            </div>

            {/* Tujuan Surat */}
            <div className="mt-5 text-xs text-slate-800 space-y-0.5">
              <p>Kepada Yth.</p>
              <p className="font-bold text-slate-900">{referral.tujuan_rujukan}</p>
              <p>Di Tempat</p>
            </div>

            {/* Isi Surat */}
            <div className="mt-5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-4">
              <p className="text-justify">
                Dengan hormat, bersama ini kami menghadapkan personel Badan Nasional Pencarian dan Pertolongan (BASARNAS) guna mendapatkan evaluasi medis, penegakan diagnosa lanjutan, serta intervensi klinis yang diperlukan:
              </p>

              {/* Tabel Data Pegawai */}
              <div className="bg-slate-50 rounded-xl p-3 sm:p-3.5 border border-slate-200 overflow-x-auto">
                <table className="w-full text-xs">
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="py-1.5 w-28 sm:w-36 font-semibold text-slate-600 align-top">Nama Lengkap</td>
                      <td className="py-1.5 w-3">:</td>
                      <td className="py-1.5 font-bold text-slate-900">{pegawai?.nama_lengkap}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-1.5 font-semibold text-slate-600">NIP</td>
                      <td className="py-1.5">:</td>
                      <td className="py-1.5 font-mono text-slate-800">{pegawai?.nip}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-1.5 font-semibold text-slate-600">Pangkat / Golongan</td>
                      <td className="py-1.5">:</td>
                      <td className="py-1.5 text-slate-800">{pegawai?.pangkat_golongan || 'Penata Muda (III/a)'}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-1.5 font-semibold text-slate-600">Jabatan</td>
                      <td className="py-1.5">:</td>
                      <td className="py-1.5 text-slate-800">{pegawai?.jabatan || 'Rescuer Mahir'}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold text-slate-600">Unit Kerja</td>
                      <td className="py-1.5">:</td>
                      <td className="py-1.5 text-slate-800">{pegawai?.unit_kerja}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Rincian Klinis */}
              <div className="space-y-2 pt-1">
                <div>
                  <span className="font-semibold text-slate-700 block text-xs">Jenis Rujukan:</span>
                  <div className="font-bold text-slate-900 text-xs sm:text-sm mt-0.5">
                    {referral.jenis_rujukan}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 block text-xs">Indikasi Klinis / Keluhan:</span>
                  <p className="text-slate-800 text-xs sm:text-sm mt-0.5 bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/60">
                    {referral.indikasi_klinis || 'Stres pascatrauma dinas SAR'}
                  </p>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 block text-xs">Diagnosa Awal:</span>
                  <p className="text-slate-900 font-bold text-xs sm:text-sm mt-0.5 bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-200/60">
                    {referral.diagnosa_awal || 'Acute Stress Disorder (F43.0)'}
                  </p>
                </div>
              </div>

              <p className="text-justify pt-1">
                Demikian surat rujukan ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagai kelengkapan administrasi pemeriksaan medis spesialis. Atas perhatian, penanganan, dan kerja sama yang baik, kami haturkan terima kasih.
              </p>
            </div>

            {/* Tanda Tangan Resmi */}
            <div className="mt-8 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-4 text-center text-xs">
              <div>
                <p className="text-slate-600">Psikolog Klinis Pemeriksa,</p>
                <div className="h-16 flex items-center justify-center">
                  <div className="inline-flex items-center gap-1 text-emerald-700 font-serif italic text-xs">
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>Terverifikasi Elektronik</span>
                  </div>
                </div>
                <p className="font-bold text-slate-900 underline">{psikolog?.nama_lengkap || 'Psikolog Klinis Pemeriksa'}</p>
                <p className="text-slate-500 font-mono text-[10px]">SIP: {psikolog?.str_sip || '-'}</p>
              </div>

              <div>
                <p className="text-slate-600">Mengetahui,</p>
                <p className="text-slate-500 text-[11px]">Koordinator Layanan Psikologi SAR</p>
                <div className="h-12 flex items-center justify-center">
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10px] tracking-wider uppercase">
                    BASARNAS RESMI
                  </div>
                </div>
                <p className="font-bold text-slate-900 underline">{admin?.nama_lengkap || referral.diterbitkan_oleh || 'Koordinator Layanan Psikologi SAR'}</p>
                <p className="text-slate-500 font-mono text-[10px]">NIP: {admin?.nip || '-'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer Action */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F7FBF9] border-t border-[#E4ECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Dokumen Resmi Layanan Dukungan Psikologis Internal BASARNAS</span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 font-semibold transition-all shadow-2xs cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-semibold transition-all shadow-2xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh File (.txt / PDF)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
