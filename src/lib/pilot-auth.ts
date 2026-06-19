import { cookies } from 'next/headers';
import { getRuntimeConfig } from './runtime-config';

export const PILOT_COOKIE_NAME = 'doorin5_pilot_access';

export async function isPilotSessionValid() {
  const cookieStore = await cookies();
  const value = cookieStore.get(PILOT_COOKIE_NAME)?.value;
  if (!value) return false;

  return value === 'fc' || value === 'driver' || value === 'pilot';
}

export async function getPilotRole() {
  const cookieStore = await cookies();
  const value = cookieStore.get(PILOT_COOKIE_NAME)?.value;
  return value === 'fc' || value === 'driver' || value === 'pilot' ? value : 'guest';
}

export async function requirePilotRole(allowed: Array<'fc' | 'driver' | 'pilot'>) {
  const config = getRuntimeConfig();
  if (config.deploymentMode !== 'production' && !config.authReady) return null;

  const role = await getPilotRole();
  if (role !== 'guest' && allowed.includes(role)) return null;
  return Response.json({ ok: false, error: 'Pilot access required.' }, { status: 401 });
}
