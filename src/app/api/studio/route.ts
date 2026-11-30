import { NextRequest, NextResponse } from 'next/server';
import { liveRequest } from '@/data/live/adapter';
import { StudioError, type Command } from '@/data/contracts';
import { liveConfig } from '@/server/auth/config';
import { getSession } from '@/server/auth/session';

export async function POST(request: NextRequest) {
  const config = liveConfig();
  if (!config) return NextResponse.json({ error: 'Live mode is not configured.' }, { status: 503 });
  if (request.headers.get('origin') !== config.origin.origin) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Sign in to Studio again to continue.' }, { status: 401 });
  try {
    const body = await request.text();
    if (body.length > 100000) throw new StudioError('This request is too large.', 413);
    const command = JSON.parse(body) as Command;
    if (!command || typeof command.operation !== 'string' || !command.input || typeof command.input !== 'object') {
      throw new StudioError('Invalid Studio request.', 400);
    }
    const data = await liveRequest(session.accessToken, command);
    return NextResponse.json({ data: data ?? null }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const status = error instanceof StudioError ? error.status : error instanceof SyntaxError ? 400 : 500;
    const message = error instanceof StudioError ? error.message : 'Studio could not complete this request.';
    return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
