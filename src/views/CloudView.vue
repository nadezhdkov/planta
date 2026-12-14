<script setup lang="ts">
import { computed, ref } from 'vue'
import { GROUPS, ICONS, COLORS, PIECES } from '../sim/catalog'
import { VIDEOS } from '../content/lessons'
import VideoList from '../components/VideoList.vue'
import type { Kind } from '../sim/sim'

const open = ref<Kind>()
const rows = computed(() => GROUPS.flatMap((g) => g.kinds.filter((k) => k !== 'client').map((k) => ({ group: g.title, kind: k, ...PIECES[k] }))))
</script>

<template>
  <main class="container page">
    <h1>Nuvem sem medo</h1>
    <p class="muted lead">
      AWS e Azure têm centenas de produtos, mas um sistema comum usa uns 10. Quase todos são a <b>mesma ideia</b> com nomes
      diferentes. Aprenda a ideia (coluna "O que é") e o nome vira detalhe.
    </p>

    <section class="panel basics">
      <h2>Três palavras antes de tudo</h2>
      <dl>
        <dt>Região</dt><dd>Um lugar do mundo onde a nuvem tem datacenters. Ex.: São Paulo (AWS <code>sa-east-1</code>, Azure <code>Brazil South</code>). Escolha a mais perto dos seus usuários.</dd>
        <dt>Zona de disponibilidade (AZ)</dt><dd>Datacenters separados dentro de uma região, com energia e rede próprias. Rodar em 2 ou 3 zonas faz o sistema sobreviver se um prédio inteiro cair.</dd>
        <dt>Gerenciado</dt><dd>A nuvem cuida da máquina, das atualizações e do backup; você só usa. Custa mais por hora, mas economiza muito trabalho. Para aprender e para times pequenos, quase sempre vale.</dd>
      </dl>
    </section>

    <h2>Tradutor de nuvem</h2>
    <p class="muted small">Clique numa linha para ver a analogia e quando não usar. Todas essas peças existem no <RouterLink to="/simulador">simulador</RouterLink>.</p>
    <div class="table">
      <table>
        <thead><tr><th>Ideia</th><th>AWS</th><th>Azure</th><th>O que é</th></tr></thead>
        <tbody>
          <template v-for="r in rows" :key="r.kind">
            <tr class="row" :class="{ open: open === r.kind }" @click="open = open === r.kind ? undefined : r.kind">
              <td><span class="idea"><component :is="ICONS[r.kind]" :size="17" :style="{ color: COLORS[r.kind] }" /> {{ r.names.generic }}</span><small class="muted">{{ r.group }}</small></td>
              <td>{{ r.names.aws || '—' }}</td>
              <td>{{ r.names.azure || '—' }}</td>
              <td>{{ r.what }}</td>
            </tr>
            <tr v-if="open === r.kind" class="detail">
              <td colspan="4"><b>Analogia:</b> {{ r.analogy }}<br /><b>Quando não usar:</b> {{ r.whenNot }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <section class="panel warn">
      <h2>Sobre conta na nuvem e cobrança</h2>
      <p>
        Para aprender você <b>não precisa</b> criar conta na AWS ou no Azure. Os <RouterLink to="/laboratorios">laboratórios</RouterLink> usam
        <b>LocalStack</b> (imita a AWS) e <b>Azurite</b> (imita o armazenamento do Azure), que rodam no seu computador pelo Docker, de graça.
      </p>
      <p class="muted">
        Se um dia criar uma conta de verdade: ative um <b>alerta de orçamento</b> antes de qualquer coisa, use a região mais barata que servir,
        e apague o que criou ao terminar. Recursos esquecidos ligados são a causa número 1 de conta surpresa.
      </p>
    </section>

    <h2>Vídeos: AWS para iniciantes</h2>
    <VideoList :videos="VIDEOS['aws-intro'] ?? []" />
    <h2>Vídeos: Azure para iniciantes</h2>
    <VideoList :videos="VIDEOS['azure-intro'] ?? []" />
  </main>
</template>

<style scoped>
h1 { font-size: 2.2rem; }
h2 { margin-top: 2rem; }
.lead { max-width: 75ch; font-size: 1.08rem; }
.basics h2, .warn h2 { margin-top: 0; font-size: 1.15rem; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 1.2rem; margin: 0; }
dt { font-weight: 700; color: var(--accent); }
dd { margin: 0; }
.table { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--radius); }
table { border-collapse: collapse; width: 100%; font-size: 0.93rem; }
th, td { padding: 0.6rem 0.8rem; text-align: left; vertical-align: top; border-bottom: 1px solid var(--line); }
th { background: var(--bg-2); position: sticky; top: 0; }
.row { cursor: pointer; }
.row:hover, .row.open { background: var(--panel); }
.idea { display: flex; align-items: center; gap: 0.45rem; font-weight: 700; }
td small { display: block; font-size: 0.75rem; }
.detail td { background: var(--bg-2); }
.warn { margin-top: 2rem; border-color: #4a3d12; }
</style>
