<script setup lang="ts">
import { ExternalLink, Play } from 'lucide-vue-next'
import { ref } from 'vue'
import { youtubeId, type Video } from '../content/lessons'

defineProps<{ videos: Video[] }>()
// The player is only created when asked, so opening a lesson does not load YouTube.
const open = ref<string>()
</script>

<template>
  <div class="videos">
    <article v-for="v in videos" :key="v.url" class="video panel">
      <div class="frame">
        <iframe
          v-if="open === v.url && youtubeId(v.url)"
          :src="`https://www.youtube-nocookie.com/embed/${youtubeId(v.url)}?autoplay=1`"
          :title="v.title" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
        />
        <button v-else class="thumb" :aria-label="`Assistir: ${v.title}`" @click="open = v.url">
          <img :src="`https://i.ytimg.com/vi/${youtubeId(v.url)}/mqdefault.jpg`" alt="" loading="lazy" />
          <Play :size="34" class="play" />
        </button>
      </div>
      <div class="meta">
        <b>{{ v.title }}</b>
        <span class="muted small">{{ v.channel }}<template v-if="v.lang === 'en'"> · em inglês</template></span>
        <span class="small">{{ v.why }}</span>
        <a :href="v.url" target="_blank" rel="noopener" class="small ic">Abrir no YouTube <ExternalLink :size="13" /></a>
      </div>
    </article>
    <p class="muted small">Vídeos de outros canais, escolhidos com ajuda do Codex e conferidos um a um. Se algum sair do ar, avise para trocar.</p>
  </div>
</template>

<style scoped>
.videos { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 0.75rem; }
.video { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.frame { aspect-ratio: 16 / 9; background: #000; }
.frame iframe { width: 100%; height: 100%; border: 0; }
.thumb { all: unset; cursor: pointer; position: relative; display: block; width: 100%; height: 100%; }
.thumb img { width: 100%; height: 100%; object-fit: cover; opacity: 0.85; }
.thumb:hover img { opacity: 1; }
.play { position: absolute; inset: 0; margin: auto; color: #fff; filter: drop-shadow(0 2px 6px #000); }
.meta { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.8rem 1rem 1rem; }
.videos > p { grid-column: 1 / -1; margin: 0; }
</style>
