#!/usr/bin/env node
/**
 * Offline, resumable importer. Dry run is default; no network without --apply.
 * --sql writes the whole import as one SQL transaction (.env.import-tracker.sql, Git-ignored) for
 * `supabase db query -f`, so the hosted project needs only your Supabase CLI login, no service key.
 * --sql --sample=10 writes just 10 open jobs (.env.import-tracker.sample.sql) for a demo. Running the
 * full file later adds the rest and skips the jobs the sample already brought in.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, basename, dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const filename = args.find((arg) => !arg.startsWith('--'));
const sampleArg = args.find((arg) => arg.startsWith('--sample='));
const sample = sampleArg ? Number(sampleArg.slice('--sample='.length)) : null;
if (!filename || args.some((arg) => arg.startsWith('--') && !['--apply', '--sql'].includes(arg) && arg !== sampleArg) || (args.includes('--apply') && args.includes('--sql'))
  || (sampleArg && (!args.includes('--sql') || !Number.isInteger(sample) || sample < 1 || sample > 50))) {
  throw new Error('Usage: node scripts/import_tracker.mjs .env.import-tracker.local [--apply | --sql [--sample=10]]');
}
const path = resolve(filename);
if (!basename(path).startsWith('.env')) throw new Error('Use a Git-ignored .env* import payload');
try { execFileSync('git', ['check-ignore', '--quiet', '--no-index', path], { stdio: 'ignore' }); }
catch { throw new Error('Import payload must be Git-ignored'); }
const payload = JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const expected = { 'Project Tracker': 164, 'Project Tracker (COMPLETED)': 379, 'Project Tracker (PROPOSALS)': 14 };
if (payload.format_version !== 1 || !/^[0-9a-f]{64}$/.test(payload.workbook_sha256) || payload.expected_rows !== 557 || payload.rows?.length !== 557) throw new Error('Invalid tracker payload');
const seen = new Set();
const counts = {};
for (const row of payload.rows) {
  const identity = `${row.source_sheet}:${row.source_row}`;
  if (seen.has(identity) || !expected[row.source_sheet] || !Number.isInteger(row.source_row) || !row.source_cells || !row.mapped_values || !Array.isArray(row.validation_flags)) throw new Error('Invalid or repeated source identity');
  seen.add(identity); counts[row.source_sheet] = (counts[row.source_sheet] ?? 0) + 1;
  for (const key of ['first_contact_date','proposal_sent_date','proposal_accepted_date','filed_date','meeting_date']) {
    const date = row.mapped_values[key];
    if (date !== null && date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid mapped date');
  }
}
if (Object.entries(expected).some(([sheet, count]) => counts[sheet] !== count)) throw new Error('Tracker sheet totals changed');
// A few open jobs for a demo: one stage at a time so each stage shows up, most recent first.
function pickSample(rows, size) {
  const latest = (row) => ['meeting_date', 'filed_date', 'proposal_accepted_date', 'proposal_sent_date', 'first_contact_date']
    .map((key) => row.mapped_values[key] ?? '').sort().at(-1);
  const stages = new Map();
  for (const row of rows) {
    const values = row.mapped_values;
    if (values.historical_completed_unverified || !values.client_name?.trim() || !values.title?.trim()) continue;
    const stage = values.original_status?.trim() || 'Waiting';
    if (!stages.has(stage)) stages.set(stage, []);
    stages.get(stage).push(row);
  }
  for (const group of stages.values()) group.sort((a, b) => latest(b).localeCompare(latest(a)));
  const picked = [];
  while (picked.length < size && [...stages.values()].some((group) => group.length)) {
    for (const group of stages.values()) if (group.length && picked.length < size) picked.push(group.shift());
  }
  return picked;
}
if (args.includes('--sql')) {
  const rows = sample ? pickSample(payload.rows, sample) : payload.rows;
  const json = JSON.stringify(rows);
  const summary = JSON.stringify(payload.summary);
  const tag = '$tracker_rows$';
  if ([tag, '$import$'].some((quote) => json.includes(quote) || summary.includes(quote))) throw new Error('Payload contains the SQL quote tag');
  const sha = payload.workbook_sha256;
  const literal = (value) => `'${String(value).replaceAll("'", "''")}'`;
  // One statement (a DO block), since `supabase db query` runs a single statement. It's all or nothing.
  const sql = `-- Thadd's tracker, ${payload.filename}${sample ? `, a sample of ${rows.length} open jobs` : ''}. All or nothing; safe to run again (rows already imported are skipped).
do $import$
declare rid uuid; n integer; begin
 insert into public.import_runs(workbook_sha256,filename,expected_rows,summary)
  values('${sha}',${literal(payload.filename)},557,${tag}${summary}${tag}::jsonb)
  on conflict (workbook_sha256) do nothing;
 select id into rid from public.import_runs where workbook_sha256='${sha}';
 perform public.import_tracker_row(rid,x.row)
  from jsonb_array_elements(${tag}${json}${tag}::jsonb) with ordinality as x(row,n) order by x.n;
 select count(distinct project_id) into n from public.import_rows where import_run_id=rid;
 if n<${rows.length} then raise exception 'Expected at least ${rows.length} imported projects, found %', n; end if;
 -- The run is complete once every tracker row is in, whether that took one pass or a sample first.
 if n=557 then update public.import_runs set state='completed',imported_rows=557,completed_at=coalesce(completed_at,now()) where id=rid; end if;
end $import$;
`;
  const output = join(dirname(path), sample ? '.env.import-tracker.sample.sql' : '.env.import-tracker.sql');
  try { execFileSync('git', ['check-ignore', '--quiet', '--no-index', output], { stdio: 'ignore' }); }
  catch { throw new Error('SQL output must be Git-ignored'); }
  await writeFile(output, sql, 'utf8');
  console.log(JSON.stringify({ mode: sample ? 'sql-sample' : 'sql', output: basename(output), rows: rows.length, bytes: Buffer.byteLength(sql),
    ...(sample ? { jobs: rows.map((row) => `${row.mapped_values.office_prefix ?? ''}${row.mapped_values.project_number ?? '(no number)'} · ${row.mapped_values.original_status ?? 'Waiting'}`) } : { sheet_counts: counts }) }, null, 2));
} else if (!args.includes('--apply')) {
  console.log(JSON.stringify({ mode: 'dry-run', rows: payload.rows.length, sheet_counts: counts, workbook_sha256: payload.workbook_sha256, flag_counts: payload.summary.flag_counts }, null, 2));
} else {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for offline import');
  const endpoint = new URL(url);
  if (endpoint.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(endpoint.hostname)) throw new Error('HTTPS required for remote Supabase');
  if (!key.startsWith('sb_secret_')) {
    let role;
    try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role; } catch { /* report below */ }
    if (role !== 'service_role') throw new Error('A service-role credential is required; user/anon keys are forbidden');
  }
  async function request(route, method = 'GET', body, prefer) {
    const response = await fetch(new URL(`/rest/v1/${route}`, endpoint), { method,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Import request failed (${response.status}, ${error.code ?? 'unknown'}): ${error.message ?? 'See Supabase logs'}`);
    }
    const text = await response.text(); return text ? JSON.parse(text) : null;
  }
  await request('import_runs?on_conflict=workbook_sha256', 'POST', { workbook_sha256: payload.workbook_sha256, filename: payload.filename, expected_rows: 557, summary: payload.summary }, 'resolution=ignore-duplicates,return=minimal');
  const [run] = await request(`import_runs?workbook_sha256=eq.${payload.workbook_sha256}&select=id,imported_rows,state`);
  if (!run) throw new Error('Import run could not be established');
  let processed = 0;
  try {
    for (const row of payload.rows) {
      await request('rpc/import_tracker_row', 'POST', { p_run_id: run.id, p_row: row });
      processed += 1;
      if (processed % 100 === 0) console.log(`Checked ${processed}/557 source rows`);
    }
    const rows = await request(`import_rows?import_run_id=eq.${run.id}&select=project_id&limit=1000`);
    if (rows.length !== 557 || new Set(rows.map(row => row.project_id)).size !== 557) throw new Error('Server import reconciliation failed');
    await request(`import_runs?id=eq.${run.id}`, 'PATCH', { state: 'completed', imported_rows: 557, completed_at: new Date().toISOString() });
    console.log(JSON.stringify({ mode: 'applied', run_id: run.id, projects: 557, idempotent_source_identities: 557 }));
  } catch (error) {
    await request(`import_runs?id=eq.${run.id}`, 'PATCH', { state: 'failed' }).catch(() => {});
    throw error;
  }
}
