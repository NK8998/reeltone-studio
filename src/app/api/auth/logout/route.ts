import { NextRequest, NextResponse } from 'next/server';
import { liveConfig } from '@/server/auth/config';
import { attemptCookie, sessionCookie } from '@/server/auth/session';

export async function POST(request: NextRequest) {
  const origin = liveConfig()?.origin ?? request.nextUrl;
  if (request.headers.get('origin') !== origin.origin) return new NextResponse(null, { status: 403 });
  const response = NextResponse.redirect(new URL('/sign-in', origin), 303);
  response.cookies.delete(sessionCookie);
  response.cookies.delete(attemptCookie);
  return response;
}
