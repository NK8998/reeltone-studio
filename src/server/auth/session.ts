import 'server-only';
import { createHash } from 'node:crypto';
import { CompactEncrypt, compactDecrypt } from 'jose';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import type { Editor } from '@/data/contracts';
import { liveConfig } from './config';

export const sessionCookie = 'reeltone_studio_session';
export const attemptCookie = 'reeltone_studio_signin';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export type Attempt = { state: string; verifier: string; nonce: string; next: string; expiresAt: number };
export type Session = { accessToken: string; editor: Editor; expiresAt: number };

function key() {
  const config = liveConfig();
  if (!config) throw new Error('Studio Live mode is not configured');
  return createHash('sha256').update(config.secret).digest();
}

export async function readCookie<T extends Session | Attempt>(name: string): Promise<T | null> {
  const value = (await cookies()).get(name)?.value;
  if (!value || !liveConfig()) return null;
  try {
    const { plaintext } = await compactDecrypt(value, key(), { keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'] });
    const decoded = JSON.parse(decoder.decode(plaintext)) as { name: string; value: T };
    return decoded.name === name && decoded.value.expiresAt > Date.now() ? decoded.value : null;
  } catch {
    return null;
  }
}

export async function writeCookie(response: NextResponse, name: string, value: Session | Attempt) {
  const token = await new CompactEncrypt(encoder.encode(JSON.stringify({ name, value })))
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' }).encrypt(key());
  response.cookies.set(name, token, {
    secure: liveConfig()?.origin.protocol === 'https:', httpOnly: true, path: '/', sameSite: 'lax',
    maxAge: Math.max(1, Math.floor((value.expiresAt - Date.now()) / 1000)),
  });
}

export const getSession = () => readCookie<Session>(sessionCookie);
