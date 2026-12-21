import { Marked } from 'marked'
import { splitFrontmatter } from './frontmatter'
import videosJson from '../../content/videos.json'

export type Level = 'junior' | 'pleno' | 'senior' | 'sql'

export const LEVELS: { id: Level; title: string; tagline: string }[] = [
  { id: 'junior', title: 'Júnior', tagline: 'As peças básicas: cliente, servidor, API, banco, cache, fila, concorrência. Resolver o problema e explicar com clareza.' },
  { id: 'pleno', title: 'Pleno', tagline: 'Por que escolher cada peça: escala, load balancer, SQL x NoSQL, CDN, estimativas, falhas, serverless.' },
  { id: 'senior', title: 'Sênior', tagline: 'Milhões de usuários: réplicas, sharding, CAP, microsserviços, eventos, multi-região, deploy, migração de monólito.' },
  { id: 'sql', title: 'SQL', tagline: 'Trilha paralela: de SELECT a índices, transações e plano de execução. Faça junto com o nível Júnior e use nas entrevistas.' },
]

export interface QuizItem { pergunta: string; opcoes: string[]; certa: number; porque: string }
export interface Video { url: string; title: string; channel: string; lang: 'pt' | 'en'; why: string }

export interface Lesson {
  /** `junior/01-cliente-servidor` */
  id: string
  level: Level
  order: number
  title: string
  resumo: string
  videos: Video[]
  pratica?: string
  quiz: QuizItem[]
  body: string
}

export const VIDEOS = videosJson as Record<string, Video[]>

const files = import.meta.glob<string>('../../content/trilha/*/*.md', { query: '?raw', import: 'default', eager: true })

/** Parse one lesson file. Throws with a clear message on a malformed file (used by the content check). */
export function parseLesson(path: string, src: string, videos: Record<string, Video[]> = VIDEOS): Lesson {
  const m = /([a-z]+)\/(\d+)-([^/]+)\.md$/.exec(path)
  if (!m) throw new Error(`${path}: name must be <level>/<NN>-<slug>.md`)
  const level = m[1] as Level
  if (!LEVELS.some((l) => l.id === level)) throw new Error(`${path}: unknown level ${level}`)
  const { data, body } = splitFrontmatter(src)
  const quiz = (data.quiz ?? []) as QuizItem[]
  quiz.forEach((q, i) => {
    if (typeof q.pergunta !== 'string' || !Array.isArray(q.opcoes) || q.opcoes.length < 2) throw new Error(`${path}: quiz ${i + 1} needs pergunta and opcoes`)
    if (!Number.isInteger(q.certa) || q.certa < 0 || q.certa >= q.opcoes.length) throw new Error(`${path}: quiz ${i + 1} has a bad "certa"`)
  })
  if (typeof data.title !== 'string') throw new Error(`${path}: missing title`)
  const vid = data.videos ? String(data.videos) : ''
  if (vid && !videos[vid]) throw new Error(`${path}: unknown videos id ${vid}`)
  return {
    id: `${level}/${m[2]}-${m[3]}`, level, order: Number(m[2]), title: data.title, resumo: String(data.resumo ?? ''),
    videos: vid ? videos[vid] : [], pratica: data.pratica ? String(data.pratica) : undefined, quiz, body,
  }
}

export const LESSONS: Lesson[] = Object.entries(files)
  .map(([p, src]) => parseLesson(p, src))
  .sort((a, b) => LEVELS.findIndex((l) => l.id === a.level) - LEVELS.findIndex((l) => l.id === b.level) || a.order - b.order)

export const lessonsOf = (level: Level) => LESSONS.filter((l) => l.level === level)
export const findLesson = (id: string) => LESSONS.find((l) => l.id === id)

const md = new Marked({ gfm: true })
export const renderMarkdown = (src: string) => md.parse(src, { async: false }) as string

/** `https://www.youtube.com/watch?v=ID` -> `ID` */
export function youtubeId(url: string) {
  const m = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(url)
  return m?.[1]
}
