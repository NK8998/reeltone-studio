'use client';

import { useEffect, useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Thumbnail } from '@/components/ui/details';
import { Notice } from '@/components/ui/feedback';
import { useUnsaved } from '@/components/ui/unsaved';
import type { Title } from '@/data/contracts';
import { useAction, useStudio } from '@/data/workspace';

type ArtworkKey = 'artwork' | 'backdrop' | 'thumbnail' | 'titleArt';
const options: { key: ArtworkKey; label: string; ratio: string; shape: string }[] = [
  { key: 'artwork', label: 'Portrait poster', ratio: '2:3', shape: 'portrait' },
  { key: 'thumbnail', label: 'Landscape thumbnail', ratio: '16:9', shape: 'landscape' },
  { key: 'backdrop', label: 'Cinematic backdrop', ratio: '16:9 or wider', shape: 'landscape' },
  { key: 'titleArt', label: 'Transparent title art', ratio: 'Transparent PNG', shape: 'landscape' },
];

async function demoImage(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type)) {
    throw new Error('Choose a PNG, JPEG, WebP, or AVIF image.');
  }
  const input = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1000 / Math.max(input.width, input.height));
    canvas.width = Math.max(1, Math.round(input.width * scale));
    canvas.height = Math.max(1, Math.round(input.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the image.');
    context.drawImage(input, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.85);
  } finally { input.close(); }
}

export function ArtworkForm({ title, changed, onDirty }: { title: Title; changed: () => Promise<void>; onDirty: (dirty: boolean) => void }) {
  const { mode, request, notify } = useStudio();
  const action = useAction();
  const imageAction = useAction();
  const initial = Object.fromEntries(options.map(({ key }) => [key, title.metadata[key] ?? ''])) as Record<ArtworkKey, string>;
  const [values, setValues] = useState(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const current = JSON.stringify(values);
  const dirty = current !== baseline;
  useUnsaved(dirty);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const active = options.filter(({ key }) => mode === 'demo' || key === 'artwork' || key === 'backdrop');
  function setImage(key: ArtworkKey, value: string) {
    if (values[key] === value) return;
    setValues((previous) => ({ ...previous, [key]: value }));
  }
  return <form className="panel form-panel" onSubmit={(event) => {
    event.preventDefault();
    void action.run(async () => {
      const fields = Object.fromEntries(active.map(({ key }) => [key, values[key].trim() || null]));
      await request('saveTitle', { id: title.id, fields: { name: title.name, ...fields } });
      setBaseline(current);
      notify('Artwork saved.');
      await changed();
    });
  }}>
    <div className="section-heading"><h2>Artwork</h2><p>Set the imagery for this title in ReelTone Stream.</p></div>
    {mode === 'live' && <Notice tone="info">Use Azure-hosted image URLs for the poster and backdrop.</Notice>}
    <div className="artwork-grid">
      {active.map(({ key, label, ratio, shape }) => <section className="artwork-card" key={key}>
        <Thumbnail src={values[key]} className={`artwork-preview ${shape}`} />
        <div><h3>{label}</h3><small>{ratio}</small></div>
        {mode === 'demo' ? <label className="button button-secondary file-button"><ImagePlus size={16} />
          {values[key] ? 'Replace image' : 'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" aria-label={`Upload ${label.toLowerCase()}`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void imageAction.run(async () => setImage(key, await demoImage(file)));
            }} /></label> : <Field label={`${label} URL`}>
              <input type="url" value={values[key]} placeholder="https://" onChange={(event) => setImage(key, event.target.value)} />
            </Field>}
        {!!values[key] && <Button variant="quiet" onClick={() => setImage(key, '')}>Remove</Button>}
      </section>)}
    </div>
    {(values.backdrop || values.artwork) && <section className="artwork-stream-preview" aria-label="Artwork preview in Stream">
      <Thumbnail src={values.backdrop || values.artwork} />
      <div><small>Stream preview</small><h3>{title.name}</h3></div>
    </section>}
    <Notice>{imageAction.error || action.error}</Notice>
    <div className="form-actions"><Button type="submit" disabled={!dirty || action.pending || imageAction.pending}>
      <Save size={16} />{action.pending ? 'Saving…' : 'Save artwork'}
    </Button></div>
  </form>;
}
