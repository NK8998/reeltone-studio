import 'server-only';
import * as oidc from 'openid-client';
import { liveConfig } from './config';

let configuration: Promise<oidc.Configuration> | undefined;

async function publicDiscovery(response: Response, issuer: URL, internalIssuer: URL) {
  if (!response.ok) return response;
  const metadata = await response.json() as Record<string, unknown>;
  for (const key of ['authorization_endpoint', 'token_endpoint', 'userinfo_endpoint', 'jwks_uri']) {
    const value = metadata[key];
    if (typeof value !== 'string') continue;
    const endpoint = new URL(value);
    if (endpoint.origin === issuer.origin) continue;
    if (endpoint.origin !== internalIssuer.origin || endpoint.username || endpoint.password || endpoint.hash) {
      throw new Error('Unexpected ReelTone Auth discovery endpoint');
    }
    const advertised = new URL(issuer);
    advertised.pathname = endpoint.pathname;
    advertised.search = endpoint.search;
    metadata[key] = advertised.href;
  }
  return Response.json(metadata);
}

export function signInProvider() {
  const config = liveConfig();
  if (!config) throw new Error('Studio Live mode is not configured');
  const options: oidc.DiscoveryRequestOptions = {};
  if (config.issuer.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(config.issuer.hostname)) {
    options.execute = [oidc.allowInsecureRequests];
  }
  if (config.internalIssuer.origin !== config.issuer.origin) {
    options[oidc.customFetch] = async (input, init) => {
      const original = new URL(input);
      if (original.origin !== config.issuer.origin) throw new Error('Unexpected ReelTone Auth endpoint');
      const target = new URL(config.internalIssuer);
      target.pathname = original.pathname;
      target.search = original.search;
      const body = init.body instanceof Uint8Array ? new Uint8Array(init.body) : init.body;
      const response = await fetch(target, { ...init, body, redirect: 'error' });
      if (original.pathname === '/.well-known/openid-configuration') {
        return publicDiscovery(response, config.issuer, config.internalIssuer);
      }
      return response;
    };
  }
  return configuration ??= oidc.discovery(
    config.issuer, config.clientId, config.clientSecret, oidc.ClientSecretBasic(config.clientSecret), options,
  ).then((provider) => {
    const endpoint = provider.serverMetadata().authorization_endpoint;
    if (!endpoint || new URL(endpoint).origin !== config.issuer.origin) {
      throw new Error('Unexpected ReelTone Auth authorization origin');
    }
    return provider;
  }).catch((error) => {
    configuration = undefined;
    throw error;
  });
}

export function safeNext(value: string | null) {
  return value && /^\/live\/(titles|series|jobs|media|admin)(?:[/?#]|$)/.test(value)
    && !/[\\\u0000-\u001f\u007f]/.test(value) ? value : '/live/titles';
}
