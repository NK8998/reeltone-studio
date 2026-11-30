import { AccessScreen } from '@/components/shell/access-screen';
import { liveConfig, streamUrl } from '@/server/auth/config';
import { safeNext } from '@/server/auth/oidc';

export const metadata = { title: 'Sign in' };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const message = error === 'unavailable' ? 'ReelTone Auth could not be reached.'
    : error === 'expired' ? 'Your session expired. Sign in again to continue.'
      : error === 'signin' ? 'Sign-in could not be completed. Please try again.' : undefined;
  return <AccessScreen mode="signin" error={message} next={safeNext(next ?? null)} configured={Boolean(liveConfig())} streamUrl={streamUrl()} />;
}
