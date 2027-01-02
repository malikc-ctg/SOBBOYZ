/**
 * For tests: a real Postgres inside this process with the content migrations
 * applied, used through the real Supabase client. Only the HTTP layer between
 * the two (PostgREST) is a stand-in. It understands what the content library
 * uses and refuses anything else, so a test cannot pass on a guess.
 */
import { readFileSync } from 'fs';
import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const MIGRATIONS = ['20261231200000_content_media.sql', '20270102010000_content_library.sql'];

/** The parts of the existing schema that the content library reads. */
const EXISTING = `
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create table auth.users (id uuid primary key);
  create table public.profiles (id uuid primary key, role text, full_name text, email text, title text);
  create table public.customers (id uuid primary key default gen_random_uuid(), full_name text, company_name text);
  create table public.employees (id uuid primary key, profile_id uuid, email text);
  create table public.jobs (
    id uuid primary key default gen_random_uuid(), job_number text not null, customer_id uuid references public.customers(id),
    service_type text, address_line1 text, city text, scheduled_date date,
    assigned_employee_id uuid, assigned_employee_ids uuid[]
  );
  create table public.job_offers (
    id uuid primary key default gen_random_uuid(), job_id uuid references public.jobs(id), employee_id uuid, status text
  );
  create table public.job_cleaners (job_id uuid references public.jobs(id), cleaner_id uuid, employee_id uuid);
  create table public.audit_logs (
    id uuid primary key default gen_random_uuid(), actor_id uuid, actor_email text, actor_role text, action text not null,
    entity_type text not null, entity_id uuid, old_values jsonb, new_values jsonb, ip_address text, user_agent text,
    metadata jsonb, created_at timestamptz default now()
  );
`;

export interface TestDatabase {
  db: PGlite;
  service: SupabaseClient;
  /** Answers a request the way Supabase's REST API does. */
  rest: (request: Request) => Promise<Response>;
  /** Runs SQL as the database owner, for setting a scene or looking behind the app. */
  sql: <T = Record<string, any>>(text: string, values?: unknown[]) => Promise<T[]>;
  /** Empties every table. */
  reset: () => Promise<void>;
}

export async function openTestDatabase(): Promise<TestDatabase> {
  const db = new PGlite();
  await db.exec(EXISTING);
  for (const file of MIGRATIONS) {
    await db.exec(readFileSync(path.resolve(__dirname, '../../../supabase/migrations', file), 'utf8'));
  }
  const layer = new RestLayer(db);
  const rest = (request: Request) => layer.answer(request);
  const service = createClient('http://database.test', 'service-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => rest(new Request(input, init)) },
  });
  return {
    db,
    service,
    rest,
    sql: async (text, values) => (await db.query(text, values)).rows as any[],
    reset: async () => {
      await db.exec(`
        truncate auth.users, public.profiles, public.customers, public.employees, public.jobs, public.audit_logs cascade;
        update public.content_sync set started_at = null, finished_at = null, last_event_at = null, error = null;
      `);
    },
  };
}

// ---------------------------------------------------------------- PostgREST, as far as needed

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;
const literal = (value: string) => `'${value.replace(/'/g, "''")}'`;

/** Splits on commas that are not inside parentheses, braces or quotes. */
function split(text: string): string[] {
  const parts = [''];
  let depth = 0;
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    if (!quoted && '({'.includes(char)) depth++;
    if (!quoted && ')}'.includes(char)) depth--;
    if (char === ',' && !depth && !quoted) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.filter(Boolean);
}

const COMPARE: Record<string, string> = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' };

