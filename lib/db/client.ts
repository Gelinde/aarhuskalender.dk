import "server-only";

import { neon } from "@neondatabase/serverless";

type DbError = { message: string; code?: string };
type DbResult<Mode extends "many" | "one" = "many"> = {
  data: Mode extends "one" ? any : any[];
  error: DbError | null;
  count: number | null;
};

type Filter =
  | { kind: "eq"; column: string; value: unknown }
  | { kind: "in"; column: string; value: unknown[] }
  | { kind: "is"; column: string }
  | { kind: "not-is"; column: string };

type Order = { column: string; ascending: boolean; nullsFirst?: boolean };

type Embed = { table: string; fk?: string; node: SelectNode };
type SelectNode = { columns: "*" | string[]; embeds: Embed[] };

type Fk = { fromTable: string; fromCol: string; toTable: string; toCol: string };
type Row = Record<string, unknown>;

type Sql = ReturnType<typeof neon>;

const globalDb = globalThis as typeof globalThis & {
  __neonSql?: Sql;
  __neonFks?: Promise<Fk[]>;
  __neonNumeric?: Promise<Map<string, Set<string>>>;
};

function connectionString() {
  const value = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!value) throw new Error("Missing DATABASE_URL");
  return value;
}

function sql() {
  globalDb.__neonSql ??= neon(connectionString());
  return globalDb.__neonSql;
}

async function raw(text: string, params: unknown[] = []) {
  const rows = await sql().query(text, params);
  return rows as Row[];
}

