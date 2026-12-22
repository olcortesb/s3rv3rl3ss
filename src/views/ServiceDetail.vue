<template>
  <div v-if="service">
    <DataLoader :loading="loading" :error="error" @retry="load">

    <nav class="text-sm text-gray-400 mb-6 flex items-center gap-2">
      <router-link to="/" class="hover:text-gray-900 transition">Providers</router-link>
      <span>/</span>
      <router-link :to="`/${props.provider}`" class="hover:text-gray-900 transition capitalize">{{ props.provider.toUpperCase() }}</router-link>
      <span>/</span>
      <span class="text-gray-700">{{ service.name }}</span>
    </nav>

    <div class="border-b border-gray-200 pb-6 mb-6 max-w-3xl">
      <div class="flex items-center gap-4 mb-3">
        <img :src="iconUrl" :alt="service.name" class="w-10 h-10" :class="props.provider === 'stackit' ? 'brightness-0' : ''" @error="$event.target.style.display='none';$event.target.nextElementSibling.style.display='inline'" />
        <span class="text-3xl" style="display:none">{{ service.icon }}</span>
        <div>
          <h1 class="text-2xl font-bold text-gray-900">{{ service.name }}</h1>
          <div class="flex gap-2 mt-1">
            <span class="text-xs font-medium px-2 py-0.5 bg-gray-100 text-gray-600">{{ service.category }}</span>
            <span v-if="service.dataStatus === 'partial'" class="text-xs font-medium px-2 py-0.5 bg-yellow-50 text-yellow-700 border border-yellow-200">Partial data</span>
          </div>
        </div>
      </div>
      <p class="text-gray-500 text-sm">{{ service.description }}</p>
    </div>

    <div v-if="service.runtimes" class="border-b border-gray-100 py-6 mb-4 max-w-3xl">

      <div class="mb-2">
        <button @click="showRuntimes = !showRuntimes" class="flex items-center gap-2 font-semibold text-gray-900 mb-2 hover:text-gray-500 transition">
          <span class="text-xs">{{ showRuntimes ? '▼' : '▶' }}</span>
          Runtime Support
          <span class="text-xs font-normal text-gray-400">({{ service.runtimes.length }})</span>
        </button>
        <div v-show="showRuntimes" class="flex flex-wrap gap-2">
          <span
            v-for="rt in service.runtimes"
            :key="rt.name"
            :class="[
              'px-3 py-1 text-sm',
              runtimeClass(rt)
            ]"
            :title="rt.eol ? `EOL: ${rt.eol}${rt.identifier ? ' | ' + rt.identifier : ''}` : rt.identifier || ''"
          >
            {{ rt.name }}
            <span v-if="rt.eol" class="ml-1 text-xs opacity-70">{{ eolLabel(rt.eol) }}</span>
          </span>
        </div>
      </div>
    </div>

    <!-- Quotas + Limits card -->
    <div class="border-b border-gray-100 py-6 mb-4 max-w-3xl">

      <!-- Service Quotas (from API, with description) -->
      <div v-if="apiQuotas.length" class="mb-6">
        <button @click="showQuotas = !showQuotas" class="flex items-center gap-2 font-semibold text-gray-900 mb-2 hover:text-gray-500 transition">
          <span class="text-xs">{{ showQuotas ? '▼' : '▶' }}</span>
          Service Quotas
          <span class="text-xs font-normal text-gray-400">({{ filteredQuotas.length }})</span>
        </button>
        <div v-show="showQuotas">
          <input
            v-model="quotaSearch"
            type="text"
            placeholder="Search quotas..."
            class="w-full mb-3 px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
          <div class="space-y-1">
            <div
              v-for="l in filteredQuotas"
              :key="l.name"
              class="flex items-start justify-between py-2 border-b border-gray-100"
            >
              <div class="pr-4 min-w-0">
                <span class="text-sm text-gray-700">{{ l.name }}</span>
                <span v-if="l.adjustable" class="ml-1 text-xs px-1.5 py-0.5 border border-gray-200 text-gray-500" title="This quota can be increased">adjustable</span>
                <button
                  v-if="l.quota_code"
                  @click="copyQuotaCode(l.quota_code)"
                  :title="copiedQuotaCode === l.quota_code ? 'Copied!' : 'Copy quota code'"
                  class="ml-1 text-xs px-1.5 py-0.5 border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-400 transition font-mono"
                >{{ copiedQuotaCode === l.quota_code ? '✓' : l.quota_code }}</button>
                <p v-if="l.description" class="text-xs text-gray-400 mt-0.5">{{ l.description }}</p>
              </div>
              <span class="text-sm text-gray-900 font-medium shrink-0">{{ l.value }}</span>
            </div>
          </div>
          <p v-if="!filteredQuotas.length" class="text-sm text-gray-400 mt-2">No quotas match.</p>
        </div>
      </div>

      <!-- Static Limits -->
      <div v-if="staticLimits.length" class="mb-6">
        <button @click="showLimits = !showLimits" class="flex items-center gap-2 font-semibold text-gray-900 mb-2 hover:text-gray-500 transition">
          <span class="text-xs">{{ showLimits ? '▼' : '▶' }}</span>
          Limits
          <span class="text-xs font-normal text-gray-400">({{ filteredLimits.length }})</span>
        </button>
        <div v-show="showLimits">
          <input
            v-model="limitSearch"
            type="text"
            placeholder="Search limits..."
            class="w-full mb-3 px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
          <div class="space-y-1">
            <div
              v-for="l in filteredLimits"
              :key="l.name"
              class="py-2 border-b border-gray-100"
            >
              <div class="font-medium text-sm text-gray-700">{{ l.name }}</div>
              <div class="text-sm text-gray-500 mt-0.5">{{ l.value }}</div>
            </div>
          </div>
          <p v-if="!filteredLimits.length" class="text-sm text-gray-400 mt-2">No limits match.</p>
        </div>
      </div>
    </div>

    <!-- Integrations card -->
    <div v-if="service.integrations" class="border-b border-gray-100 py-6 mb-4 max-w-3xl">
      <div v-for="group in service.integrations" :key="group.label" class="mb-4 last:mb-0">
        <h2 class="font-semibold text-gray-900 mb-1">{{ group.label }}
          <span v-if="group.description" class="text-xs font-normal text-gray-400 ml-1">{{ group.description }}</span>
        </h2>
        <div class="flex flex-wrap gap-2">
          <span v-for="item in group.items" :key="item.id" class="px-3 py-1 text-sm border border-gray-200 text-gray-600">{{ item.name }}</span>
        </div>
      </div>
    </div>

    <!-- News card -->
    <div v-if="mergedNews.length" class="border-b border-gray-100 py-6 mb-4 max-w-3xl">
      <h2 class="font-semibold text-gray-900 mb-2">News
        <span class="text-xs font-normal text-gray-400 ml-1">via {{ newsSource }}</span>
      </h2>
        <input
          v-model="newsSearch"
          type="text"
          placeholder="Search news..."
          class="w-full mb-3 px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
        />
        <ul class="space-y-2">
          <template v-for="group in newsGroups" :key="group.month">
            <li>
              <button @click="toggleMonth(openNewsMonths, group.month)" class="flex items-center gap-2 w-full pt-2 pb-1 hover:text-gray-700 transition">
                <span class="text-xs text-gray-400 font-medium">{{ group.month }}</span>
                <span class="flex-1 border-t border-gray-100"></span>
                <span class="text-xs text-gray-500">{{ group.items.length }}</span>
                <span class="text-xs text-gray-500">{{ openNewsMonths.has(group.month) ? '▾' : '▸' }}</span>
              </button>
              <ul v-show="openNewsMonths.has(group.month)" class="space-y-2 mt-1">
                <li v-for="n in group.items" :key="n.title" class="flex gap-3 text-sm items-start">
                  <span class="text-gray-400 shrink-0">{{ n.date }}</span>
                  <a v-if="n.url" :href="n.url" target="_blank" class="text-gray-700 hover:text-gray-900 underline decoration-gray-300 transition">{{ n.title }}</a>
                  <span v-else class="text-gray-700">{{ n.title }}</span>
                  <div class="shrink-0 flex gap-1">
                    <button @click="copyForLinkedIn(n)" :title="copiedId === n.title ? 'Copied!' : 'Copy post (no link — more reach)'" class="text-gray-400 hover:text-green-600 transition">
                      <svg v-if="copiedId !== n.title" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                      <svg v-else class="w-4 h-4 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                    </button>
                    <button @click="shareOnLinkedIn(n)" title="Share on LinkedIn (with link)" class="text-blue-600 hover:text-blue-800 transition">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                    </button>
                  </div>
                </li>
              </ul>
            </li>
          </template>
        </ul>
        <p v-if="!filteredNews.length" class="text-sm text-gray-400 mt-2">No news match.</p>
    </div>

    <!-- Pricing card -->
    <div class="border-b border-gray-100 py-6 mb-4 max-w-3xl">
      <h2 class="font-semibold text-gray-900 mb-2">Pricing
        <span class="text-xs font-normal text-gray-400 ml-1">{{ pricingSubtitle }}</span>
      </h2>
        <p class="text-gray-600 text-sm mb-3">{{ service.pricing }}</p>
        <div v-if="service.pricingDetails" class="bg-gray-50 p-3 mb-3">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-200">
                <th class="text-left py-1 text-gray-500 font-normal">Item</th>
                <th class="text-right py-1 text-gray-500 font-normal">Price (USD)</th>
                <th class="text-left py-1 pl-2 text-gray-500 font-normal">Per</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in service.pricingDetails" :key="p.label" class="border-b border-gray-100 last:border-0" :title="p.description">
                <td class="py-2 text-gray-700">{{ p.label }}</td>
                <td class="py-2 text-right font-mono font-medium text-gray-900">{{ p.price }}</td>
                <td class="py-2 pl-2 text-gray-400">{{ p.unit }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="flex flex-wrap gap-4">
          <a v-if="service.pricingUrl" :href="service.pricingUrl" target="_blank" class="text-sm text-gray-500 hover:text-gray-900 underline">Full pricing details ↗</a>
          <a :href="calculatorUrl" target="_blank" class="text-sm text-gray-500 hover:text-gray-900 underline">{{ calculatorLabel }} ↗</a>
        </div>
    </div>

    <!-- History card -->
    <div v-if="newsHistory.length || quotaChanges.length" class="border-b border-gray-100 py-6 mb-4 max-w-3xl">

      <!-- News History -->
      <div v-if="newsHistory.length" class="mb-6">
        <button @click="showNews = !showNews" class="flex items-center gap-2 font-semibold text-gray-900 mb-2 hover:text-gray-500 transition">
          <span class="text-xs">{{ showNews ? '▼' : '▶' }}</span>
          📰 News History
          <span class="text-xs font-normal text-gray-400">({{ filteredNewsHistory.length }})</span>
        </button>
        <div v-show="showNews">
          <input
            v-model="newsHistorySearch"
            type="text"
            placeholder="Search news history..."
            class="w-full mb-3 px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
          <ul class="space-y-2">
            <template v-for="group in historyGroups" :key="group.month">
              <li>
                <button @click="toggleMonth(openHistoryMonths, group.month)" class="flex items-center gap-2 w-full pt-2 pb-1 hover:text-gray-700 transition">
                  <span class="text-xs text-gray-400 font-medium">{{ group.month }}</span>
                  <span class="flex-1 border-t border-gray-100"></span>
                  <span class="text-xs text-gray-500">{{ group.items.length }}</span>
                  <span class="text-xs text-gray-500">{{ openHistoryMonths.has(group.month) ? '▾' : '▸' }}</span>
                </button>
                <ul v-show="openHistoryMonths.has(group.month)" class="space-y-2 mt-1">
                  <li v-for="(c, i) in group.items" :key="i" class="flex gap-3 text-sm">
                    <span class="text-gray-400 shrink-0">{{ c.date }}</span>
                    <a v-if="c.url" :href="c.url" target="_blank" class="text-gray-700 hover:text-gray-900 underline decoration-gray-300">{{ c.detail }}</a>
                    <span v-else class="text-gray-700">{{ c.detail }}</span>
                  </li>
                </ul>
              </li>
            </template>
          </ul>
          <p v-if="!filteredNewsHistory.length" class="text-sm text-gray-400 mt-2">No news match.</p>
        </div>
      </div>

      <!-- Quota Changes -->
      <div v-if="quotaChanges.length" class="mb-6">
        <button @click="showQuotaChanges = !showQuotaChanges" class="flex items-center gap-2 font-semibold text-gray-900 mb-2 hover:text-gray-500 transition">
          <span class="text-xs">{{ showQuotaChanges ? '▼' : '▶' }}</span>
          📊 Quota Changes
          <span class="text-xs font-normal text-gray-400">({{ filteredQuotaChanges.length }})</span>
        </button>
        <div v-show="showQuotaChanges">
          <input
            v-model="quotaChangesSearch"
            type="text"
            placeholder="Search quota changes..."
            class="w-full mb-3 px-3 py-1.5 border border-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
          <ul class="space-y-2">
            <template v-for="group in changesGroups" :key="group.month">
              <li>
                <button @click="toggleMonth(openChangesMonths, group.month)" class="flex items-center gap-2 w-full pt-2 pb-1 hover:text-gray-700 transition">
                  <span class="text-xs text-gray-400 font-medium">{{ group.month }}</span>
                  <span class="flex-1 border-t border-gray-100"></span>
                  <span class="text-xs text-gray-500">{{ group.items.length }}</span>
                  <span class="text-xs text-gray-500">{{ openChangesMonths.has(group.month) ? '▾' : '▸' }}</span>
                </button>
                <ul v-show="openChangesMonths.has(group.month)" class="space-y-2 mt-1">
                  <li v-for="(c, i) in group.items" :key="i" class="flex gap-3 text-sm">
                    <span class="text-gray-400 shrink-0">{{ c.date }}</span>
                    <span class="shrink-0">{{ typeIcon(c.type) }}</span>
                    <span class="text-gray-700">{{ c.detail }}</span>
                  </li>
                </ul>
              </li>
            </template>
          </ul>
          <p v-if="!filteredQuotaChanges.length" class="text-sm text-gray-400 mt-2">No changes match.</p>
          <a :href="quotasUrl" target="_blank" class="inline-block mt-3 text-xs text-gray-500 hover:text-gray-900 underline">View quotas ↗</a>
        </div>
      </div>
      <a :href="service.url" target="_blank" class="inline-block px-4 py-2 bg-gray-900 text-white hover:bg-gray-700 transition text-sm">
        View on {{ provider.toUpperCase() }} →
      </a>
    </div>
    </DataLoader>
  </div>
  <div v-else-if="!loading" class="text-center text-gray-400 mt-12">Service not found.</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Fuse from 'fuse.js'
import { getProviderData, getChangelog } from '../data/index.js'
import DataLoader from '../components/DataLoader.vue'

const props = defineProps({ provider: String, id: String })
const providerData = ref(null)
const service = ref(null)
const changelog = ref([])
const loading = ref(true)
const error = ref(null)
const iconUrl = computed(() => `/icons/${props.provider}/${props.id}.svg`)

async function load() {
  loading.value = true
  error.value = null
  try {
    providerData.value = await getProviderData(props.provider)
    service.value = providerData.value?.services.find(s => s.id === props.id) || null
    changelog.value = await getChangelog(props.id, props.provider)
  } catch (e) {
    error.value = e.message || 'Failed to load data'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const NEWS_SOURCES = {
  aws: "AWS What's New",
  gcp: 'GCP Release Notes',
  azure: 'Azure Blog',
  stackit: 'STACKIT Release Notes',
}
const newsSource = computed(() => NEWS_SOURCES[props.provider] || 'Release Notes')

const CALCULATORS = {
  aws: { url: 'https://calculator.aws', label: 'AWS Pricing Calculator' },
  gcp: { url: 'https://cloud.google.com/products/calculator', label: 'GCP Pricing Calculator' },
  azure: { url: 'https://azure.microsoft.com/en-us/pricing/calculator/', label: 'Azure Pricing Calculator' },
}
const calculatorUrl = computed(() => (CALCULATORS[props.provider] || CALCULATORS.aws).url)
const calculatorLabel = computed(() => (CALCULATORS[props.provider] || CALCULATORS.aws).label)

const PRICING_SUBTITLES = {
  aws: 'US East (N. Virginia) · On-Demand',
  gcp: 'us-central1 · On-Demand',
  azure: 'East US · Pay-As-You-Go',
}
const pricingSubtitle = computed(() => PRICING_SUBTITLES[props.provider] || '')

const copiedId = ref(null)
const copiedQuotaCode = ref(null)

function copyQuotaCode(code) {
  navigator.clipboard.writeText(code)
  copiedQuotaCode.value = code
  setTimeout(() => { copiedQuotaCode.value = null }, 2000)
}

function copyForLinkedIn(news) {
  const tag = props.provider.toUpperCase()
  const svcTag = service.value.name.replace(/\s+/g, '')
  const text = `🆕 ${news.title}\n\n🔗 ${news.url || ''}\n\nMore news at https://s3rv3rl3ss.olcortesb.com\n\n#${tag} #${svcTag} #Serverless #CloudComputing #CloudNative #s3rv3rl3ss`
  navigator.clipboard.writeText(text)
  copiedId.value = news.title
  setTimeout(() => { copiedId.value = null }, 2000)
}

function shareOnLinkedIn(news) {
  const tag = props.provider.toUpperCase()
  const svcTag = service.value.name.replace(/\s+/g, '')
  const PROVIDER_NAMES = { aws: 'AWS', gcp: 'Google Cloud', azure: 'Azure', stackit: 'STACKIT' }
  const providerName = PROVIDER_NAMES[props.provider] || tag
  const title = news.title.toLowerCase().includes(providerName.toLowerCase()) || news.title.toLowerCase().includes('aws')
    ? `⚡ ${news.title}`
    : `⚡ [${providerName}] ${news.title}`
  const text = `${title}\n\n${news.url ? news.url + '\n\n' : ''}#${tag} #${svcTag} #Serverless #CloudComputing #CloudNative #s3rv3rl3ss`
  const url = `https://www.linkedin.com/sharing/share-offsite/?text=${encodeURIComponent(text)}`
  window.open(url, '_blank', 'width=600,height=500')
}

const showRuntimes = ref(false)
const showQuotas = ref(false)
const showLimits = ref(false)
const showNews = ref(false)
const showQuotaChanges = ref(false)
const quotaSearch = ref('')
const limitSearch = ref('')
const newsSearch = ref('')
const newsHistorySearch = ref('')
const quotaChangesSearch = ref('')

const newsHistory = computed(() =>
  changelog.value.filter(c => c.type === 'new_news' || c.type === 'service_added')
)

const mergedNews = computed(() => {
  const fromService = (service.value?.news || []).map(n => ({ date: n.date, title: n.title, url: n.url }))
  const fromChangelog = newsHistory.value.filter(c => c.type === 'new_news').map(c => ({ date: c.date, title: c.detail, url: c.url || '' }))
  const seen = new Set()
  const merged = []
  for (const n of [...fromService, ...fromChangelog]) {
    const key = n.title.trim()
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(n)
    }
  }
  merged.sort((a, b) => b.date.localeCompare(a.date))
  return merged
})

const quotaChanges = computed(() =>
  changelog.value.filter(c => c.type === 'quota_changed' || c.type === 'quota_added' || c.type === 'quota_removed' || c.type === 'new_runtime' || c.type === 'runtime_changed' || c.type === 'runtime_removed')
)

const quotasUrl = computed(() => {
  const urls = {
    aws: `https://us-east-1.console.aws.amazon.com/servicequotas/home/services/${service.value?.id || ''}/quotas`,
    gcp: 'https://console.cloud.google.com/iam-admin/quotas',
    azure: 'https://portal.azure.com/#view/Microsoft_Azure_Capacity/QuotaMenuBlade/~/overview',
  }
  return urls[props.provider] || '#'
})

const TYPE_ICONS = {
  quota_changed: '📊',
  quota_added: '📊',
  quota_removed: '📊',
  new_runtime: '⚙️',
  runtime_changed: '⚙️',
  runtime_removed: '⚙️',
  new_news: '📰',
  service_added: '🆕',
}

function typeIcon(type) {
  return TYPE_ICONS[type] || '🔹'
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
function monthLabel(date) {
  if (!date) return ''
  const [year, month] = date.split('-')
  return `${MONTHS[parseInt(month, 10) - 1]} ${year}`
}

function groupByMonth(items, dateField = 'date') {
  const map = new Map()
  for (const item of items) {
    const label = monthLabel(item[dateField])
    if (!map.has(label)) map.set(label, [])
    map.get(label).push(item)
  }
  return Array.from(map.entries()).map(([month, items]) => ({ month, items }))
}

function toggleMonth(openSet, month) {
  if (openSet.has(month)) openSet.delete(month)
  else openSet.add(month)
}

const openNewsMonths = ref(new Set())
const openHistoryMonths = ref(new Set())
const openChangesMonths = ref(new Set())

function eolLabel(eol) {
  const end = new Date(eol)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const now = new Date()
  if (end < now) return '(expired)'
  return `(${months[end.getMonth()]} ${end.getFullYear()})`
}

function runtimeClass(rt) {
  if (rt.status === 'deprecated') return 'bg-red-100 text-red-500 line-through'
  if (rt.eol) {
    const days = Math.floor((new Date(rt.eol) - new Date()) / (1000 * 60 * 60 * 24))
    if (days <= 210) return 'bg-yellow-100 text-yellow-700'
  }
  return 'bg-green-100 text-green-700'
}

const apiQuotas = computed(() =>
  (service.value?.limits || []).filter(l => l.description)
)
const staticLimits = computed(() =>
  (service.value?.limits || []).filter(l => !l.description)
)

const newsFuse = computed(() => new Fuse(mergedNews.value, {
  keys: ['title', 'date'],
  threshold: 0.4,
  ignoreLocation: true,
}))

const filteredNews = computed(() => {
  const results = newsSearch.value
    ? newsFuse.value.search(newsSearch.value).map(r => r.item)
    : mergedNews.value
  return results
})

const newsGroups = computed(() => {
  const groups = groupByMonth(filteredNews.value)
  if (groups.length) {
    const months = new Set(newsSearch.value ? groups.map(g => g.month) : [groups[0].month])
    openNewsMonths.value = months
  }
  return groups
})

const newsHistoryFuse = computed(() => new Fuse(newsHistory.value, {
  keys: ['detail', 'date'],
  threshold: 0.4,
  ignoreLocation: true,
}))

const filteredNewsHistory = computed(() => {
  const results = newsHistorySearch.value
    ? newsHistoryFuse.value.search(newsHistorySearch.value).map(r => r.item)
    : newsHistory.value
  return results
})

const historyGroups = computed(() => {
  const groups = groupByMonth(filteredNewsHistory.value)
  if (groups.length) {
    const months = new Set(newsHistorySearch.value ? groups.map(g => g.month) : [groups[0].month])
    openHistoryMonths.value = months
  }
  return groups
})

const quotaChangesFuse = computed(() => new Fuse(quotaChanges.value, {
  keys: ['detail', 'date'],
  threshold: 0.4,
  ignoreLocation: true,
}))

const filteredQuotaChanges = computed(() => {
  const results = quotaChangesSearch.value
    ? quotaChangesFuse.value.search(quotaChangesSearch.value).map(r => r.item)
    : quotaChanges.value
  return results
})

const changesGroups = computed(() => {
  const groups = groupByMonth(filteredQuotaChanges.value)
  if (groups.length) {
    const months = new Set(quotaChangesSearch.value ? groups.map(g => g.month) : [groups[0].month])
    openChangesMonths.value = months
  }
  return groups
})

const quotaFuse = computed(() => new Fuse(apiQuotas.value, {
  keys: ['name', 'description', 'value'],
  threshold: 0.3,
}))

const limitFuse = computed(() => new Fuse(staticLimits.value, {
  keys: ['name', 'value'],
  threshold: 0.3,
}))

const filteredLimits = computed(() =>
  limitSearch.value
    ? limitFuse.value.search(limitSearch.value).map(r => r.item)
    : staticLimits.value
)

const filteredQuotas = computed(() =>
  quotaSearch.value
    ? quotaFuse.value.search(quotaSearch.value).map(r => r.item)
    : apiQuotas.value
)
</script>
