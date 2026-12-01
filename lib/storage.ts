// ====================================================================
// STORAGE & DATA STORE REPOSITORY
// Mendukung operasi CRUD interaktif penuh baik mode Supabase maupun standalone
// ====================================================================

import {
  UserProfile,
  Kantor,
  Biro,
  MasterDataItem,
  MasterLocation,
  FieldDefinition,
  CounselingRequest,
  Session,
  SessionNote,
  FollowupRequest,
  Referral,
  Report,
  EmployeeHistory,
  StoredFile,
  FileAccessLog,
  NotificationItem,
  ReminderRule,
  WaLog,
  WaQueueItem,
  PsikologAvailability,
  PsikologTimeOff,
  BlockedDate,
  AppSettings,
  IntegrationConfig,
  SettingsAuditLog,
  UserRole,
} from './types';

import {
  INITIAL_KANTOR,
  INITIAL_BIRO,
  INITIAL_PROFILES,
  INITIAL_MASTER_DATA,
  INITIAL_LOCATIONS,
  INITIAL_FIELD_DEFINITIONS,
  INITIAL_REQUESTS,
  INITIAL_SESSIONS,
  INITIAL_NOTES,
  INITIAL_FOLLOWUP_REQUESTS,
  INITIAL_REFERRALS,
  INITIAL_REPORTS,
  INITIAL_EMPLOYEE_HISTORIES,
  INITIAL_FILES,
  INITIAL_FILE_ACCESS_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REMINDER_RULES,
  INITIAL_WA_LOGS,
  INITIAL_PSIKOLOG_AVAILABILITY,
  INITIAL_TIME_OFFS,
  INITIAL_BLOCKED_DATES,
  INITIAL_INTEGRATIONS,
  INITIAL_AUDIT_LOGS,
} from './mockData';

import { DEFAULT_APP_SETTINGS } from './settings';

const STORAGE_KEY = 'basarnas_counseling_db_clean_v1';
const LEGACY_STORAGE_KEYS = [
  'basarnas_counseling_db_v5',
  'basarnas_wa_logs',
  'basarnas_admin_wa',
  'basarnas_admin_wa_name',
  'basarnas_fonnte_api_url',
  'basarnas_fonnte_token',
  'basarnas_drive_folder_url',
  'basarnas_drive_parent_folder_id',
];

export interface DataState {
  kantors: Kantor[];
  biros: Biro[];
  profiles: UserProfile[];
  masterData: MasterDataItem[];
  locations: MasterLocation[];
  fieldDefinitions: FieldDefinition[];
  requests: CounselingRequest[];
  sessions: Session[];
  notes: SessionNote[];
  followups: FollowupRequest[];
  referrals: Referral[];
  reports: Report[];
  employeeHistories: EmployeeHistory[];
  files: StoredFile[];
  fileAccessLogs: FileAccessLog[];
  notifications: NotificationItem[];
  reminderRules: ReminderRule[];
  waLogs: WaLog[];
  waQueue: WaQueueItem[];
  availabilities: PsikologAvailability[];
  timeOffs: PsikologTimeOff[];
  blockedDates: BlockedDate[];
  integrations: IntegrationConfig[];
  settings: AppSettings;
  auditLogs: SettingsAuditLog[];
}

