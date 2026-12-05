import { AuthUser } from '../types';
import {
  DEMO_USERS,
  RegistrationData,
  validateLoginForm,
  validateRegistrationForm,
} from '../utils/auth';

interface AuthApiResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

function normalizeAuthUser(raw: Record<string, unknown>): AuthUser {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    role: raw.role === 'admin' ? 'admin' : 'citizen',
    barangay: raw.barangay ? String(raw.barangay) : undefined,
    department: raw.department ? (String(raw.department) as AuthUser['department']) : undefined,
    staffId: raw.staffId ? String(raw.staffId) : undefined,
    positionTitle: raw.positionTitle ? String(raw.positionTitle) : undefined,
  };
}

function resolveLoginEmail(identifier: string): string {
  const clean = identifier.trim().toLowerCase();
  for (const user of Object.values(DEMO_USERS)) {
    if (user.staffId && user.staffId.toLowerCase() === clean) {
      return user.email;
    }
  }
  return identifier.trim();
}

export async function loginUserApi(
  identifier: string,
  password: string,
  role: 'citizen' | 'admin'
): Promise<AuthApiResult> {
  const check = validateLoginForm(identifier, password);
  if (!check.isValid) {
    return { success: false, error: check.error };
  }

  try {
    const resolvedEmail = resolveLoginEmail(identifier);
    const response = await fetch('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: identifier.trim(),
        email: resolvedEmail,
        password,
        role,
      }),
    });

    const payload = await response.json();
    if (!response.ok || !payload.success || !payload.data) {
      return {
        success: false,
        error: payload.error || 'Invalid credentials. Please try again.',
      };
    }

    return {
      success: true,
      user: normalizeAuthUser(payload.data),
    };
  } catch {
    return {
      success: false,
      error: 'Unable to connect to the backend server. Make sure npm run dev is running.',
    };
  }
}

export async function registerUserApi(data: RegistrationData): Promise<AuthApiResult> {
  const check = validateRegistrationForm(data);
  if (!check.isValid) {
    const firstError = Object.values(check.errors)[0];
    return { success: false, error: firstError };
  }

  try {
    const response = await fetch('/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        barangay: data.barangay,
        password: data.password,
        role: 'citizen',
        positionTitle: `Resident of ${data.barangay}`,
      }),
    });

    const payload = await response.json();
    if (!response.ok || !payload.success || !payload.data) {
      return {
        success: false,
        error: payload.error || 'Registration failed. Please check your details.',
      };
    }

    return {
      success: true,
      user: normalizeAuthUser(payload.data),
    };
  } catch {
    return {
      success: false,
      error: 'Unable to connect to the backend server. Make sure npm run dev is running.',
    };
  }
}

export async function deleteUserApi(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });

    const payload = await response.json();
    if (!response.ok || !payload.success) {
      return {
        success: false,
        error: payload.error || 'Hindi ma-delete ang user account.',
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error: 'Unable to connect to the backend server. Make sure npm run dev is running.',
    };
  }
}

export async function updateUserApi(
  userId: string,
  updates: { name?: string; phone?: string; barangay?: string }
): Promise<AuthApiResult> {
  try {
    const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });

    const payload = await response.json();
    if (!response.ok || !payload.success || !payload.data) {
      return {
        success: false,
        error: payload.error || 'Hindi ma-update ang user account.',
      };
    }

    return {
      success: true,
      user: normalizeAuthUser(payload.data),
    };
  } catch {
    return {
      success: false,
      error: 'Unable to connect to the backend server. Make sure npm run dev is running.',
    };
  }
}