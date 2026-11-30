import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';

const csv = await readFile(new URL('../references/data/mock_data.csv', import.meta.url), 'utf8');
const rows = parse(csv, { columns: true, bom: true, skip_empty_lines: true });
const assets = rows.map((row) => ({
  id: row.video_id,
  addedAt: new Date(row.created_at.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00')).toISOString(),
  encodings: JSON.parse(row.resolutions),
}));
await writeFile(new URL('../src/data/demo/assets.json', import.meta.url), JSON.stringify(assets, null, 2) + '\n');
console.log(`Prepared ${assets.length} local demo asset records`);
