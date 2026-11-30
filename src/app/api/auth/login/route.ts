import { NextRequest, NextResponse } from 'next/server';
import * as oidc from 'openid-client';
import { liveConfig } from '@/server/auth/config';
import { safeNext, signInProvider } from '@/server/auth/oidc';
import { attemptCookie, writeCookie } from '@/server/auth/session';

export async function GET(request: NextRequest) {
  const config = liveConfig();
  if (!config) return NextResponse.redirect(new URL('/sign-in?error=unconfigured', request.url));
  try {
    const attempt = {
      state: oidc.randomState(), verifier: oidc.randomPKCECodeVerifier(), nonce: oidc.randomNonce(),
      next: safeNext(request.nextUrl.searchParams.get('next')), expiresAt: Date.now() + 600000,
    };
    const destination = oidc.buildAuthorizationUrl(await signInProvider(), {
      redirect_uri: new URL('/api/auth/callback', config.origin).href,
      scope: 'openid profile',
      code_challenge: await oidc.calculatePKCECodeChallenge(attempt.verifier), code_challenge_method: 'S256',
      state: attempt.state, nonce: attempt.nonce,
      ...(request.nextUrl.searchParams.get('switch') === '1' ? { prompt: 'login' } : {}),
    });
    const response = NextResponse.redirect(destination);
    await writeCookie(response, attemptCookie, attempt);
    return response;
  } catch {
    return NextResponse.redirect(new URL('/sign-in?error=unavailable', config.origin));
  }
}