function getInitialState(): DataState {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        // Bersihkan sisa data dummy & konfigurasi simulasi versi sebelumnya saat migrasi ke rilis bersih
        LEGACY_STORAGE_KEYS.forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch {}
        });
      }
      if (stored) {
        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed.kantors)) parsed.kantors = [];
        if (!Array.isArray(parsed.biros)) parsed.biros = [];
        if (!Array.isArray(parsed.locations)) parsed.locations = [];
        if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
          parsed.profiles = [...INITIAL_PROFILES];
        } else {
          // Pastikan selalu ada minimal satu akun Super Admin aktif
          const hasSuperAdmin = parsed.profiles.some((p: any) => p.role === 'super_admin');
          if (!hasSuperAdmin) {
            parsed.profiles.unshift(INITIAL_PROFILES[0]);
          } else {
            // Pastikan Super Admin bawaan memiliki password_hash agar tetap bisa login lewat formulir
            parsed.profiles.forEach((p: any) => {
              if (p.id === 'user-admin-01' && !p.password_hash && !p.password) {
                p.password_hash = INITIAL_PROFILES[0].password_hash;
              }
            });
          }
        }
        if (!Array.isArray(parsed.requests)) parsed.requests = [];
        if (!Array.isArray(parsed.sessions)) parsed.sessions = [];
        if (!Array.isArray(parsed.notes)) parsed.notes = [];
        if (!Array.isArray(parsed.followups)) parsed.followups = [];
        if (!Array.isArray(parsed.referrals)) parsed.referrals = [];
        if (!Array.isArray(parsed.reports)) parsed.reports = [];
        if (!Array.isArray(parsed.employeeHistories)) parsed.employeeHistories = [];
        if (!Array.isArray(parsed.files)) parsed.files = [];
        if (!Array.isArray(parsed.fileAccessLogs)) parsed.fileAccessLogs = [];
        if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
        if (!Array.isArray(parsed.waLogs)) parsed.waLogs = [];
        if (!Array.isArray(parsed.waQueue)) parsed.waQueue = [];
        if (!Array.isArray(parsed.availabilities)) parsed.availabilities = [];
        if (!Array.isArray(parsed.timeOffs)) parsed.timeOffs = [];
        if (!Array.isArray(parsed.blockedDates)) parsed.blockedDates = [];
        if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];
        if (!Array.isArray(parsed.integrations)) parsed.integrations = INITIAL_INTEGRATIONS;
        if (!Array.isArray(parsed.masterData)) parsed.masterData = INITIAL_MASTER_DATA;
        if (!Array.isArray(parsed.fieldDefinitions)) parsed.fieldDefinitions = INITIAL_FIELD_DEFINITIONS;
        if (!Array.isArray(parsed.reminderRules)) parsed.reminderRules = INITIAL_REMINDER_RULES;

        if (!parsed.settings) parsed.settings = { ...DEFAULT_APP_SETTINGS };
        if (!parsed.settings.identitas) parsed.settings.identitas = { ...DEFAULT_APP_SETTINGS.identitas };
        if (
          !parsed.settings.identitas.nama_aplikasi ||
          parsed.settings.identitas.nama_aplikasi === 'Sistem Konseling Pegawai BASARNAS' ||
          parsed.settings.identitas.nama_aplikasi !== 'SIPENA'
        ) {
          parsed.settings.identitas.nama_aplikasi = 'SIPENA';
          parsed.settings.identitas.tagline = 'Sistem Informasi Pelayanan, Aman Dan Nyaman';
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          } catch (err) {}
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Gagal membaca cache lokal, memuat seed awal:', e);
    }
  }

  return {
    kantors: INITIAL_KANTOR,
    biros: INITIAL_BIRO,
    profiles: INITIAL_PROFILES,
    masterData: INITIAL_MASTER_DATA,
    locations: INITIAL_LOCATIONS,
    fieldDefinitions: INITIAL_FIELD_DEFINITIONS,
    requests: INITIAL_REQUESTS,
    sessions: INITIAL_SESSIONS,
    notes: INITIAL_NOTES,
    followups: INITIAL_FOLLOWUP_REQUESTS,
    referrals: INITIAL_REFERRALS,
    reports: INITIAL_REPORTS,
    employeeHistories: INITIAL_EMPLOYEE_HISTORIES,
    files: INITIAL_FILES,
    fileAccessLogs: INITIAL_FILE_ACCESS_LOGS,
    notifications: INITIAL_NOTIFICATIONS,
    reminderRules: INITIAL_REMINDER_RULES,
    waLogs: INITIAL_WA_LOGS,
    waQueue: [],
    availabilities: INITIAL_PSIKOLOG_AVAILABILITY,
    timeOffs: INITIAL_TIME_OFFS,
    blockedDates: INITIAL_BLOCKED_DATES,
    integrations: INITIAL_INTEGRATIONS,
    settings: DEFAULT_APP_SETTINGS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

let state: DataState = getInitialState();

function persistState() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Gagal menyimpan ke localStorage:', e);
    }
  }
}

// ====================================================================
// PUBLIC DATA ACCESS METHODS
// ====================================================================

