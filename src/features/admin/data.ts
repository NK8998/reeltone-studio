import 'server-only';
import { redirect } from 'next/navigation';
import { request, verifyEditor } from '@/data/live/adapter';
import { StudioError } from '@/data/contracts';
import { getSession } from '@/server/auth/session';
import type { Account, AccountsPage } from './contracts';

const endpoint = '/api/studio/admin/users';

export async function adminSession() {
  const session = await getSession();
  if (!session) redirect('/sign-in?next=/live/admin/users');
  let role;
  try {
    ({ role } = await verifyEditor(session.accessToken));
  } catch (error) {
    if (error instanceof StudioError && error.status === 403) redirect('/access-denied');
    if (error instanceof StudioError && error.status === 401) redirect('/sign-in?error=expired');
    throw error;
  }
  if (role !== 'admin') redirect('/live/titles');
  return session;
}

export function listAccounts(token: string, query: URLSearchParams) {
  return request<AccountsPage>(token, endpoint + '?' + query.toString());
}

export function accountRequest(token: string, id: string, body?: unknown) {
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id)) throw new StudioError('Invalid account ID.', 400);
  return request<Account>(token, endpoint + '/' + id, body === undefined ? 'GET' : 'PATCH', body);
}
