import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { config } from '../config.js';

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
}

class PgPoolClient implements DbClient {
  private pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const res = await this.pool.query(sql, params);
    return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
  }

  async exec(sql: string): Promise<void> {
    await this.pool.query(sql);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

class PGliteClient implements DbClient {
  private client: PGlite;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.client = new PGlite(dataDir);
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const res = await this.client.query<T>(sql, params);
    return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
  }

  async exec(sql: string): Promise<void> {
    await this.client.exec(sql);
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}

let dbInstance: (DbClient & { close?: () => Promise<void> }) | null = null;
let dbMode: 'postgres' | 'pglite' = 'pglite';

export function getDbMode() {
  return dbMode;
}

export function getDb(): DbClient {
  if (dbInstance) return dbInstance;

  const url = config.databaseUrl;
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    dbMode = 'postgres';
    dbInstance = new PgPoolClient(url);
  } else {
    dbMode = 'pglite';
    const rawPath = url.startsWith('pglite://') ? url.slice('pglite://'.length) : url;
    const baseRoot = process.cwd().endsWith('server')
      ? path.resolve(process.cwd(), '..')
      : process.cwd();
    const resolvedDir = path.isAbsolute(rawPath) ? rawPath : path.resolve(baseRoot, rawPath);
    dbInstance = new PGliteClient(resolvedDir);
  }
  return dbInstance;
}

export async function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  const db = getDb();
  await db.exec('BEGIN');
  try {
    const result = await fn(db);
    await db.exec('COMMIT');
    return result;
  } catch (err) {
    await db.exec('ROLLBACK');
    throw err;
  }
}

export async function closeDb(): Promise<void> {
  if (dbInstance?.close) {
    await dbInstance.close();
    dbInstance = null;
  }
}
