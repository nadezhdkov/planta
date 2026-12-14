import { parse } from 'yaml'
import { splitFrontmatter } from './frontmatter'
import { VIDEOS, renderMarkdown, type Video } from './lessons'

// ---- labs ----
export interface Lab { id: string; title: string; resumo: string; licao?: string; html: string }
const labFiles = import.meta.glob<string>('../../content/laboratorios/*.md', { query: '?raw', import: 'default', eager: true })
export const LABS: Lab[] = Object.entries(labFiles)
  .map(([p, src]) => {
    const id = p.split('/').pop()!.replace(/\.md$/, '')
    const { data, body } = splitFrontmatter(src)
    return { id, title: String(data.title), resumo: String(data.resumo ?? ''), licao: data.licao ? String(data.licao) : undefined, html: renderMarkdown(body) }
  })
  .sort((a, b) => a.id.localeCompare(b.id))

// ---- guided interviews ----
export interface Step { id: string; titulo: string; pergunta: string; dicas?: string[]; referencia: string }
export interface Interview {
  id: string; title: string; nivel: string; resumo: string; enunciado: string; videos: Video[]; pratica?: string; passos: Step[]
}
const ivFiles = import.meta.glob<string>('../../content/entrevistas/*.yaml', { query: '?raw', import: 'default', eager: true })

export function parseInterview(path: string, src: string): Interview {
  const id = path.split('/').pop()!.replace(/\.yaml$/, '')
  const d = parse(src) as Omit<Interview, 'id' | 'videos'> & { videos?: string }
  if (!d?.title || !Array.isArray(d.passos) || !d.passos.length) throw new Error(`${path}: needs title and passos`)
  for (const s of d.passos) if (!s.id || !s.titulo || !s.pergunta || !s.referencia) throw new Error(`${path}: step ${s.id} is incomplete`)
  if (d.videos && !VIDEOS[d.videos]) throw new Error(`${path}: unknown videos id ${d.videos}`)
  return { ...d, id, videos: d.videos ? VIDEOS[d.videos] : [] }
}
export const INTERVIEWS: Interview[] = Object.entries(ivFiles).map(([p, s]) => parseInterview(p, s)).sort((a, b) => a.id.localeCompare(b.id))
