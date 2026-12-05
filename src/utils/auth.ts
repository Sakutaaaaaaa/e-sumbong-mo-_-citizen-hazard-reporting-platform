import { AuthUser, MunicipalDepartment, UserRole } from '../types';

export const SESSION_STORAGE_KEY = 'iulat_montalban_auth_session';

export const DEMO_USERS: Record<string, AuthUser> = {
  resident: {
    id: 'user-resident-01',
    name: 'Mahathir Kusain',
    email: 'kusainmatt@gmail.com',
    phone: '+63 917 555 4921',
    role: 'citizen',
    barangay: 'Barangay San Jose',
    positionTitle: 'Montalban Resident & Community Watch',
  },
  dispatcher: {
    id: 'user-staff-01',
    name: 'Director Dennis Hernandez',
    email: 'mdrrmo.montalban@gmail.com',
    phone: '+63 920 955 7241',
    role: 'admin',
    department: 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)',
    staffId: 'MDRRMO-DISP-08',
    positionTitle: 'Lead Operations Triage Officer',
  },
  engineer: {
    id: 'user-staff-02',
    name: 'Engr. Armando V. San Jose',
    email: 'meo.montalban@gmail.com',
    phone: '+63 918 432 1098',
    role: 'admin',
    department: 'Montalban Municipal Engineering Office (MEO)',
    staffId: 'MEO-ENG-14',
    positionTitle: 'Municipal Works & Infrastructure Inspector',
  },
};

export interface RegistrationData {
  name: string;
  email: string;
  phone: string;
  barangay: string;
  password: string;
  confirmPassword: string;
}

export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

export function validatePhilippinePhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  // Accepts 09XXXXXXXXX, +639XXXXXXXXX, or 9XXXXXXXXX with optional spaces/dashes
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^((\+639\d{9})|(09\d{9})|(9\d{9}))$/.test(cleaned);
}

export function validateLoginForm(
  identifier: string,
  password: string
): { isValid: boolean; error?: string } {
  if (!identifier || !identifier.trim()) {
    return { isValid: false, error: 'Please enter your email, mobile number, or Staff ID' };
  }
  if (!password || password.length < 4) {
    return { isValid: false, error: 'Password must be at least 4 characters long' };
  }
  return { isValid: true };
}

export function validateRegistrationForm(data: RegistrationData): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!data.name || data.name.trim().length < 3) {
    errors.name = 'Full name must be at least 3 characters';
  }
  if (!validateEmail(data.email)) {
    errors.email = 'Please provide a valid email address';
  }
  if (!validatePhilippinePhone(data.phone)) {
    errors.phone = 'Please provide a valid Philippine mobile number (e.g. 0917 123 4567)';
  }
  if (!data.barangay || !data.barangay.trim()) {
    errors.barangay = 'Please select your Montalban barangay';
  }
  if (!data.password || data.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  } else if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function authenticateUser(
  identifier: string,
  password: string,
  rolePreference: UserRole = 'citizen'
): { success: boolean; user?: AuthUser; error?: string } {
  const val = validateLoginForm(identifier, password);
  if (!val.isValid) {
    return { success: false, error: val.error };
  }

  const cleanId = identifier.trim().toLowerCase();

  // Match demo users by email, staff ID, or username
  for (const key of Object.keys(DEMO_USERS)) {
    const u = DEMO_USERS[key];
    if (
      u.email.toLowerCase() === cleanId ||
      (u.staffId && u.staffId.toLowerCase() === cleanId) ||
      u.name.toLowerCase() === cleanId
    ) {
      return { success: true, user: u };
    }
  }

  // Allow custom credentials with fallback mapping
  if (rolePreference === 'admin') {
    return {
      success: true,
      user: {
        id: `user-admin-${Date.now()}`,
        name: identifier.includes('@') ? identifier.split('@')[0] : identifier,
        email: identifier.includes('@') ? identifier : `${cleanId}@montalban.gov.ph`,
        phone: '+63 920 123 4567',
        role: 'admin',
        department: 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)',
        staffId: `MDRRMO-${Math.floor(1000 + Math.random() * 9000)}`,
        positionTitle: 'Municipal Operations Officer',
      },
    };
  }

  return {
    success: true,
    user: {
      id: `user-res-${Date.now()}`,
      name: identifier.includes('@') ? identifier.split('@')[0] : identifier,
      email: identifier.includes('@') ? identifier : `${cleanId}@montalban-citizen.ph`,
      phone: '+63 917 999 0000',
      role: 'citizen',
      barangay: 'Barangay San Jose',
      positionTitle: 'Montalban Resident',
    },
  };
}

export function registerResident(data: RegistrationData): {
  success: boolean;
  user?: AuthUser;
  error?: string;
} {
  const check = validateRegistrationForm(data);
  if (!check.isValid) {
    const firstError = Object.values(check.errors)[0];
    return { success: false, error: firstError };
  }

  const newUser: AuthUser = {
    id: `user-reg-${Date.now()}`,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    role: 'citizen',
    barangay: data.barangay,
    positionTitle: `Resident of ${data.barangay}`,
  };

  return { success: true, user: newUser };
}

export function saveAuthSession(user: AuthUser, rememberMe = true): void {
  if (typeof window === 'undefined') return;
  try {
    const data = JSON.stringify(user);
    if (rememberMe) {
      localStorage.setItem(SESSION_STORAGE_KEY, data);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, data);
    }
  } catch (err) {
    console.error('Failed to save session:', err);
  }
}

export function loadAuthSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const local = localStorage.getItem(SESSION_STORAGE_KEY);
    if (local) {
      return JSON.parse(local) as AuthUser;
    }
    const sess = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (sess) {
      return JSON.parse(sess) as AuthUser;
    }
  } catch (err) {
    console.error('Failed to load session:', err);
  }
  return null;
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear session:', err);
  }
}

export function isAutoStartRequested(searchString = ''): boolean {
  try {
    const query = typeof window !== 'undefined' ? window.location.search : searchString;
    const params = new URLSearchParams(query);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}
