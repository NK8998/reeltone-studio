import { CircleHelp, Clapperboard, LockKeyhole, LogIn } from 'lucide-react';
import { Brand } from './brand';
import { ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';

type Props = { mode: 'signin' | 'denied' | 'unavailable'; configured?: boolean; error?: string; next?: string; editor?: string; streamUrl: string };

export function AccessScreen({ mode, configured, error, next, editor, streamUrl }: Props) {
  const denied = mode === 'denied';
  const unavailable = mode === 'unavailable';
  const url = `/api/auth/login?${new URLSearchParams({ next: next ?? '/live/titles', ...(denied ? { switch: '1' } : {}) })}`;
  return <main className="access-layout">
    <section className="access-panel">
      <Brand large />
      <div className="access-content">
        <span className="access-icon">{denied ? <LockKeyhole size={22} /> : unavailable ? <CircleHelp size={22} /> : <Clapperboard size={22} />}</span>
        <h1>{denied ? 'Studio access required' : unavailable ? 'Live mode is unavailable' : 'Sign in to Studio'}</h1>
        <p>{denied ? `The account ${editor || 'you used'} does not have the Studio editor role.`
          : unavailable ? 'Connect ReelTone Auth and ReelTone Server to use the live editorial workspace.'
            : 'Manage titles, review video, and publish to ReelTone Stream.'}</p>
        <Notice>{error}</Notice>
        <div className="access-actions">
          {(configured || denied) && <a className="button button-primary" href={url}><LogIn size={17} />{denied ? 'Switch Account' : 'Sign in with ReelTone'}</a>}
          <ButtonLink href="/demo/titles" variant={unavailable || !configured && !denied ? 'primary' : 'secondary'}>Open Demo</ButtonLink>
        </div>
        {denied
          ? <a className="text-link" href={streamUrl}>Return to ReelTone Stream</a>
          : <p className="access-note">Live access is restricted to authorized editors.</p>}
      </div>
    </section>
    <div className="access-image" aria-hidden="true">
      <img src="/artwork/editorial-quiet-tide.jpg" alt="" />
    </div>
  </main>;
}
