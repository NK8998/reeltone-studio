import { redirect } from 'next/navigation';
import { liveConfig } from '@/server/auth/config';

export const dynamic = 'force-dynamic';

export default function Home() {
  redirect(liveConfig() ? '/live/titles' : '/demo/titles');
}
