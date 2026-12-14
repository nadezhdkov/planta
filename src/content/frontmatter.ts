import { parse } from 'yaml'

/** Split `---\nyaml\n---\nbody` into data and body. */
export function splitFrontmatter(src: string): { data: Record<string, unknown>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src)
  if (!m) return { data: {}, body: src }
  return { data: (parse(m[1]) ?? {}) as Record<string, unknown>, body: m[2] }
}
