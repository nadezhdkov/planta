import { describe, expect, it } from 'vitest'
import { LESSONS, LEVELS, VIDEOS, youtubeId } from './lessons'
import { scenarioIds } from '../sim/scenarios'

const SECTIONS = ['## Em uma frase', '## Por que isso existe', '## Analogia', '## Como funciona', '## Na entrevista', '## Pratique']

describe('lessons', () => {
  it('every level has lessons', () => {
    for (const l of LEVELS) expect(LESSONS.filter((x) => x.level === l.id).length).toBeGreaterThanOrEqual(8)
  })
  for (const l of LESSONS) {
    it(`${l.id} follows the lesson shape`, () => {
      for (const s of SECTIONS) expect(l.body, `missing "${s}"`).toContain(s)
      expect(l.body).toMatch(/## Trade-offs/)
      expect(l.quiz.length).toBeGreaterThanOrEqual(3)
      expect(l.resumo.length).toBeGreaterThan(10)
      if (l.level !== 'sql') expect(l.videos.length).toBeGreaterThan(0)
      if (l.pratica) expect(scenarioIds).toContain(l.pratica)
    })
  }
  it('lesson numbers are unique per level', () => {
    for (const lv of LEVELS) {
      const orders = LESSONS.filter((l) => l.level === lv.id).map((l) => l.order)
      expect(new Set(orders).size).toBe(orders.length)
    }
  })
})

describe('videos', () => {
  it('every video is a YouTube link with a title', () => {
    for (const [id, list] of Object.entries(VIDEOS)) for (const v of list) {
      expect(youtubeId(v.url), `${id}: ${v.url}`).toBeTruthy()
      expect(v.title).toBeTruthy()
    }
  })
})

import { LABS, INTERVIEWS } from './extras'
describe('labs and interviews', () => {
  it('labs load and point to real lessons', async () => {
    const { findLesson } = await import('./lessons')
    expect(LABS.length).toBeGreaterThanOrEqual(6)
    for (const l of LABS) if (l.licao) expect(findLesson(l.licao), l.id).toBeTruthy()
  })
  it('interviews load with six steps', () => {
    expect(INTERVIEWS.length).toBeGreaterThanOrEqual(2)
    for (const i of INTERVIEWS) {
      expect(i.passos.map((s) => s.id)).toEqual(['requisitos', 'estimativa', 'api', 'dados', 'desenho', 'tradeoffs'])
      if (i.pratica) expect(scenarioIds).toContain(i.pratica)
    }
  })
})
