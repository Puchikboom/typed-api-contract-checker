import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export type Contract = { name: string; path: string; expectedStatus: number; requiredKeys?: string[] };
export type Result = {name: string; passed: boolean; errors: string[]};
export function parseContracts(value: unknown): Contract[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error('Expected a nonempty contract array');
  return value.map((v: unknown) => {
    if (typeof v !== 'object' || v === null) throw new Error('Invalid contract');
    const c = v as Record<string, unknown>;
    if (typeof c.name !== 'string' || !c.name || typeof c.path !== 'string' || !c.path.startsWith('/') ||
      !Number.isInteger(c.expectedStatus) || Number(c.expectedStatus) < 100 || Number(c.expectedStatus) > 599 ||
      (c.requiredKeys !== undefined && (!Array.isArray(c.requiredKeys) || !c.requiredKeys.every(k=>typeof k==='string')))) throw new Error('Invalid contract fields');
    return c as Contract;
  });
}
export async function run(base: string, contracts: Contract[], fetcher = fetch): Promise<Result[]> {
  const origin = new URL(base);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) throw new Error('Invalid API origin');
  const results: Result[] = [];
  for (const c of contracts) {
    const errors: string[] = [];
    try {
      const url = new URL(c.path, origin);
      if (url.origin !== origin.origin) throw new Error('Cross-origin paths are not allowed');
      const response = await fetcher(url, {method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000)});
      if (response.status !== c.expectedStatus) errors.push('Expected HTTP ' + c.expectedStatus + ', received ' + response.status);
      if (c.requiredKeys?.length) {
        const json: unknown = await response.json();
        if (!json || typeof json !== 'object' || Array.isArray(json)) errors.push('Expected a JSON object');
        else for (const key of c.requiredKeys) if (!Object.prototype.hasOwnProperty.call(json,key)) errors.push('Missing key: ' + key);
      } else await response.body?.cancel();
    } catch (e) { errors.push(e instanceof Error ? e.message : String(e)); }
    results.push({name:c.name,passed:errors.length===0,errors});
  }
  return results;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const [base, file] = process.argv.slice(2);
    if (!base || !file) throw new Error('Usage: node check.ts https://api.example.com contracts.json');
    const results = await run(base, parseContracts(JSON.parse(await readFile(file,'utf8'))));
    console.log(JSON.stringify(results,null,2));
    if(results.some(r=>!r.passed)) process.exitCode=1;
  } catch(e) { console.error(e instanceof Error ? e.message : e); process.exitCode=2; }
}