export const db = {
  // Reset ke seed awal
  resetToDefault() {
    state = {
      kantors: INITIAL_KANTOR,
      biros: INITIAL_BIRO,
      profiles: INITIAL_PROFILES,
      masterData: INITIAL_MASTER_DATA,
      locations: INITIAL_LOCATIONS,
      fieldDefinitions: INITIAL_FIELD_DEFINITIONS,
      requests: INITIAL_REQUESTS,
      sessions: INITIAL_SESSIONS,
      notes: INITIAL_NOTES,
      followups: INITIAL_FOLLOWUP_REQUESTS,
      referrals: INITIAL_REFERRALS,
      reports: INITIAL_REPORTS,
      employeeHistories: INITIAL_EMPLOYEE_HISTORIES,
      files: INITIAL_FILES,
      fileAccessLogs: INITIAL_FILE_ACCESS_LOGS,
      notifications: INITIAL_NOTIFICATIONS,
      reminderRules: INITIAL_REMINDER_RULES,
      waLogs: INITIAL_WA_LOGS,
      waQueue: [],
      availabilities: INITIAL_PSIKOLOG_AVAILABILITY,
      timeOffs: INITIAL_TIME_OFFS,
      blockedDates: INITIAL_BLOCKED_DATES,
      integrations: INITIAL_INTEGRATIONS,
      settings: DEFAULT_APP_SETTINGS,
      auditLogs: INITIAL_AUDIT_LOGS,
    };
    persistState();
    return state;
  },

  getState(): DataState {
    return state;
  },

  // ====================================================================
  // KANTOR SAR (TENANT UTAMA)
  // ====================================================================
  getKantors(): Kantor[] {
    return [...(state.kantors || [])];
  },

  getKantorById(id: string): Kantor | undefined {
    return (state.kantors || []).find((k) => k.id === id);
  },

  saveKantor(kantor: Kantor): Kantor {
    if (!state.kantors) state.kantors = [];
    const idx = state.kantors.findIndex((k) => k.id === kantor.id);
    const updated = {
      ...kantor,
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) {
      state.kantors = [
        ...state.kantors.slice(0, idx),
        updated,
        ...state.kantors.slice(idx + 1),
      ];
    } else {
      state.kantors = [
        ...state.kantors,
        { ...updated, created_at: new Date().toISOString() },
      ];
    }
    persistState();
    return updated;
  },

  deleteKantor(id: string) {
    if (!state.kantors) return;
    state.kantors = state.kantors.filter((k) => k.id !== id);
    // Hapus juga biro-biro yang bernaung di kantor ini
    if (state.biros) {
      state.biros = state.biros.filter((b) => b.kantor_id !== id);
    }
    persistState();
  },

  // ====================================================================
  // BIRO / BAGIAN / KEDEPUTIAN
  // ====================================================================
  getBiros(kantorId?: string): Biro[] {
    const all = [...(state.biros || [])];
    if (kantorId) {
      return all.filter((b) => b.kantor_id === kantorId);
    }
    return all;
  },

  getBiroById(id: string): Biro | undefined {
    return (state.biros || []).find((b) => b.id === id);
  },

  saveBiro(biro: Biro): Biro {
    if (!state.biros) state.biros = [];
    const idx = state.biros.findIndex((b) => b.id === biro.id);
    const updated = {
      ...biro,
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) {
      state.biros = [
        ...state.biros.slice(0, idx),
        updated,
        ...state.biros.slice(idx + 1),
      ];
    } else {
      state.biros = [
        ...state.biros,
        { ...updated, created_at: new Date().toISOString() },
      ];
    }
    persistState();
    return updated;
  },

  deleteBiro(id: string) {
    if (!state.biros) return;
    state.biros = state.biros.filter((b) => b.id !== id);
    persistState();
  },

  // ====================================================================
  // ATURAN AKSES & VALIDASI LINGKUP (MULTI-TENANT ACCESS & SCOPE GUARDS)
  // ====================================================================
  // ATURAN AKSES ENTITAS BERJENJANG (TENANT ACCESS RULES)
  // ====================================================================
  canAccessEntity(
    actor?: UserProfile | null,
    entity?: { kantor_id?: string | null; biro_id?: string | null } | null,
    activeKantorFilter?: string | null
  ): boolean {
    if (!actor) return false;
    // Super Admin: Akses global atau sesuai filter kantor aktif
    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua') {
        return entity?.kantor_id === activeKantorFilter;
      }
      return true;
    }
    if (!entity) return false;

    // Admin Kantor: Data HANYA di kantornya sendiri (kantor_id wajib cocok)
    if (actor.role === 'admin_kantor') {
      return Boolean(actor.kantor_id && entity.kantor_id === actor.kantor_id);
    }

    // Admin Biro: Data HANYA di kantor dan biro miliknya sendiri
    if (actor.role === 'admin_biro') {
      return Boolean(
        actor.kantor_id &&
        entity.kantor_id === actor.kantor_id &&
        (!actor.biro_id || !entity.biro_id || entity.biro_id === actor.biro_id)
      );
    }

    // Pegawai & Psikolog: Sesuai kantor
    return Boolean(actor.kantor_id && entity.kantor_id === actor.kantor_id);
  },

  canCreateUserRole(actor?: UserProfile | null, targetRole?: UserRole): boolean {
    if (!actor || !targetRole) return false;
    if (actor.role === 'super_admin') {
      // Super Admin HANYA membuat Admin Kantor
      return targetRole === 'admin_kantor';
    }
    if (actor.role === 'admin_kantor') {
      // Admin Kantor HANYA membuat Admin Biro
      return targetRole === 'admin_biro';
    }
    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      // Admin Biro HANYA membuat Pegawai dan Psikolog
      return targetRole === 'pegawai' || targetRole === 'psikolog';
    }
    return false;
  },

  canManageTargetUser(actor?: UserProfile | null, targetUser?: UserProfile | null): boolean {
    if (!actor || !targetUser) return false;
    if (actor.role === 'super_admin') {
      return targetUser.role === 'admin_kantor' || targetUser.role === 'super_admin';
    }
    if (actor.role === 'admin_kantor') {
      return targetUser.role === 'admin_biro' && targetUser.kantor_id === actor.kantor_id;
    }
    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      return (
        (targetUser.role === 'pegawai' || targetUser.role === 'psikolog') &&
        targetUser.kantor_id === actor.kantor_id &&
        targetUser.biro_id === actor.biro_id
      );
    }
    return false;
  },

  getScopedProfiles(actor?: UserProfile | null, activeKantorFilter?: string | null): UserProfile[] {
    const all = this.getProfiles();
    if (!actor) return all;

    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua') {
        // HANYA profil yang kantor_id nya persis sama dengan filter
        return all.filter((p) => p.kantor_id === activeKantorFilter);
      }
      return all;
    }

    if (actor.role === 'admin_kantor') {
      return all.filter((p) => p.kantor_id === actor.kantor_id);
    }

    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      return all.filter((p) => p.kantor_id === actor.kantor_id && p.biro_id === actor.biro_id);
    }

    return all.filter((p) => p.kantor_id === actor.kantor_id);
  },

  getScopedRequests(actor?: UserProfile | null, activeKantorFilter?: string | null): CounselingRequest[] {
    const all = this.getRequests();
    if (!actor) return all;

    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua') {
        return all.filter((r) => r.kantor_id === activeKantorFilter || r.pegawai?.kantor_id === activeKantorFilter);
      }
      return all;
    }

    if (actor.role === 'admin_kantor') {
      return all.filter((r) => r.kantor_id === actor.kantor_id || r.pegawai?.kantor_id === actor.kantor_id);
    }

    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      return all.filter((r) => {
        const matchKantor = r.kantor_id === actor.kantor_id || r.pegawai?.kantor_id === actor.kantor_id;
        const matchBiro = !actor.biro_id || !r.biro_id || r.biro_id === actor.biro_id || r.pegawai?.biro_id === actor.biro_id;
        return matchKantor && matchBiro;
      });
    }

    if (actor.role === 'pegawai') {
      return all.filter((r) => r.pegawai_id === actor.id);
    }

    return all.filter((r) => r.kantor_id === actor.kantor_id);
  },

  getScopedSessions(actor?: UserProfile | null, activeKantorFilter?: string | null): Session[] {
    const all = this.getSessions();
    if (!actor) return all;

    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua') {
        return all.filter((s) => s.kantor_id === activeKantorFilter);
      }
      return all;
    }

    if (actor.role === 'admin_kantor') {
      return all.filter((s) => s.kantor_id === actor.kantor_id);
    }

    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      return all.filter((s) => s.kantor_id === actor.kantor_id && s.biro_id === actor.biro_id);
    }

    if (actor.role === 'pegawai') {
      return all.filter((s) => s.pegawai_id === actor.id);
    }

    if (actor.role === 'psikolog') {
      return all.filter((s) => s.psikolog_id === actor.id || s.kantor_id === actor.kantor_id);
    }

    return all.filter((s) => s.kantor_id === actor.kantor_id);
  },

  getScopedReports(actor?: UserProfile | null, activeKantorFilter?: string | null): Report[] {
    const all = this.getReports();
    if (!actor) return all;

    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua') {
        return all.filter((r) => r.kantor_id === activeKantorFilter);
      }
      return all;
    }

    if (actor.role === 'admin_kantor') {
      return all.filter((r) => r.kantor_id === actor.kantor_id);
    }

    if (actor.role === 'admin_biro' || actor.role === 'admin') {
      return all.filter((r) => r.kantor_id === actor.kantor_id && (!actor.biro_id || !r.biro_id || r.biro_id === actor.biro_id));
    }

    if (actor.role === 'pegawai') {
      return all.filter((r) => r.pegawai_id === actor.id);
    }

    if (actor.role === 'psikolog') {
      return all.filter((r) => r.psikolog_id === actor.id || r.kantor_id === actor.kantor_id);
    }

    return all.filter((r) => r.kantor_id === actor.kantor_id);
  },

  // ====================================================================
  // ATURAN KEAMANAN BERKAS & CATATAN KLINIS (SECURITY & PRIVACY GUARDS)
  // ====================================================================
  canAccessFile(
    actor?: UserProfile | null,
    file?: StoredFile | null,
    activeKantorFilter?: string | null
  ): boolean {
    if (!actor || !file) return false;
    // Super Admin: Akses global atau sesuai filter kantor aktif
    if (actor.role === 'super_admin') {
      if (activeKantorFilter && activeKantorFilter !== 'semua' && file.kantor_id) {
        return file.kantor_id === activeKantorFilter;
      }
      return true;
    }
    // Pengunggah langsung selalu berhak mengakses berkasnya
    if (file.diunggah_oleh === actor.id) return true;

    // Admin Kantor: Hanya berkas di kantornya sendiri
    if (actor.role === 'admin_kantor') {
      return Boolean(actor.kantor_id && file.kantor_id === actor.kantor_id);
    }
    // Admin Biro: Hanya berkas di kantor dan bironya sendiri
    if (actor.role === 'admin_biro') {
      return Boolean(
        actor.kantor_id &&
        file.kantor_id === actor.kantor_id &&
        actor.biro_id &&
        file.biro_id === actor.biro_id
      );
    }

    // Personel Pegawai / Psikolog: Hanya berkas terkait di wilayah kantornya
    return Boolean(actor.kantor_id && file.kantor_id === actor.kantor_id);
  },

  canAccessSessionNote(
    actor?: UserProfile | null,
    note?: SessionNote | null,
    session?: Session | null
  ): boolean {
    if (!actor || !note) return false;
    if (actor.role === 'super_admin') return true;

    // Psikolog: Pemeriksa sesi atau psikolog dalam satu kantor
    if (actor.role === 'psikolog') {
      return note.psikolog_id === actor.id || (session ? session.psikolog_id === actor.id : false);
    }

    // Pegawai Pasien: HANYA jika catatan dinyatakan terbuka untuk pasien (visible_to_pegawai)
    // dan sesi tersebut memang milik pasien yang bersangkutan
    if (actor.role === 'pegawai') {
      if (!note.visible_to_pegawai) return false;
      const sess = session || state.sessions.find((s) => s.id === note.session_id);
      return Boolean(sess && sess.pegawai_id === actor.id);
    }

    // Admin Kantor & Admin Biro: Sesuai isolasi tenant
    if (actor.role === 'admin_kantor') {
      return Boolean(actor.kantor_id && note.kantor_id === actor.kantor_id);
    }
    if (actor.role === 'admin_biro') {
      return Boolean(
        actor.kantor_id &&
        note.kantor_id === actor.kantor_id &&
        actor.biro_id &&
        note.biro_id === actor.biro_id
      );
    }

    return false;
  },

  getScopedNotes(actor?: UserProfile | null, activeKantorFilter?: string | null): SessionNote[] {
    const all = this.getNotes();
    if (!actor) return [];
    return all.filter((note) => {
      const session = state.sessions.find((s) => s.id === note.session_id);
      if (actor.role === 'super_admin') {
        if (activeKantorFilter && activeKantorFilter !== 'semua' && note.kantor_id) {
          return note.kantor_id === activeKantorFilter;
        }
        return true;
      }
      return this.canAccessSessionNote(actor, note, session);
    });
  },

  getScopedFiles(actor?: UserProfile | null, activeKantorFilter?: string | null): StoredFile[] {
    const all = this.getFiles();
    if (!actor) return [];
    return all.filter((f) => this.canAccessFile(actor, f, activeKantorFilter));
  },

  // PROFILES
  getProfiles() {
    return [...state.profiles];
  },
  getProfileById(id: string) {
    return state.profiles.find((p) => p.id === id);
  },
  saveProfile(profile: UserProfile) {
    const updatedItem = {
      ...profile,
      updated_at: new Date().toISOString(),
    };
    const idx = state.profiles.findIndex((p) => p.id === profile.id);
    if (idx >= 0) {
      state.profiles = [
        ...state.profiles.slice(0, idx),
        updatedItem,
        ...state.profiles.slice(idx + 1),
      ];
    } else {
      state.profiles = [
        { ...updatedItem, created_at: new Date().toISOString() },
        ...state.profiles,
      ];
    }

    // Sinkronkan data profil terbaru langsung ke sesi dan pengajuan terkait
    state.sessions = state.sessions.map((s) => {
      if (s.pegawai_id === profile.id) {
        return { ...s, pegawai: updatedItem };
      }
      if (s.psikolog_id === profile.id) {
        return { ...s, psikolog: updatedItem };
      }
      return s;
    });

    state.requests = state.requests.map((r) => {
      if (r.pegawai_id === profile.id) {
        return { ...r, pegawai: updatedItem };
      }
      return r;
    });

    persistState();

    // Beritahukan seluruh context dan komponen bahwa profil telah diperbarui
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('basarnas_profile_updated', { detail: updatedItem }));
    }

    return updatedItem;
  },
  deleteProfile(id: string) {
    state.profiles = state.profiles.filter((p) => p.id !== id);
    persistState();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('basarnas_profile_updated', { detail: { id } }));
    }
  },

  // SESSIONS (O(N) via Map lookups)
  getSessions() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const noteMap = new Map(state.notes.map((n) => [n.session_id, n]));
    return state.sessions.map((s, idx) => ({
      ...s,
      id: s.id || s.kode_sesi || `ses-${idx + 1}`,
      pegawai: profileMap.get(s.pegawai_id),
      psikolog: profileMap.get(s.psikolog_id),
      note: noteMap.get(s.id),
    }));
  },
  saveSession(session: Session) {
    if (!session.id) {
      session.id = `ses_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    }
    const idx = state.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      state.sessions[idx] = { ...session, updated_at: new Date().toISOString() };
    } else {
      state.sessions.unshift({ ...session, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    }
    persistState();
    return session;
  },
  deleteSession(id: string) {
    state.sessions = state.sessions.filter((s) => s.id !== id);
    persistState();
  },

  // COUNSELING REQUESTS (O(N) via Map lookups)
  getRequests() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const masterMap = new Map(state.masterData.map((m) => [m.id, m]));
    return state.requests.map((r, idx) => {
      const emp = profileMap.get(r.pegawai_id);
      return {
        ...r,
        id: r.id || r.kode_pengajuan || `req-${idx + 1}`,
        kantor_id: r.kantor_id || emp?.kantor_id || null,
        biro_id: r.biro_id || emp?.biro_id || null,
        pegawai: emp,
        kategori_keluhan: r.kategori_keluhan_id ? masterMap.get(r.kategori_keluhan_id) : undefined,
        tingkat_urgensi: r.tingkat_urgensi_id ? masterMap.get(r.tingkat_urgensi_id) : undefined,
      };
    });
  },
  saveRequest(req: CounselingRequest) {
    if (!req.id) {
      req.id = `req_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    }
    const emp = req.pegawai_id ? state.profiles.find((p) => p.id === req.pegawai_id) : undefined;
    if (!req.kantor_id && emp?.kantor_id) req.kantor_id = emp.kantor_id;
    if (!req.biro_id && emp?.biro_id) req.biro_id = emp.biro_id;

    const idx = state.requests.findIndex((r) => r.id === req.id);
    if (idx >= 0) {
      state.requests[idx] = req;
    } else {
      state.requests.unshift(req);
    }
    persistState();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('basarnas_request_updated', { detail: req }));
      window.dispatchEvent(new CustomEvent('storage'));
    }
    return req;
  },
  deleteRequest(id: string) {
    state.requests = state.requests.filter((r) => r.id !== id);
    persistState();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('basarnas_request_updated', { detail: { id } }));
      window.dispatchEvent(new CustomEvent('storage'));
    }
  },

  // SESSION NOTES
  getNotes() {
    return state.notes;
  },
  saveNote(note: SessionNote) {
    const idx = state.notes.findIndex((n) => n.session_id === note.session_id);
    if (idx >= 0) {
      state.notes[idx] = { ...note, updated_at: new Date().toISOString() };
    } else {
      state.notes.unshift({ ...note, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    }
    // Update has_notes flag on session
    const sIdx = state.sessions.findIndex((s) => s.id === note.session_id);
    if (sIdx >= 0) {
      state.sessions[sIdx].has_notes = true;
      state.sessions[sIdx].status = 'selesai';
    }
    persistState();
    return note;
  },

  // FOLLOWUP REQUESTS (O(N) via Map lookups)
  getFollowups() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const sessionMap = new Map(state.sessions.map((s) => [s.id, s]));
    return state.followups.map((f) => {
      const fSession = sessionMap.get(f.session_id);
      const emp = profileMap.get(f.pegawai_id);
      return {
        ...f,
        kantor_id: f.kantor_id || fSession?.kantor_id || emp?.kantor_id || null,
        biro_id: f.biro_id || fSession?.biro_id || emp?.biro_id || null,
        session: fSession,
        pegawai: emp,
        psikolog: profileMap.get(f.psikolog_id),
      };
    });
  },
  saveFollowup(followup: FollowupRequest) {
    const idx = state.followups.findIndex((f) => f.id === followup.id);
    if (idx >= 0) {
      state.followups[idx] = followup;
    } else {
      state.followups.unshift(followup);
    }
    persistState();
    return followup;
  },
  deleteFollowup(id: string) {
    state.followups = state.followups.filter((f) => f.id !== id);
    persistState();
  },

  // REFERRALS (O(N) via Map lookups)
  getReferrals() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const fileMap = new Map(state.files.map((f) => [f.id, f]));
    return state.referrals.map((r) => {
      const emp = profileMap.get(r.pegawai_id);
      return {
        ...r,
        kantor_id: r.kantor_id || emp?.kantor_id || null,
        biro_id: r.biro_id || emp?.biro_id || null,
        pegawai: emp,
        psikolog: r.psikolog_id ? profileMap.get(r.psikolog_id) : undefined,
        file: r.file_id ? fileMap.get(r.file_id) : undefined,
      };
    });
  },
  saveReferral(referral: Referral) {
    const idx = state.referrals.findIndex((r) => r.id === referral.id);
    if (idx >= 0) {
      state.referrals[idx] = referral;
    } else {
      state.referrals.unshift(referral);
    }
    persistState();
    return referral;
  },
  deleteReferral(id: string) {
    state.referrals = state.referrals.filter((r) => r.id !== id);
    persistState();
  },

  // REPORTS (O(N) via Map lookups)
  getReports() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const sessionMap = new Map(state.sessions.map((s) => [s.id, s]));
    const fileMap = new Map(state.files.map((f) => [f.id, f]));
    return state.reports.map((rep) => {
      const emp = rep.pegawai_id ? profileMap.get(rep.pegawai_id) : undefined;
      const ses = rep.session_id ? sessionMap.get(rep.session_id) : undefined;
      return {
        ...rep,
        kantor_id: rep.kantor_id || ses?.kantor_id || emp?.kantor_id || null,
        biro_id: rep.biro_id || ses?.biro_id || emp?.biro_id || null,
        psikolog: profileMap.get(rep.psikolog_id),
        pegawai: emp,
        session: ses,
        file: rep.file_id ? fileMap.get(rep.file_id) : undefined,
      };
    });
  },
  saveReport(report: Report) {
    const idx = state.reports.findIndex((rep) => rep.id === report.id);
    if (idx >= 0) {
      state.reports[idx] = { ...report, updated_at: new Date().toISOString() };
    } else {
      state.reports.unshift({ ...report, created_at: report.created_at || new Date().toISOString(), updated_at: new Date().toISOString() });
    }
    persistState();
    return report;
  },
  deleteReport(id: string) {
    state.reports = state.reports.filter((r) => r.id !== id);
    persistState();
  },

  // FILES & AUDIT LOGS (O(N) via Map lookup)
  getFiles() {
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    return state.files.map((f) => ({
      ...f,
      uploader: profileMap.get(f.diunggah_oleh),
    }));
  },
  getFileById(id: string, actor?: UserProfile | null): StoredFile | undefined {
    const file = state.files.find((f) => f.id === id);
    if (!file) return undefined;
    // Security check: jika actor disertakan, validasi apakah actor berwenang mengakses berkas ini
    if (actor && !this.canAccessFile(actor, file)) {
      return undefined;
    }
    return {
      ...file,
      uploader: state.profiles.find((p) => p.id === file.diunggah_oleh),
    };
  },
  saveFile(file: StoredFile) {
    const idx = state.files.findIndex((f) => f.id === file.id);
    if (idx >= 0) {
      state.files[idx] = file;
    } else {
      state.files.unshift(file);
    }
    persistState();
    return file;
  },
  deleteFile(id: string) {
    state.files = state.files.filter((f) => f.id !== id);
    persistState();
  },

  getFileAccessLogs(fileId?: string) {
    if (fileId) {
      return state.fileAccessLogs.filter((l) => l.file_id === fileId);
    }
    return state.fileAccessLogs;
  },
  logFileAccess(log: Omit<FileAccessLog, 'id' | 'created_at'>) {
    const entry: FileAccessLog = {
      ...log,
      id: `fac_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      created_at: new Date().toISOString(),
    };
    state.fileAccessLogs.unshift(entry);
    if (state.fileAccessLogs.length > 500) {
      state.fileAccessLogs.length = 500;
    }
    persistState();
    return entry;
  },

  // NOTIFICATIONS
  getNotifications(userId?: string) {
    if (userId) {
      return state.notifications.filter((n) => n.user_id === userId);
    }
    return state.notifications;
  },
  saveNotification(notification: NotificationItem) {
    state.notifications.unshift(notification);
    if (state.notifications.length > 500) {
      state.notifications.length = 500;
    }
    persistState();
    return notification;
  },
  markNotificationAsRead(id: string) {
    const notif = state.notifications.find((n) => n.id === id);
    if (notif) {
      notif.is_read = true;
      persistState();
    }
  },
  markAllNotificationsAsRead(userId: string) {
    const targetNotifs = this.getNotifications(userId);
    targetNotifs.forEach((n) => {
      n.is_read = true;
    });
    persistState();
  },

  // WHATSAPP LOGS
  getWaLogs() {
    return state.waLogs;
  },
  saveWaLog(log: WaLog) {
    state.waLogs.unshift(log);
    if (state.waLogs.length > 500) {
      state.waLogs.length = 500;
    }
    persistState();
    return log;
  },

  // MASTER DATA
  getMasterData(tipe?: string) {
    if (tipe) {
      return state.masterData.filter((m) => m.tipe === tipe);
    }
    return state.masterData;
  },
  saveMasterData(item: MasterDataItem) {
    const idx = state.masterData.findIndex((m) => m.id === item.id);
    if (idx >= 0) {
      state.masterData[idx] = item;
    } else {
      state.masterData.push(item);
    }
    persistState();
    return item;
  },
  deleteMasterData(id: string) {
    state.masterData = state.masterData.filter((m) => m.id !== id);
    persistState();
  },

  // LOCATIONS
  getLocations() {
    return state.locations;
  },
  saveLocation(loc: MasterLocation) {
    const idx = state.locations.findIndex((l) => l.id === loc.id);
    if (idx >= 0) {
      state.locations[idx] = loc;
    } else {
      state.locations.push(loc);
    }
    persistState();
    return loc;
  },
  deleteLocation(id: string) {
    state.locations = state.locations.filter((l) => l.id !== id);
    persistState();
  },

  // FIELD DEFINITIONS (FORM BUILDER)
  getFieldDefinitions(targetForm?: string) {
    if (targetForm) {
      return state.fieldDefinitions.filter((f) => f.target_form === targetForm && f.aktif);
    }
    return state.fieldDefinitions;
  },
  saveFieldDefinition(field: FieldDefinition) {
    const idx = state.fieldDefinitions.findIndex((f) => f.id === field.id);
    if (idx >= 0) {
      state.fieldDefinitions[idx] = field;
    } else {
      state.fieldDefinitions.push(field);
    }
    persistState();
    return field;
  },
  deleteFieldDefinition(id: string) {
    state.fieldDefinitions = state.fieldDefinitions.filter((f) => f.id !== id);
    persistState();
  },

  // SETTINGS & INTEGRATIONS
  getSettings() {
    return state.settings;
  },
  saveSettings(newSettings: Partial<AppSettings>, userId?: string, userName?: string) {
    const compactSnapshot = (cfg: AppSettings) => ({
      ...cfg,
      identitas: cfg.identitas
        ? {
            ...cfg.identitas,
            logo_url:
              cfg.identitas.logo_url && cfg.identitas.logo_url.length > 500
                ? '[base64_image_omitted]'
                : cfg.identitas.logo_url,
          }
        : cfg.identitas,
    });
    const oldSnapshot = userId ? compactSnapshot(state.settings) : null;
    state.settings = {
      ...state.settings,
      ...newSettings,
    };

    if (userId) {
      this.logAudit({
        user_id: userId,
        user_name: userName || 'Admin',
        section: 'settings',
        action: 'update',
        old_value: oldSnapshot,
        new_value: compactSnapshot(state.settings),
      });
    }

    persistState();
    return state.settings;
  },

  getIntegrations() {
    return state.integrations;
  },
  saveIntegration(integration: IntegrationConfig, userId?: string, userName?: string) {
    const idx = state.integrations.findIndex((i) => i.provider === integration.provider);
    if (idx >= 0) {
      state.integrations[idx] = integration;
    } else {
      state.integrations.push(integration);
    }

    if (userId) {
      this.logAudit({
        user_id: userId,
        user_name: userName || 'Admin',
        section: `integrasi_${integration.provider}`,
        action: 'update',
        new_value: { aktif: integration.aktif, status: integration.status_terakhir },
      });
    }

    persistState();
    return integration;
  },

  getAuditLogs() {
    return state.auditLogs;
  },
  logAudit(log: Omit<SettingsAuditLog, 'id' | 'created_at'>) {
    const entry: SettingsAuditLog = {
      ...log,
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      created_at: new Date().toISOString(),
    };
    state.auditLogs.unshift(entry);
    if (state.auditLogs.length > 500) {
      state.auditLogs.length = 500;
    }
    persistState();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('basarnas_activity_logged', { detail: entry }));
    }
    return entry;
  },
  logActivity(params: {
    actor?: { id?: string; nama_lengkap?: string; role?: string };
    user_id?: string;
    user_name?: string;
    role?: string;
    section: string;
    action: string;
    keterangan?: string;
    old_value?: any;
    new_value?: any;
    ip_address?: string;
    file_id?: string;
    file_name?: string;
  }) {
    return this.logAudit({
      user_id: params.actor?.id || params.user_id || 'system',
      user_name: params.actor?.nama_lengkap || params.user_name || 'Petugas Sistem',
      role: params.actor?.role || params.role || 'admin',
      section: params.section,
      action: params.action,
      keterangan: params.keterangan || (typeof params.new_value === 'string' ? params.new_value : undefined),
      old_value: params.old_value,
      new_value: params.new_value,
      ip_address: params.ip_address || '10.20.4.15 (Intranet)',
    });
  },

  // PSIKOLOG AVAILABILITY & TIME OFF
  getAvailabilities(psikologId?: string) {
    if (psikologId) {
      return state.availabilities.filter((a) => a.psikolog_id === psikologId);
    }
    return state.availabilities;
  },
  saveAvailabilities(psikologId: string, items: PsikologAvailability[]) {
    state.availabilities = state.availabilities.filter((a) => a.psikolog_id !== psikologId).concat(items);
    persistState();
    return items;
  },

  getTimeOffs(psikologId?: string) {
    if (psikologId) {
      return state.timeOffs.filter((to) => to.psikolog_id === psikologId);
    }
    return state.timeOffs;
  },
  saveTimeOff(timeOff: PsikologTimeOff) {
    const idx = state.timeOffs.findIndex((to) => to.id === timeOff.id);
    if (idx >= 0) {
      state.timeOffs[idx] = timeOff;
    } else {
      state.timeOffs.unshift(timeOff);
    }
    persistState();
    return timeOff;
  },
  deleteTimeOff(id: string) {
    state.timeOffs = state.timeOffs.filter((to) => to.id !== id);
    persistState();
  },

  getBlockedDates() {
    return state.blockedDates;
  },
  saveBlockedDate(blocked: BlockedDate) {
    const idx = state.blockedDates.findIndex((b) => b.id === blocked.id);
    if (idx >= 0) {
      state.blockedDates[idx] = blocked;
    } else {
      state.blockedDates.push(blocked);
    }
    persistState();
    return blocked;
  },
  deleteBlockedDate(id: string) {
    state.blockedDates = state.blockedDates.filter((b) => b.id !== id);
    persistState();
  },

  // EMPLOYEE HISTORIES
  getEmployeeHistories(pegawaiId?: string) {
    const list = pegawaiId
      ? state.employeeHistories.filter((h) => h.pegawai_id === pegawaiId)
      : state.employeeHistories;
    return list.map((h, idx) => ({
      ...h,
      id: h.id || `hist-${idx + 1}`,
    }));
  },
  saveEmployeeHistory(history: EmployeeHistory) {
    if (!history.id) {
      history.id = `hist_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    }
    const idx = state.employeeHistories.findIndex((h) => h.id === history.id);
    if (idx >= 0) {
      state.employeeHistories[idx] = history;
    } else {
      state.employeeHistories.unshift(history);
    }
    persistState();
    return history;
  },
  deleteEmployeeHistory(id: string) {
    state.employeeHistories = state.employeeHistories.filter((h) => h.id !== id);
    persistState();
  },
};
