import { NextRequest, NextResponse } from 'next/server';
import { StudioError } from '@/data/contracts';
import { accountRequest } from '@/features/admin/data';
import { liveConfig } from '@/server/auth/config';
import { getSession } from '@/server/auth/session';

const headers = { 'Cache-Control': 'private, no-store' };
const failure = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const config = liveConfig();
  if (!config || request.headers.get('origin') !== config.origin.origin) return failure('Invalid Studio request.', 403);
  const session = await getSession();
  if (!session) return failure('Sign in to Studio again.', 401);
  try {
    const payload = await request.text();
    if (payload.length > 4096) return failure('This request is too large.', 413);
    const { id } = await params;
    return NextResponse.json(await accountRequest(session.accessToken, id, JSON.parse(payload)), { headers });
  } catch (error) {
    if (error instanceof SyntaxError) return failure('Invalid Studio request.', 400);
    if (error instanceof StudioError) return failure(error.message, error.status);
    return failure('Studio could not save account access.', 500);
  }
}
