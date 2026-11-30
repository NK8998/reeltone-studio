import Link from 'next/link';

export function Brand({ href = '/', large = false }: { href?: string; large?: boolean }) {
  return <Link href={href} className={`brand ${large ? 'brand-large' : ''}`} aria-label="ReelTone Studio">
    <img className="brand-mark" src="/brand/reel_favicon.png" alt="" />
    <span className="brand-lockup"><img src="/brand/reel_logo_wide_no_icon.png" alt="" /><span>Studio</span></span>
  </Link>;
}
