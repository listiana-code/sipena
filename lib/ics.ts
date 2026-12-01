// ====================================================================
// GENERATOR ICALENDAR (.ICS) & SUBSCRIPTION FEED
// Menghasilkan file kalender netral tanpa membocorkan isi klinis
// ====================================================================

import { Session } from './types';

function formatIcsDateTime(dateStr: string, timeStr: string): string {
  // dateStr: YYYY-MM-DD, timeStr: HH:mm
  const cleanDate = dateStr.replace(/-/g, '');
  const cleanTime = timeStr.replace(/:/g, '') + '00';
  return `${cleanDate}T${cleanTime}`;
}

/**
 * Menghasilkan konten string format RFC 5545 iCalendar (.ics)
 */
export function generateIcsCalendar(sessions: Session[], calendarName = 'SIPENA BASARNAS'): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  let ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BASARNAS//SIPENA//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calendarName}`,
    'X-WR-TIMEZONE:Asia/Jakarta',
  ];

  sessions.forEach((session) => {
    if (session.status === 'dibatalkan') return;

    const dtStart = formatIcsDateTime(session.tanggal, session.jam_mulai);
    const dtEnd = formatIcsDateTime(session.tanggal, session.jam_selesai);
    const location = session.metode === 'online'
      ? (session.link_meeting || 'Daring (Google Meet / Zoom)')
      : `${session.ruangan || 'Ruang Konseling'}, ${session.gedung || 'Gedung Basarnas'}`;

    // Judul netral demi kerahasiaan
    const summary = `Agenda Konseling BASARNAS (${session.metode.toUpperCase()})`;
    const description = `Sesi konsultasi internal BASARNAS.\\nKode Sesi: ${session.kode_sesi}\\nMetode: ${session.metode}\\nStatus: Dikonfirmasi.\\n\\nInformasi ini bersifat rahasia.`;

    ics.push('BEGIN:VEVENT');
    ics.push(`UID:session-${session.id}@konseling.basarnas.go.id`);
    ics.push(`DTSTAMP:${now}`);
    ics.push(`DTSTART;TZID=Asia/Jakarta:${dtStart}`);
    ics.push(`DTEND;TZID=Asia/Jakarta:${dtEnd}`);
    ics.push(`SUMMARY:${summary}`);
    ics.push(`DESCRIPTION:${description}`);
    ics.push(`LOCATION:${location}`);
    ics.push('STATUS:CONFIRMED');
    ics.push('END:VEVENT');
  });

  ics.push('END:VCALENDAR');
  return ics.join('\r\n');
}

/**
 * Unduh kalender langsung ke file .ics di browser
 */
export function downloadIcsFile(sessions: Session | Session[], fileName = 'jadwal-konseling-basarnas.ics') {
  const sessionList = Array.isArray(sessions) ? sessions : [sessions];
  const content = generateIcsCalendar(sessionList);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
