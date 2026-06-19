import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const protectedPaths = [
  '/api/dispatch',
  '/api/operations/summary',
  '/api/driver/jobs',
  '/api/driver/progress',
  '/api/driver/complete',
  '/api/driver/verify',
  '/api/fc/orders',
  '/api/link',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const fcCode = process.env.FC_ACCESS_CODE;
  const driverCode = process.env.DRIVER_ACCESS_CODE;
  const hasCodes = Boolean(fcCode && driverCode);
  const defaultLocalFallbackCodes = fcCode === 'fc-local' && driverCode === 'driver-local' && process.env.VERCEL_ENV !== 'production';

  if (!hasCodes || defaultLocalFallbackCodes) {
    return NextResponse.next();
  }

  const isProtected = protectedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!isProtected) {
    return NextResponse.next();
  }

  const cookie = request.cookies.get('doorin5_pilot_access')?.value;
  if (cookie === 'fc' || cookie === 'driver') {
    return NextResponse.next();
  }

  return NextResponse.json({ ok: false, error: 'Pilot access required.' }, { status: 401 });
}

export const config = {
  matcher: ['/api/dispatch', '/api/operations/summary', '/api/driver/jobs', '/api/driver/progress', '/api/driver/complete', '/api/driver/verify', '/api/fc/orders/:path*', '/api/link'],
};
