import { NextRequest, NextResponse } from 'next/server';
import * as oidc from 'openid-client';
import { liveConfig } from '@/server/auth/config';
import { signInProvider } from '@/server/auth/oidc';
import { attemptCookie, readCookie, sessionCookie, writeCookie, type Attempt } from '@/server/auth/session';

export async function GET(request: NextRequest) {
  const config = liveConfig();
  if (!config) return NextResponse.redirect(new URL('/sign-in?error=unconfigured', request.url));
  const attempt = await readCookie<Attempt>(attemptCookie);
  const failure = NextResponse.redirect(new URL('/sign-in?error=signin', config.origin));
  failure.cookies.delete(attemptCookie);
  if (!attempt) return failure;

  try {
    const provider = await signInProvider();
    const callback = new URL('/api/auth/callback' + request.nextUrl.search, config.origin);
    const tokens = await oidc.authorizationCodeGrant(provider, callback, {
      pkceCodeVerifier: attempt.verifier, expectedState: attempt.state, expectedNonce: attempt.nonce, idTokenExpected: true,
    });
    const claims = tokens.claims();
    if (!claims || !tokens.access_token) return failure;
    const profile = await oidc.fetchUserInfo(provider, tokens.access_token, claims.sub).catch(() => claims);
    const name = typeof profile.preferred_username === 'string' ? profile.preferred_username : 'Editor';
    const avatar = typeof profile.picture === 'string' && profile.picture.startsWith('https://') ? profile.picture : undefined;
    const response = NextResponse.redirect(new URL(attempt.next, config.origin));
    response.cookies.delete(attemptCookie);
    await writeCookie(response, sessionCookie, {
      editor: { name, avatar }, accessToken: tokens.access_token,
      expiresAt: Date.now() + Math.min(tokens.expires_in ?? 3600, 3600) * 1000,
    });
    return response;
  } catch (error) {
    if (error instanceof oidc.AuthorizationResponseError && error.error === 'access_denied' &&
        request.nextUrl.searchParams.get('state') === attempt.state) {
      const denied = NextResponse.redirect(new URL('/access-denied', config.origin));
      denied.cookies.delete(attemptCookie);
      denied.cookies.delete(sessionCookie);
      return denied;
    }
    return failure;
  }
}
