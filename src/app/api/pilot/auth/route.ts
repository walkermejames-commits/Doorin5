import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? '').trim();
  const requestedRole = body.role === 'driver' || body.role === 'fc' ? body.role : null;
  const isLocal = process.env.NODE_ENV !== 'production';
  const fcCode = process.env.FC_ACCESS_CODE ?? (isLocal ? 'fc-local' : '');
  const driverCode = process.env.DRIVER_ACCESS_CODE ?? (isLocal ? 'driver-local' : '');
  const role = requestedRole ?? (code === driverCode ? 'driver' : 'fc');
  const expectedCode = role === 'fc' ? fcCode : driverCode;

  if (!code || code !== expectedCode) {
    return Response.json({ ok: false, error: 'Invalid pilot access code.' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, role });
  response.cookies.set('doorin5_pilot_access', role, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return response;
}
