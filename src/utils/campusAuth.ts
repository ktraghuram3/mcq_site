import type { CampusRole, CampusUserAccount } from '../types/portal';

// Exact same session & state keys used by ClassTurn ERP (classturn_erp_package)
export const ERP_SESSION_KEY = 'classturn_erp_prod_session_v1';
export const ERP_STATE_KEY = 'classturn_erp_prod_v1';
export const MCQ_SESSION_KEY = 'classturn_mcq_active_user_v1';

export const DEFAULT_DEMO_PASSWORD = 'demo123';

export const FACULTY_ROLES: ReadonlySet<CampusRole> = new Set([
  'Faculty',
  'HOD',
  'Exam Cell',
  'Principal',
  'Super Admin',
]);

export function isFacultyRole(role: CampusRole | undefined | null): boolean {
  return Boolean(role && FACULTY_ROLES.has(role));
}

// Built-in dummy accounts matching classturn_erp_package (src/data/seedData.ts & src/utils/demoAccounts.ts)
export const BUILTIN_CAMPUS_STUDENTS: CampusUserAccount[] = [
  {
    id: 'demo-stu-24CSE001',
    fullName: 'Ananya Reddy',
    email: '24cse001@svpei.edu',
    role: 'Student',
    code: '24CSE001',
    department: 'CSE',
    semester: 4,
  },
  {
    id: 'demo-stu-24CSE002',
    fullName: 'Karthikeya Sharma',
    email: '24cse002@svpei.edu',
    role: 'Student',
    code: '24CSE002',
    department: 'CSE',
    semester: 4,
  },
  {
    id: 'demo-stu-24CSE003',
    fullName: 'Divya Sree M',
    email: '24cse003@svpei.edu',
    role: 'Student',
    code: '24CSE003',
    department: 'CSE',
    semester: 4,
  },
  {
    id: 'demo-stu-24ECE001',
    fullName: 'Rohan Deshmukh',
    email: '24ece001@svpei.edu',
    role: 'Student',
    code: '24ECE001',
    department: 'ECE',
    semester: 4,
  },
  {
    id: 'demo-stu-24ECE002',
    fullName: 'Meghana Goud',
    email: '24ece002@svpei.edu',
    role: 'Student',
    code: '24ECE002',
    department: 'ECE',
    semester: 4,
  },
  {
    id: 'demo-stu-24MECH001',
    fullName: 'Arjun Nair',
    email: '24mech001@svpei.edu',
    role: 'Student',
    code: '24MECH001',
    department: 'MECH',
    semester: 4,
  },
];

export const BUILTIN_CAMPUS_FACULTY: CampusUserAccount[] = [
  {
    id: 'demo-fac-CSE-02',
    fullName: 'Prof. Swathi Krishnan',
    email: 'faculty1@svpei.edu',
    role: 'Faculty',
    code: 'FAC-CSE-02',
    department: 'CSE · Associate Professor',
  },
  {
    id: 'demo-fac-CSE-03',
    fullName: 'Sri Praveen Kumar',
    email: 'faculty2@svpei.edu',
    role: 'Faculty',
    code: 'FAC-CSE-03',
    department: 'CSE · Assistant Professor',
  },
  {
    id: 'demo-hod-CSE',
    fullName: 'Dr. Ramesh Babu',
    email: 'hod.cse@svpei.edu',
    role: 'HOD',
    code: 'FAC-CSE-01',
    department: 'CSE Department',
  },
  {
    id: 'demo-examcell',
    fullName: 'Prof. K. Srinivasulu',
    email: 'exams@svpei.edu',
    role: 'Exam Cell',
    code: 'EXAMS-01',
    department: 'Exam Branch',
  },
  {
    id: 'demo-principal',
    fullName: 'Dr. S. Venkateswara Rao',
    email: 'principal@svpei.edu',
    role: 'Principal',
    code: 'PRIN-01',
    department: 'Principal Office',
  },
  {
    id: 'demo-superadmin',
    fullName: 'Sri Harsha Chaitanya K',
    email: 'admin@svpei.edu',
    role: 'Super Admin',
    code: 'ADMIN-01',
    department: 'Platform Control',
  },
];

function normalizeRole(raw: unknown): CampusRole | null {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'student') return 'Student';
  if (s === 'faculty') return 'Faculty';
  if (s === 'hod') return 'HOD';
  if (s === 'exam cell') return 'Exam Cell';
  if (s === 'principal') return 'Principal';
  if (s === 'super admin') return 'Super Admin';
  return null;
}

