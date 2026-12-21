import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', component: () => import('./views/HomeView.vue') },
    { path: '/licao/:level/:slug', component: () => import('./views/LessonView.vue'), props: true },
    { path: '/simulador/:id?', component: () => import('./views/SimulatorView.vue'), props: true },
    { path: '/sql/:id?', component: () => import('./views/SqlView.vue'), props: true },
    { path: '/nuvem', component: () => import('./views/CloudView.vue') },
    { path: '/desenhar', component: () => import('./views/DrawView.vue') },
    { path: '/caderno', component: () => import('./views/NotebookView.vue') },
    { path: '/laboratorios/:id?', component: () => import('./views/LabsView.vue'), props: true },
    { path: '/entrevistas/:id?', component: () => import('./views/InterviewView.vue'), props: true },
  ],
})
