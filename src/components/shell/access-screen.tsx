import { CircleHelp, Clapperboard, LockKeyhole, LogIn } from 'lucide-react';
import { Brand } from './brand';
import { ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';

type Props = { mode: 'signin' | 'denied' | 'unavailable'; configured?: boolean; error?: string; next?: string; editor?: string; streamUrl: string };

export function AccessScreen({ mode, configured, error, next, editor, streamUrl }: Props) {
  const denied = mode === 'denied';
  const unavailable = mode === 'unavailable';
  const unavailableSignIn = mode === 'signin' && !configured;
  const url = `/api/auth/login?${new URLSearchParams({ next: next ?? '/live/titles', ...(denied ? { switch: '1' } : {}) })}`;
  return <main className="access-layout">
    <div className="access-panel">
      <header><Brand large /></header>
      <section className="access-content" aria-labelledby="access-title">
        <span className="access-icon" aria-hidden="true">{denied ? <LockKeyhole size={22} /> : unavailable ? <CircleHelp size={22} /> : <Clapperboard size={22} />}</span>
        <h1 id="access-title">{denied ? 'Studio access required' : unavailable ? 'Live mode is unavailable' : 'Sign in to Studio'}</h1>
        <p>{denied ? `${editor || 'This ReelTone account'} doesn’t have access to Studio. Sign in with an account that has Studio access.`
          : unavailable ? 'Try again in a moment, or open Demo to explore Studio.'
            : unavailableSignIn ? 'Sign-in is unavailable. You can still explore Studio in Demo mode.'
            : 'Manage titles, review video, and publish to ReelTone Stream.'}</p>
        <Notice>{error}</Notice>
        <div className="access-actions">
          {!unavailable && (configured || denied) && <a className="button button-primary" href={url}><LogIn size={17} aria-hidden="true" />{denied ? 'Switch account' : 'Sign in with ReelTone'}</a>}
          {unavailable && configured && <ButtonLink href="/live/titles" variant="secondary">Try again</ButtonLink>}
          <ButtonLink href="/demo/titles" variant={unavailable || !configured && !denied ? 'primary' : 'secondary'}>Open Demo</ButtonLink>
        </div>
        {denied
          ? <a className="text-link" href={streamUrl}>Return to ReelTone Stream</a>
          : !unavailable && configured && <p className="access-note">Live access requires an authorized ReelTone account.</p>}
      </section>
    </div>
    <div className="access-image" aria-hidden="true">
      <img src="/artwork/editorial-quiet-tide.jpg" alt="" />
    </div>
  </main>;
}
