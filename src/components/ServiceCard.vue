<template>
  <router-link
    :to="`/${provider}/${service.id}`"
    class="block bg-white rounded-xl shadow-sm hover:shadow-md transition p-5 border border-gray-100 relative"
  >
    <span v-if="badge" :class="badgeClass" class="absolute top-3 right-3 text-xs font-medium px-2 py-0.5 rounded-full">
      {{ badge }}
    </span>
    <div class="flex items-center gap-3 mb-2">
      <img :src="iconUrl" :alt="service.name" class="w-8 h-8" @error="$event.target.style.display='none';$event.target.nextElementSibling.style.display='inline'" />
      <span class="text-2xl" style="display:none">{{ service.icon }}</span>
      <h3 class="font-semibold text-gray-900">{{ service.name }}</h3>
    </div>
    <span class="inline-block text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-600 mb-2">
      {{ service.category }}
    </span>
    <p class="text-sm text-gray-600 line-clamp-2 mb-3">{{ service.description }}</p>
    <div class="flex flex-wrap gap-2 text-xs text-gray-400">
      <span v-if="service.limits">📊 {{ service.limits.length }} limits</span>
      <span v-if="service.runtimes">⚙️ {{ service.runtimes.filter(r => r.status === 'active').length }} runtimes</span>
    </div>
  </router-link>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getChangelog } from '../data/index.js'

const props = defineProps({ service: Object, provider: String })

const iconUrl = computed(() => {
  const base = `/icons/${props.provider}/${props.service.id}`
  return `${base}.svg`
})

const changes = ref([])
onMounted(async () => {
  changes.value = await getChangelog(props.service.id, props.provider)
})

const badge = computed(() => {
  if (!changes.value.length) return null
  const latest = changes.value[0].date
  if (!latest) return null
  const days = Math.floor((new Date() - new Date(latest)) / (1000 * 60 * 60 * 24))
  if (days <= 2) return 'New'
  if (days <= 15) return 'Updated'
  if (days <= 30) return 'Recent'
  return null
})

const badgeClass = computed(() => {
  if (badge.value === 'New') return 'bg-green-100 text-green-700'
  if (badge.value === 'Updated') return 'bg-blue-100 text-blue-700'
  if (badge.value === 'Recent') return 'bg-purple-100 text-purple-700'
  return ''
})
</script>