function condition(column: string, test: string): string {
  const [, operator, value] = test.match(/^(\w+)\.([\s\S]*)$/) ?? [];
  const field = quote(column);
  if (operator === 'not') return `not (${condition(column, value)})`;
  if (operator === 'is' && ['null', 'true', 'false'].includes(value)) return `${field} is ${value}`;
  if (operator === 'in') {
    const list = split(value.slice(1, -1)).map((item) => literal(item.replace(/^"|"$/g, '')));
    return list.length ? `${field} in (${list.join(', ')})` : 'false';
  }
  if (operator === 'cs') return `${field} @> ${literal(value)}`;
  if (operator === 'ilike') return `${field} ilike ${literal(value.replace(/\*/g, '%'))}`;
  if (operator in COMPARE) return `${field} ${COMPARE[operator]} ${literal(value)}`;
  throw new Error(`The test database does not know the filter ${column}=${test}`);
}

/** A condition inside or=(...): column.test, and(...) or or(...). */
function nested(text: string): string {
  const group = text.match(/^(and|or)\(([\s\S]*)\)$/);
  if (group) return `(${split(group[2]).map(nested).join(` ${group[1]} `)})`;
  const dot = text.indexOf('.');
  return condition(text.slice(0, dot), text.slice(dot + 1));
}

interface Link {
  child: string;
  child_column: string;
  parent: string;
  parent_column: string;
  child_unique: boolean;
}

class RestLayer {
  private links: Promise<Link[]>;
  constructor(private db: PGlite) {
    this.links = this.db
      .query<Link>(
        `select c.conrelid::regclass::text as child, a.attname as child_column,
                c.confrelid::regclass::text as parent, b.attname as parent_column,
                exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indisunique
                  and i.indnkeyatts = 1 and i.indkey[0] = a.attnum) as child_unique
         from pg_constraint c
         join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
         join pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
         where c.contype = 'f' and cardinality(c.conkey) = 1`
      )
      .then((found) => found.rows);
  }

  async answer(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const [table, name] = url.pathname.replace('/rest/v1/', '').split('/');
    const body = request.method === 'GET' ? '' : await request.text();
    try {
      const rows = table === 'rpc' ? await this.call(name, body) : await this.run(request, table, url.searchParams, body);
      if (!rows) return new Response(null, { status: 204 });
      if (request.headers.get('accept')?.includes('vnd.pgrst.object')) {
        if (rows.length === 1) return Response.json(rows[0]);
        return Response.json(
          { code: 'PGRST116', message: 'Not a single row', details: `The result contains ${rows.length} rows` },
          { status: 406 }
        );
      }
      return Response.json(rows);
    } catch (error) {
      const { code = 'TEST', message, detail = null } = error as { code?: string; message: string; detail?: string };
      return Response.json({ code, message, details: detail, hint: null }, { status: 400 });
    }
  }

  private async call(name: string, body: string) {
    const signature = await this.db.query<{ name: string; type: string }>(
      `select * from (
         select unnest(proargnames[1:pronargs]) as name, unnest((proargtypes::oid[])::regtype[])::text as type
         from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace
       ) as arguments`,
      [name]
    );
    const given = signature.rows.filter((argument) => argument.name in JSON.parse(body));
    const unknown = Object.keys(JSON.parse(body)).filter((key) => !given.some((argument) => argument.name === key));
    if (unknown.length) throw new Error(`${name} has no argument ${unknown}`);
    const types = given.map((argument) => `${quote(argument.name)} ${argument.type}`).join(', ');
    const values = given.map(
      (argument) => `${quote(argument.name)} => (select ${quote(argument.name)} from json_to_record($1) as given(${types}))`
    );
    return this.rows(`select * from public.${quote(name)}(${values.join(', ')})`, given.length ? [body] : []);
  }

  private async run(request: Request, table: string, params: URLSearchParams, body: string) {
    const prefer = request.headers.get('prefer') ?? '';
    const filters: string[] = [];
    params.forEach((value, key) => {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(key)) return;
      if (key === 'or' || key === 'and') filters.push(nested(`${key}${value}`));
      else filters.push(condition(key, value));
    });
    const where = filters.length ? ` where ${filters.join(' and ')}` : '';
    const target = `public.${quote(table)}`;

