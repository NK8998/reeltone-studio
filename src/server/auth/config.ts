import 'server-only';

export function liveConfig() {
  const issuer = process.env.STUDIO_AUTH_ISSUER;
  const api = process.env.REELTONE_SERVER_URL;
  const clientId = process.env.STUDIO_OIDC_CLIENT_ID;
  const clientSecret = process.env.STUDIO_OIDC_CLIENT_SECRET;
  const secret = process.env.STUDIO_SESSION_SECRET;
  if (!issuer || !api || !clientId || !clientSecret || !secret || Buffer.byteLength(secret) < 32) return null;
  try {
    const origin = new URL(process.env.STUDIO_ORIGIN || 'http://localhost:3103');
    const authIssuer = new URL(issuer);
    const internalIssuer = new URL(process.env.STUDIO_AUTH_INTERNAL_URL || issuer);
    const backend = new URL(api);
    if ([origin, authIssuer, internalIssuer, backend].some((url) => !['http:', 'https:'].includes(url.protocol) || url.username || url.password)) {
      return null;
    }
    if (internalIssuer.href !== internalIssuer.origin + '/') return null;
    return { origin, issuer: authIssuer, internalIssuer, api: backend, clientId, clientSecret, secret };
  } catch {
    return null;
  }
}

export const streamUrl = () => process.env.STUDIO_STREAM_URL || 'http://localhost:3102';
