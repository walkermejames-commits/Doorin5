import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? '').trim();
  const role = body.role === 'driver' ? 'driver' : 'fc';
  const isLocalDemo = process.env.NODE_ENV !== 'production';
  const fcCode = process.env.FC_ACCESS_CODE ?? (isLocalDemo ? 'fc-demo' : '');
  const driverCode = process.env.DRIVER_ACCESS_CODE ?? (isLocalDemo ? 'driver-demo' : '');
  const expectedCode = role === 'fc' ? fcCode : driverCode;

  if (!code || code !== expectedCode) {
    return Response.json({ ok: false, error: 'Invalid pilot access code.' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, role });
  response.cookies.set('doorin5_pilot_access', role, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return response;
}
