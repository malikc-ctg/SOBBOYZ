import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

/**
 * Every API handler must check who is calling, or be listed here with the
 * reason it is public. A new unprotected route fails this test.
 */
const PUBLIC_HANDLERS: Record<string, string> = {
  'GET auth/callback': 'completes a login; the code is verified by Supabase',
  'GET config': 'returns the public map token already shipped to browsers',
  'POST booking': 'public booking form',
  'POST employee-applications': 'public job application form',
  'GET employees/invite/verify': 'opened from an invite link before login',
  'POST employees/onboard': 'opened from an invite link before login',
  'POST pricing/quote': 'public price calculator, rate limited',
  'POST quote-events': 'anonymous quote form analytics, rate limited',
};

/** Handlers that only call another protected handler. */
const DELEGATES: Record<string, string> = {
  'GET contractors': 'getEmployees(',
  'POST contractors': 'postEmployees(',
  'POST cron/recurring-jobs': 'GET(request)',
};

/**
 * The refusal has to be returned, not just computed: `await requireRole(...)`
 * on its own line lets everyone through.
 */
const GATES = [
  /const (\w+) = await require(?:Role|Auth)\([^;]*\);\s*if \(\1 instanceof NextResponse\) return \1;/,
  /\.auth\.getUser\(\)[\s\S]{0,400}?if \([^)]*!user[^)]*\) (?:\{\s*)?return NextResponse\.json\([^;]*status: 401/,
  /if \(!isCronRequest\(request\)\) \{\s*return NextResponse\.json\([^;]*status: 401/,
  /= verifyQuoWebhook\([^;]*;\s*if \(!verification\.isValid\) \{[\s\S]{0,200}?status: 401/,
  /if \(!verifyZernioWebhook\(request\.headers, body\)\) \{\s*return NextResponse\.json\([^;]*status: 401/,
];

const API_DIR = path.resolve(__dirname, '../../app/api');

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(full);
    return entry.name === 'route.ts' ? [full] : [];
  });
}

function handlers() {
  return routeFiles(API_DIR).flatMap((file) => {
    const source = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const route = path.relative(API_DIR, path.dirname(file)).split(path.sep).join('/');
    const found = Array.from(
      source.matchAll(/export (?:async function|function|const) (GET|POST|PUT|PATCH|DELETE)\b/g)
    );
    return found.map((match, i) => ({
      name: `${match[1]} ${route}`,
      body: source.slice(match.index, found[i + 1]?.index ?? source.length),
    }));
  });
}

describe('API access control', () => {
  const all = handlers();

  it('finds the API handlers', () => {
    expect(all.length).toBeGreaterThan(150);
  });

  it('has no unprotected handler outside the public list', () => {
    const open = all
      .filter(({ body }) => !GATES.some((gate) => gate.test(body)))
      .filter(({ name, body }) => !(DELEGATES[name] && body.includes(DELEGATES[name])))
      .map(({ name }) => name)
      .filter((name) => !(name in PUBLIC_HANDLERS));
    expect(open).toEqual([]);
  });

  it('keeps the exception lists current', () => {
    const names = new Set(all.map((h) => h.name));
    const listed = [...Object.keys(PUBLIC_HANDLERS), ...Object.keys(DELEGATES)];
    expect(listed.filter((name) => !names.has(name))).toEqual([]);
  });

  it('limits every Sales OS handler to sales staff', () => {
    const loose = all
      .filter(({ name }) => / sales\//.test(name) && !name.endsWith('sales/webhooks/quo'))
      .filter(({ body }) => !body.includes('requireRole(SALES_ROLES)'))
      .map(({ name }) => name);
    expect(loose).toEqual([]);
  });

  it('keeps finance admin-only', () => {
    const loose = all
      .filter(({ name }) => / finance\//.test(name))
      .filter(({ body }) => !body.includes("requireRole(['admin'])"))
      .map(({ name }) => name);
    expect(loose).toEqual([]);
  });
});