function readLiveErpAccounts(): CampusUserAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ERP_STATE_KEY);
    if (!raw) return [];
    const erp = JSON.parse(raw) as {
      students?: Array<{
        id: string;
        fullName: string;
        pinOrRollNo?: string;
        email?: string;
        departmentId?: string;
        semester?: number;
      }>;
      employees?: Array<{
        id: string;
        fullName: string;
        employeeCode?: string;
        email?: string;
        designation?: string;
        staffGroup?: string;
        isActive?: boolean;
      }>;
      departments?: Array<{ id: string; code: string }>;
      tenants?: Array<{ id: string; shortCode?: string }>;
      activeTenantId?: string;
    };
    const tenant =
      erp.tenants?.find((t) => t.id === erp.activeTenantId) ?? erp.tenants?.[0];
    const domain = `${(tenant?.shortCode || 'svpei').toLowerCase()}.edu`;
    const deptById = new Map((erp.departments ?? []).map((d) => [d.id, d.code]));
    const out: CampusUserAccount[] = [];

    for (const s of erp.students ?? []) {
      const code = String(s.pinOrRollNo || '').trim();
      if (!code) continue;
      out.push({
        id: `erp-stu-${s.id}`,
        fullName: s.fullName,
        email: s.email?.trim() || `${code.toLowerCase()}@${domain}`,
        role: 'Student',
        code,
        department: deptById.get(s.departmentId ?? '') ?? 'General',
        semester: s.semester,
      });
    }
    for (const e of erp.employees ?? []) {
      if (e.isActive === false) continue;
      if (e.staffGroup && e.staffGroup !== 'Teaching') continue;
      const code = String(e.employeeCode || '').trim();
      if (!code) continue;
      const isHod = /hod|head/i.test(e.designation ?? '');
      const isPrin = /^principal$/i.test((e.designation ?? '').trim());
      out.push({
        id: `erp-emp-${e.id}`,
        fullName: e.fullName,
        email: e.email?.trim() || `${code.toLowerCase()}@${domain}`,
        role: isPrin ? 'Principal' : isHod ? 'HOD' : 'Faculty',
        code,
        department: e.designation || 'Faculty',
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function getCampusAccounts(): CampusUserAccount[] {
  const seenEmails = new Set<string>();
  const seenCodes = new Set<string>();
  const combined: CampusUserAccount[] = [];
  for (const acc of [
    ...BUILTIN_CAMPUS_FACULTY,
    ...BUILTIN_CAMPUS_STUDENTS,
    ...readLiveErpAccounts(),
  ]) {
    const eKey = acc.email.toLowerCase();
    const cKey = acc.code.toLowerCase();
    if (seenEmails.has(eKey) || seenCodes.has(cKey)) continue;
    seenEmails.add(eKey);
    seenCodes.add(cKey);
    combined.push(acc);
  }
  return combined;
}

export function getCampusStudents(): CampusUserAccount[] {
  return getCampusAccounts().filter((a) => a.role === 'Student');
}

export interface CampusAuthResult {
  account: CampusUserAccount | null;
  error: string | null;
}

export function authenticateCampusLogin(
  identifier: string,
  password: string
): CampusAuthResult {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanId) {
    return { account: null, error: 'Enter your campus email, roll number, or staff code.' };
  }
  if (!cleanPass) {
    return { account: null, error: 'Enter your password (demo password: demo123).' };
  }

  const accounts = getCampusAccounts();
  const matched = accounts.find(
    (a) => a.email.toLowerCase() === cleanId || a.code.toLowerCase() === cleanId
  );
  if (!matched) {
    return {
      account: null,
      error: 'No campus account matched that email, roll number, or staff code.',
    };
  }

  // Matches ERP authenticateCampusUser rule: demo123 OR own roll/staff code
  const validPass =
    cleanPass === DEFAULT_DEMO_PASSWORD ||
    cleanPass.toLowerCase() === matched.code.toLowerCase();
  if (!validPass) {
    return {
      account: null,
      error:
        matched.role === 'Student'
          ? `Incorrect password. Use "${DEFAULT_DEMO_PASSWORD}" or your Roll Number.`
          : `Incorrect password. Use "${DEFAULT_DEMO_PASSWORD}" or your Staff Code.`,
    };
  }

  return { account: matched, error: null };
}

export function loadActiveCampusUser(): CampusUserAccount | null {
  if (typeof window === 'undefined') return null;
  try {
    // 1. Check MCQ active session first
    const mcqRaw = window.localStorage.getItem(MCQ_SESSION_KEY);
    if (mcqRaw) {
      const parsed = JSON.parse(mcqRaw) as Partial<CampusUserAccount>;
      const role = normalizeRole(parsed.role);
      if (parsed.fullName && parsed.email && role) {
        return {
          id: parsed.id || `usr-${parsed.email}`,
          fullName: parsed.fullName,
          email: parsed.email,
          role,
          code: parsed.code || parsed.email.split('@')[0].toUpperCase(),
          department: parsed.department || 'Campus',
          semester: parsed.semester,
        };
      }
    }
    // 2. Seamlessly inherit live ClassTurn ERP session if signed in on /erp
    const erpRaw = window.sessionStorage.getItem(ERP_SESSION_KEY);
    if (erpRaw) {
      const parsed = JSON.parse(erpRaw) as {
        id?: string;
        fullName?: string;
        email?: string;
        role?: string;
        departmentOrUnit?: string;
      };
      const role = normalizeRole(parsed.role);
      if (parsed.fullName && parsed.email && role) {
        const unit = parsed.departmentOrUnit || 'Campus';
        const codeGuess =
          unit.split('·')[0].trim().toUpperCase() ||
          parsed.email.split('@')[0].toUpperCase();
        return {
          id: parsed.id || `erp-${parsed.email}`,
          fullName: parsed.fullName,
          email: parsed.email,
          role,
          code: codeGuess,
          department: unit,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveActiveCampusUser(account: CampusUserAccount): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MCQ_SESSION_KEY, JSON.stringify(account));
    // Also mirror into ERP sessionStorage key so switching to /erp keeps identity aligned
    window.sessionStorage.setItem(
      ERP_SESSION_KEY,
      JSON.stringify({
        id: account.id,
        fullName: account.fullName,
        email: account.email,
        password: '',
        role: account.role,
        departmentOrUnit:
          account.role === 'Student'
            ? `${account.code} · ${account.department}${account.semester ? ` Sem ${account.semester}` : ''}`
            : account.department,
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function signOutCampusUser(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MCQ_SESSION_KEY);
    window.sessionStorage.removeItem(ERP_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}
