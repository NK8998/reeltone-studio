import { ButtonLink } from '@/components/ui/button';
import { Brand } from '@/components/shell/brand';

export default function NotFound() {
  return <main className="message-page"><Brand large /><h1>Page could not be found</h1>
    <ButtonLink href="/">Return to Studio</ButtonLink></main>;
}
