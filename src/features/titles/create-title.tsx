'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check, Film, Tv } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Field } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { Breadcrumbs, PageHeading } from '@/components/ui/heading';
import { slugify, type Kind } from '@/data/contracts';
import { useAction, useStudio } from '@/data/workspace';

export function CreateTitle() {
  const { mode, request, notify } = useStudio();
  const router = useRouter();
  const action = useAction();
  const [kind, setKind] = useState<Kind>('movie');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [editedSlug, setEditedSlug] = useState(false);
  const chosenSlug = editedSlug ? slug : slugify(name);

  return <>
    <Breadcrumbs items={[{ label: 'Titles', href: `/${mode}/titles` }, { label: 'Create title' }]} />
    <PageHeading title="Create title" description="Start a draft for a movie or television show." />
    <form className="panel form-panel narrow-panel" onSubmit={(event) => {
      event.preventDefault();
      void action.run(async () => {
        const title = await request('createTitle', { kind, name: name.trim(), slug: chosenSlug.trim() });
        notify('Draft created.');
        router.push(`/${mode}/titles/${title.id}`);
      });
    }}>
      <fieldset className="type-options"><legend>Title type</legend>
        {[{ value: 'movie', label: 'Movie', description: 'A film, documentary, or short with one main video.', icon: Film },
          { value: 'series', label: 'TV Show', description: 'An episodic title with seasons and episodes.', icon: Tv }].map(({ value, label, description, icon: Icon }) =>
          <label className="type-option" key={value}>
            <input type="radio" name="kind" value={value} checked={(kind === 'series' ? 'series' : 'movie') === value}
              onChange={() => setKind(value as Kind)} />
            <span className="type-option-content"><Icon size={23} /><strong>{label}</strong><small>{description}</small></span>
            <Check size={16} className="type-check" aria-hidden />
          </label>)}
      </fieldset>
      <div className="field-grid">
        <Field label="Title name"><input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Slug" note="Use lowercase letters, numbers, and hyphens.">
          <input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={chosenSlug}
            onChange={(event) => { setEditedSlug(true); setSlug(event.target.value); }} />
        </Field>
      </div>
      {kind !== 'series' && <Field label="Format"><select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
        <option value="movie">Movie</option><option value="documentary">Documentary</option><option value="short">Short film</option><option value="animation">Animation</option>
      </select></Field>}
      <Notice>{action.error}</Notice>
      <div className="form-actions"><ButtonLink href={`/${mode}/titles`} variant="secondary">Cancel</ButtonLink>
        <Button type="submit" disabled={action.pending}><Check size={16} />{action.pending ? 'Creating…' : 'Create draft'}</Button></div>
    </form>
  </>;
}