function ident(name: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Invalid identifier: ${name}`);
  }
  return `"${name}"`;
}

function normalizeError(error: unknown): DbError {
  if (error && typeof error === "object") {
    const record = error as { message?: string; code?: string; cause?: { code?: string } };
    return {
      message: record.message || "Database error",
      code: record.code || record.cause?.code,
    };
  }
  return { message: "Database error" };
}

function loadFks() {
  globalDb.__neonFks ??= raw(`
    select
      rel_from.relname as "fromTable",
      att_from.attname as "fromCol",
      rel_to.relname as "toTable",
      att_to.attname as "toCol"
    from pg_constraint c
    join pg_class rel_from on rel_from.oid = c.conrelid
    join pg_namespace nsp on nsp.oid = rel_from.relnamespace
    join pg_class rel_to on rel_to.oid = c.confrelid
    join lateral unnest(c.conkey, c.confkey) as cols(from_att, to_att) on true
    join pg_attribute att_from
      on att_from.attrelid = c.conrelid and att_from.attnum = cols.from_att
    join pg_attribute att_to
      on att_to.attrelid = c.confrelid and att_to.attnum = cols.to_att
    where c.contype = 'f' and nsp.nspname = 'public'
  `).then((rows) => rows as unknown as Fk[]);
  return globalDb.__neonFks;
}

function loadNumeric() {
  globalDb.__neonNumeric ??= raw(`
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public' and udt_name in ('numeric', 'decimal')
  `).then((rows) => {
    const map = new Map<string, Set<string>>();
    for (const row of rows) {
      const table = String(row.table_name);
      const column = String(row.column_name);
      const set = map.get(table) ?? new Set<string>();
      set.add(column);
      map.set(table, set);
    }
    return map;
  });
  return globalDb.__neonNumeric;
}

function coerce(table: string, row: Row, numeric: Map<string, Set<string>>) {
  const columns = numeric.get(table);
  if (!columns) return row;
  for (const column of columns) {
    const value = row[column];
    if (typeof value === "string" && value !== "") row[column] = Number(value);
  }
  return row;
}

function splitTop(input: string) {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of input) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

function parseSelect(input: string): SelectNode {
  const columns: string[] = [];
  const embeds: Embed[] = [];
  let star = false;

  for (const part of splitTop(input)) {
    const token = part.trim();
    if (!token) continue;
    const open = token.indexOf("(");
    if (open === -1) {
      if (token === "*") star = true;
      else columns.push(token);
      continue;
    }
    const head = token.slice(0, open).trim();
    const close = token.lastIndexOf(")");
    const inner = token.slice(open + 1, close);
    const [table, fk] = head.split("!").map((item) => item.trim());
    embeds.push({ table, fk: fk || undefined, node: parseSelect(inner) });
  }

  return { columns: star ? "*" : columns, embeds };
}

function columnRequested(node: SelectNode, column: string) {
  return node.columns === "*" || node.columns.includes(column);
}

function selectList(node: SelectNode, extra: string[]) {
  if (node.columns === "*") return "*";
  const columns = [...new Set([...node.columns, ...extra])];
  if (columns.length === 0) return "*";
  return columns.map(ident).join(", ");
}

function whereSql(filters: Filter[], params: unknown[]) {
  if (filters.length === 0) return "";
  const parts = filters.map((filter) => {
    const column = ident(filter.column);
    if (filter.kind === "eq") {
      params.push(filter.value);
      return `${column} = $${params.length}`;
    }
    if (filter.kind === "in") {
      if (filter.value.length === 0) return "false";
      const marks = filter.value.map((value) => {
        params.push(value);
        return `$${params.length}`;
      });
      return `${column} in (${marks.join(", ")})`;
    }
    if (filter.kind === "is") return `${column} is null`;
    return `${column} is not null`;
  });
  return ` where ${parts.join(" and ")}`;
}

function orderSql(orders: Order[]) {
  if (orders.length === 0) return "";
  const parts = orders.map((order) => {
    const direction = order.ascending ? "asc" : "desc";
    const nulls =
      order.nullsFirst == null ? "" : order.nullsFirst ? " nulls first" : " nulls last";
    return `${ident(order.column)} ${direction}${nulls}`;
  });
  return ` order by ${parts.join(", ")}`;
}

function resolveRel(parent: string, embed: Embed, fks: Fk[]) {
  const outgoing = fks.filter(
    (fk) =>
      fk.fromTable === parent &&
      fk.toTable === embed.table &&
      (!embed.fk || fk.fromCol === embed.fk),
  );
  const incoming = fks.filter(
    (fk) =>
      fk.fromTable === embed.table &&
      fk.toTable === parent &&
      (!embed.fk || fk.fromCol === embed.fk),
  );

  if (outgoing.length === 1 && (embed.fk || incoming.length === 0)) {
    return { kind: "many-to-one" as const, fromCol: outgoing[0].fromCol, toCol: outgoing[0].toCol };
  }
  if (incoming.length === 1 && outgoing.length === 0) {
    return { kind: "one-to-many" as const, fromCol: incoming[0].fromCol, toCol: incoming[0].toCol };
  }
  if (outgoing.length === 1) {
    return { kind: "many-to-one" as const, fromCol: outgoing[0].fromCol, toCol: outgoing[0].toCol };
  }
  throw new Error(`Cannot resolve relation ${parent} -> ${embed.table}`);
}

async function fetchTable(
  table: string,
  node: SelectNode,
  filters: Filter[],
  orders: Order[],
  preserve: string[],
) {
  const fks = node.embeds.length > 0 ? await loadFks() : [];
  const numeric = await loadNumeric();
  const extras = new Set<string>();
  const relations = node.embeds.map((embed) => {
    const relation = resolveRel(table, embed, fks);
    extras.add(relation.kind === "many-to-one" ? relation.fromCol : relation.toCol);
    return { embed, relation };
  });

  const params: unknown[] = [];
  const rows = (
    await raw(
      `select ${selectList(node, [...extras, ...preserve])} from ${ident(table)}${whereSql(filters, params)}${orderSql(orders)}`,
      params,
    )
  ).map((row) => coerce(table, row, numeric));

  for (const { embed, relation } of relations) {
    if (relation.kind === "many-to-one") {
      const ids = [...new Set(rows.map((row) => row[relation.fromCol]).filter((id) => id != null))];
      const children =
        ids.length === 0
          ? []
          : await fetchTable(
              embed.table,
              embed.node,
              [{ kind: "in", column: relation.toCol, value: ids }],
              [],
              [relation.toCol],
            );
      const byId = new Map(children.map((child) => [child[relation.toCol], child]));
      if (!columnRequested(embed.node, relation.toCol)) {
        for (const child of children) delete child[relation.toCol];
      }
      for (const row of rows) {
        const key = row[relation.fromCol];
        row[embed.table] = key == null ? null : (byId.get(key) ?? null);
      }
      continue;
    }

    const ids = [...new Set(rows.map((row) => row[relation.toCol]).filter((id) => id != null))];
    const children =
      ids.length === 0
        ? []
        : await fetchTable(
            embed.table,
            embed.node,
            [{ kind: "in", column: relation.fromCol, value: ids }],
            [],
            [relation.fromCol],
          );
    const groups = new Map<unknown, Row[]>();
    for (const child of children) {
      const key = child[relation.fromCol];
      const list = groups.get(key) ?? [];
      list.push(child);
      groups.set(key, list);
      if (!columnRequested(embed.node, relation.fromCol)) delete child[relation.fromCol];
    }
    for (const row of rows) row[embed.table] = groups.get(row[relation.toCol]) ?? [];
  }

  for (const row of rows) {
    for (const extra of extras) {
      if (!columnRequested(node, extra) && !preserve.includes(extra)) delete row[extra];
    }
  }

  return rows;
}

function rowsOf(payload: Record<string, unknown> | Record<string, unknown>[]) {
  return Array.isArray(payload) ? payload : [payload];
}

function insertColumns(rows: Record<string, unknown>[]) {
  return [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((key) =>
    rows.some((row) => row[key] !== undefined),
  );
}

class Query<Mode extends "many" | "one" = "many"> implements PromiseLike<DbResult<Mode>> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" | null = null;
  private filters: Filter[] = [];
  private orders: Order[] = [];
  private node: SelectNode | null = null;
  private payload: Record<string, unknown> | Record<string, unknown>[] | null = null;
  private mode: "many" | "one" | "maybe" = "many";
  private head = false;
  private onConflict: string[] = [];
  private ignoreDuplicates = false;
  private pending: Promise<DbResult<Mode>> | null = null;

  constructor(private table: string) {}

  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    if (this.op !== "insert" && this.op !== "update" && this.op !== "upsert") {
      this.op = "select";
      this.head = Boolean(options?.head);
    }
    this.node = parseSelect(columns);
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, unknown>) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  upsert(
    values: Record<string, unknown> | Record<string, unknown>[],
    options?: { onConflict?: string; ignoreDuplicates?: boolean },
  ) {
    this.op = "upsert";
    this.payload = values;
    this.onConflict = (options?.onConflict ?? "id").split(",").map((column) => column.trim());
    this.ignoreDuplicates = Boolean(options?.ignoreDuplicates);
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ kind: "eq", column, value });
    return this;
  }

  in(column: string, value: unknown[]) {
    this.filters.push({ kind: "in", column, value });
    return this;
  }

  is(column: string, value: null) {
    if (value !== null) throw new Error("Only IS NULL is supported");
    this.filters.push({ kind: "is", column });
    return this;
  }

  not(column: string, operator: string, value: unknown) {
    if (operator !== "is" || value !== null) {
      throw new Error(`Unsupported filter .not(${column}, ${operator})`);
    }
    this.filters.push({ kind: "not-is", column });
    return this;
  }

  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({
      column,
      ascending: options?.ascending !== false,
      nullsFirst: options?.nullsFirst,
    });
    return this;
  }

  maybeSingle(): Query<"one"> {
    this.mode = "maybe";
    return this as Query<"one">;
  }

  single(): Query<"one"> {
    this.mode = "one";
    return this as Query<"one">;
  }

  then<TResult1 = DbResult<Mode>, TResult2 = never>(
    onfulfilled?: ((value: DbResult<Mode>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    this.pending ??= this.execute();
    return this.pending.then(onfulfilled, onrejected);
  }

  private execute(): Promise<DbResult<Mode>> {
    return this.run().catch((error: unknown) => ({
      data: null,
      error: normalizeError(error),
      count: null,
    })) as Promise<DbResult<Mode>>;
  }

  private async run(): Promise<DbResult<any>> {
    if (this.op === "select") return this.runSelect();
    if (this.op === "insert") return this.runInsert(false);
    if (this.op === "upsert") return this.runInsert(true);
    if (this.op === "update") return this.runUpdate();
    if (this.op === "delete") return this.runDelete();
    throw new Error("Query has no operation");
  }

  private shape(rows: Row[]): DbResult<any> {
    if (this.mode === "many") return { data: rows, error: null, count: null };
    if (rows.length > 1) {
      return {
        data: null,
        error: { message: "JSON object requested, multiple rows returned" },
        count: null,
      };
    }
    if (rows.length === 1) return { data: rows[0], error: null, count: null };
    if (this.mode === "maybe") return { data: null, error: null, count: null };
    return {
      data: null,
      error: { message: "JSON object requested, no rows returned" },
      count: null,
    };
  }

  private async runSelect(): Promise<DbResult<any>> {
    if (this.head) {
      const params: unknown[] = [];
      const rows = await raw(
        `select count(*)::int as count from ${ident(this.table)}${whereSql(this.filters, params)}`,
        params,
      );
      return { data: null, error: null, count: Number(rows[0]?.count ?? 0) };
    }
    const rows = await fetchTable(this.table, this.node ?? { columns: "*", embeds: [] }, this.filters, this.orders, []);
    return this.shape(rows);
  }

  private async runInsert(upsert: boolean): Promise<DbResult<any>> {
    const rows = rowsOf(this.payload ?? []);
    if (rows.length === 0) return this.shape([]);
    const columns = insertColumns(rows);
    if (columns.length === 0) throw new Error("Insert has no columns");

    const params: unknown[] = [];
    const values = rows
      .map((row) => {
        const marks = columns.map((column) => {
          params.push(row[column] === undefined ? null : row[column]);
          return `$${params.length}`;
        });
        return `(${marks.join(", ")})`;
      })
      .join(", ");

    let conflict = "";
    if (upsert) {
      const target = this.onConflict.map(ident).join(", ");
      if (this.ignoreDuplicates) {
        conflict = ` on conflict (${target}) do nothing`;
      } else {
        const assignments = columns.map((column) => `${ident(column)} = excluded.${ident(column)}`);
        conflict = ` on conflict (${target}) do update set ${assignments.join(", ")}`;
      }
    }

    const returning =
      this.node == null
        ? ""
        : ` returning ${this.node.columns === "*" ? "*" : this.node.columns.map(ident).join(", ")}`;

    const inserted = await raw(
      `insert into ${ident(this.table)} (${columns.map(ident).join(", ")}) values ${values}${conflict}${returning}`,
      params,
    );
    const numeric = await loadNumeric();
    return this.shape(inserted.map((row) => coerce(this.table, row, numeric)));
  }

  private async runUpdate(): Promise<DbResult<any>> {
    if (this.filters.length === 0) throw new Error("Refusing to update without a filter");
    const values = (this.payload ?? {}) as Record<string, unknown>;
    const columns = Object.keys(values).filter((key) => values[key] !== undefined);
    if (columns.length === 0) return { data: null, error: null, count: null };

    const params: unknown[] = [];
    const assignments = columns.map((column) => {
      params.push(values[column]);
      return `${ident(column)} = $${params.length}`;
    });
    await raw(
      `update ${ident(this.table)} set ${assignments.join(", ")}${whereSql(this.filters, params)}`,
      params,
    );
    return { data: null, error: null, count: null };
  }

  private async runDelete(): Promise<DbResult<any>> {
    if (this.filters.length === 0) throw new Error("Refusing to delete without a filter");
    const params: unknown[] = [];
    await raw(`delete from ${ident(this.table)}${whereSql(this.filters, params)}`, params);
    return { data: null, error: null, count: null };
  }
}

export function createDb() {
  return {
    from(table: string) {
      return new Query(table);
    },
  };
}

export function createPublicClient() {
  return createDb();
}

export function createServiceClient() {
  return createDb();
}
