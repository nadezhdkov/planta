import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import { parse } from 'yaml'
import lojaSql from '../../content/sql/loja.sql?raw'
import exFile from '../../content/sql/exercicios.yaml?raw'

export { lojaSql }

export interface Exercise { id: string; licao: string; titulo: string; enunciado: string; dica?: string; ordenado?: boolean; solucao: string }
export const EXERCISES = parse(exFile) as Exercise[]

export interface QueryResult { columns: string[]; rows: unknown[][] }
export interface RunOutput { results: QueryResult[]; changes: number; ms: number }

let sqlJs: Promise<SqlJsStatic> | undefined
/** Loads the SQLite WebAssembly module once. `locate` tells it where the .wasm file is served from. */
export const loadSql = (locate?: (file: string) => string) => (sqlJs ??= initSqlJs(locate ? { locateFile: locate } : undefined))

/** A fresh in-memory database with the example shop already loaded. */
export async function createShop(locate?: (file: string) => string): Promise<Database> {
  const SQL = await loadSql(locate)
  const db = new SQL.Database()
  db.run('PRAGMA foreign_keys = ON;')
  db.run(lojaSql)
  return db
}

/** Runs one or more statements. Throws the database's own error message on failure. */
export function runSql(db: Database, sql: string): RunOutput {
  const t0 = performance.now()
  const res = db.exec(sql)
  return { results: res.map((r) => ({ columns: r.columns, rows: r.values })), changes: db.getRowsModified(), ms: performance.now() - t0 }
}

const norm = (v: unknown) => (typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : v === null ? 'NULL' : String(v))

export interface Verdict { ok: boolean; message: string }

/** Compares what the learner got with the reference answer (column names are ignored). */
export function check(db: Database, ex: Exercise, userSql: string): Verdict {
  let mine: QueryResult | undefined
  try { mine = runSql(db, userSql).results.at(-1) } catch (e) { return { ok: false, message: `Erro: ${(e as Error).message}` } }
  if (!mine) return { ok: false, message: 'A consulta não devolveu linhas. Use um SELECT.' }
  const want = runSql(db, ex.solucao).results.at(-1)!
  if (mine.columns.length !== want.columns.length) return { ok: false, message: `Esperava ${want.columns.length} coluna(s), mas vieram ${mine.columns.length}.` }
  if (mine.rows.length !== want.rows.length) return { ok: false, message: `Esperava ${want.rows.length} linha(s), mas vieram ${mine.rows.length}.` }
  const key = (r: unknown[]) => r.map(norm).join('\u0001')
  const a = mine.rows.map(key), b = want.rows.map(key)
  if (!ex.ordenado) { a.sort(); b.sort() }
  const same = a.every((x, i) => x === b[i])
  if (same) return { ok: true, message: 'Correto!' }
  const orderOnly = ex.ordenado && [...a].sort().every((x, i) => x === [...b].sort()[i])
  return { ok: false, message: orderOnly ? 'Os valores estão certos, mas a ordem não é a pedida.' : 'O número de linhas está certo, mas os valores são diferentes.' }
}
