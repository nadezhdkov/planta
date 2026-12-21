import { describe, expect, it } from 'vitest'
import { EXERCISES, check, createShop, runSql } from './engine'
import { LESSONS } from '../content/lessons'

describe('sql practice', () => {
  it('loads the shop', async () => {
    const db = await createShop()
    expect(runSql(db, 'SELECT COUNT(*) FROM pedidos').results[0].rows[0][0]).toBe(6)
  })
  it('exercise ids are unique and point to SQL lessons', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const e of EXERCISES) expect(LESSONS.some((l) => l.id === `sql/${e.licao}`), e.id).toBe(true)
  })
  for (const e of EXERCISES) {
    it(`reference answer of "${e.id}" passes its own check and returns rows`, async () => {
      const db = await createShop()
      expect(runSql(db, e.solucao).results.at(-1)!.rows.length).toBeGreaterThan(0)
      expect(check(db, e, e.solucao)).toEqual({ ok: true, message: 'Correto!' })
    })
  }
  it('rejects a wrong answer and reports errors', async () => {
    const db = await createShop()
    const ex = EXERCISES.find((e) => e.id === 'recife')!
    expect(check(db, ex, 'SELECT nome FROM clientes').ok).toBe(false)
    expect(check(db, ex, 'SELEC').message).toMatch(/Erro/)
  })
  it('enforces foreign keys', async () => {
    const db = await createShop()
    expect(() => runSql(db, "INSERT INTO pedidos VALUES (99, 999, '2025-07-01', 'pago')")).toThrow()
  })
})
