<script setup lang="ts">
import { BookOpen, Cloud, Database, FlaskConical, MessagesSquare, NotebookPen, PenTool, Workflow } from 'lucide-vue-next'
const links = [
  { to: '/', label: 'Trilha', icon: BookOpen },
  { to: '/simulador', label: 'Simulador', icon: Workflow },
  { to: '/sql', label: 'Playground SQL', icon: Database },
  { to: '/nuvem', label: 'Nuvem', icon: Cloud },
  { to: '/entrevistas', label: 'Entrevistas', icon: MessagesSquare },
  { to: '/desenhar', label: 'Desenhar', icon: PenTool },
  { to: '/caderno', label: 'Caderno', icon: NotebookPen },
  { to: '/laboratorios', label: 'Laboratórios', icon: FlaskConical },
]
</script>

<template>
  <header class="top">
    <RouterLink to="/" class="brand">planta<span>system design</span></RouterLink>
    <nav>
      <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="nav" :class="{ exact: l.to === '/' }">
        <component :is="l.icon" :size="16" /> {{ l.label }}
      </RouterLink>
    </nav>
  </header>
  <RouterView />
</template>

<style scoped>
.top { display: flex; align-items: center; gap: 1.5rem; height: 60px; padding: 0 1.25rem; border-bottom: 1px solid var(--line); background: #08080aee; position: sticky; top: 0; z-index: 20; backdrop-filter: blur(6px); }
.brand { font-weight: 800; font-size: 1.25rem; color: var(--text); letter-spacing: -0.02em; text-decoration: none; display: flex; align-items: baseline; gap: 0.5rem; }
.brand span { font-family: var(--mono); font-size: 0.7rem; font-weight: 500; color: var(--muted); text-transform: lowercase; letter-spacing: 0; }
nav { display: flex; gap: 0.25rem; overflow-x: auto; }
.nav { display: inline-flex; align-items: center; gap: 0.4rem; color: var(--muted); padding: 0.35rem 0.65rem; border-radius: 6px; font-weight: 500; font-size: 0.88rem; white-space: nowrap; text-decoration: none; }
.nav:hover { color: var(--text); background: var(--panel-2); }
.nav.router-link-active:not(.exact), .nav.exact.router-link-exact-active { color: var(--text); background: var(--panel-2); box-shadow: inset 0 -2px 0 var(--accent); }
</style>
