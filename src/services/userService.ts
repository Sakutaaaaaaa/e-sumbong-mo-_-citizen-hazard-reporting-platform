export interface AuthAccountPayload {
  name?: string;
  fullName?: string;
  email: string;
  password: string;
  phone?: string;
  role?: 'citizen' | 'admin';
  barangay?: string;
  department?: string;
  staffId?: string;
  positionTitle?: string;
}

export async function registerUserAccount(payload: AuthAccountPayload) {
  const response = await fetch('/api/users/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      name: (payload.name || payload.fullName || '').trim(),
      role: payload.role || 'citizen',
    }),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Failed to register account.');
  }

  return result.data;
}

export async function loginUserAccount(
  identifier: string,
  password: string,
  role?: 'citizen' | 'admin'
) {
  const response = await fetch('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, email: identifier, password, role }),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Invalid email/staff ID or password.');
  }

  return result.data;
}