    if (request.method === 'GET') {
      const order = split(params.get('order') ?? '').map((item) => {
        const [column, ...words] = item.split('.');
        const sql: Record<string, string> = { asc: 'asc', desc: 'desc', nullsfirst: 'nulls first', nullslast: 'nulls last' };
        return [quote(column), ...words.map((word) => sql[word])].join(' ');
      });
      const page = ['limit', 'offset'].flatMap((word) => (params.get(word) ? `${word} ${Number(params.get(word))}` : []));
      return this.rows(
        [
          `select ${await this.columns(table, 't', params.get('select') ?? '*')} from ${target} as t${where}`,
          order.length ? `order by ${order.join(', ')}` : '',
          ...page,
        ].join(' ')
      );
    }

    let change: string;
    if (request.method === 'DELETE') {
      change = `delete from ${target}${where}`;
    } else {
      const given = JSON.parse(body);
      const list = (Array.isArray(given) ? given : [given]) as Record<string, unknown>[];
      const columns = Array.from(new Set(list.flatMap((row) => Object.keys(row)))).map(quote);
      const values = `select ${columns.join(', ')} from json_populate_recordset(null::${target}, $1::json)`;
      if (request.method === 'PATCH') {
        change = `update ${target} set ${columns
          .map((column) => `${column} = (select ${column} from json_populate_recordset(null::${target}, $1::json))`)
          .join(', ')}${where}`;
      } else {
        change = `insert into ${target} (${columns.join(', ')}) ${values}`;
        if (prefer.includes('resolution=merge-duplicates')) {
          const key = split(params.get('on_conflict') ?? 'id').map(quote);
          change += ` on conflict (${key.join(', ')}) do update set ${columns
            .map((column) => `${column} = excluded.${column}`)
            .join(', ')}`;
        }
      }
    }
    const values = request.method === 'DELETE' ? [] : [Array.isArray(JSON.parse(body)) ? body : `[${body}]`];
    if (!prefer.includes('return=representation')) {
      await this.db.query(change, values);
      return null;
    }
    const columns = await this.columns(table, 't', params.get('select') ?? '*');
    return this.rows(`with t as (${change} returning *) select ${columns} from t`, values);
  }

  /** Runs a query and returns its rows as the JSON that PostgREST would send. */
  private async rows(sql: string, values: unknown[] = []): Promise<Record<string, unknown>[]> {
    // A change inside "with" has to stay at the top level of the statement.
    const [, change, read] = sql.match(/^with t as \(([\s\S]*) returning \*\) (select [\s\S]*)$/) ?? [];
    const wrapped = read
      ? `with t as (${change} returning *) select row_to_json(r)::text as row from (${read}) as r`
      : `select row_to_json(r)::text as row from (${sql}) as r`;
    return (await this.db.query<{ row: string }>(wrapped, values)).rows.map(({ row }) => JSON.parse(row));
  }

  /** The select list, with related rows nested as PostgREST nests them. */
  private async columns(table: string, alias: string, text: string): Promise<string> {
    const links = await this.links;
    const found = split(text).map(async (item) => {
      const related = item.match(/^(?:(\w+):)?(\w+)\(([\s\S]*)\)$/);
      if (!related) return item === '*' ? `${alias}.*` : `${alias}.${quote(item)}`;
      const [, label, other, inner] = related;
      const list = await this.columns(other, 'e', inner);
      const down = links.find((link) => link.child === other && link.parent === table);
      const up = links.find((link) => link.child === table && link.parent === other);
      if (!down && !up) throw new Error(`${table} and ${other} are not related`);
      const join = down
        ? `e.${quote(down.child_column)} = ${alias}.${quote(down.parent_column)}`
        : `e.${quote(up!.parent_column)} = ${alias}.${quote(up!.child_column)}`;
      const rows = `select ${list} from public.${quote(other)} as e where ${join}`;
      const many = down && !down.child_unique;
      return many
        ? `(select coalesce(json_agg(row_to_json(n)), '[]') from (${rows}) as n) as ${quote(label ?? other)}`
        : `(select row_to_json(n) from (${rows}) as n) as ${quote(label ?? other)}`;
    });
    return (await Promise.all(found)).join(', ');
  }
}
