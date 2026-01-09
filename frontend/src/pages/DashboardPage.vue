<script setup lang="ts">
import Card from 'primevue/card'
import Chart from 'primevue/chart'
import { computed, onMounted, ref } from 'vue'

import { listAdminOrders } from '../services/orders'

type OrderRow = {
  id: string
  status: 'PENDING' | 'PAID' | 'CANCELLED'
  created_at: string
}

const loading = ref(false)
const error = ref<string | null>(null)
const orders = ref<OrderRow[]>([])

function toDayKey(d: Date) {
  // YYYY-MM-DD
  return d.toISOString().slice(0, 10)
}

function lastNDays(n: number) {
  const out: string[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    out.push(toDayKey(d))
  }
  return out
}

const dayLabels = computed(() => lastNDays(7))

const ordersPerDay = computed(() => {
  const counts = new Map(dayLabels.value.map((k) => [k, 0]))
  for (const o of orders.value) {
    const k = String(o.created_at).slice(0, 10)
    if (counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return dayLabels.value.map((k) => counts.get(k) ?? 0)
})

const statusCounts = computed(() => {
  const c = { PENDING: 0, PAID: 0, CANCELLED: 0 }
  for (const o of orders.value) c[o.status] = (c[o.status] ?? 0) + 1
  return c
})

const lineData = computed(() => ({
  labels: dayLabels.value,
  datasets: [
    {
      label: 'Orders per day',
      data: ordersPerDay.value,
      fill: false,
      tension: 0.3,
    },
  ],
}))

const pieData = computed(() => ({
  labels: ['PENDING', 'PAID', 'CANCELLED'],
  datasets: [
    {
      data: [statusCounts.value.PENDING, statusCounts.value.PAID, statusCounts.value.CANCELLED],
    },
  ],
}))

async function load() {
  loading.value = true
  error.value = null
  try {
    const data = await listAdminOrders()
    orders.value = (data.orders ?? []) as OrderRow[]
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load orders'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="dash">
    <div class="top">
      <h2 style="margin: 0">Admin Dashboard</h2>
    </div>

    <small v-if="error" style="color: var(--red-600, #dc2626)">{{ error }}</small>

    <div class="grid">
      <Card class="card">
        <template #title>Orders (last 7 days)</template>
        <template #content>
          <Chart type="line" :data="lineData" :style="{ height: '280px' }" />
        </template>
      </Card>

      <Card class="card">
        <template #title>Orders by status</template>
        <template #content>
          <Chart type="pie" :data="pieData" :style="{ height: '280px' }" />
        </template>
      </Card>
    </div>

    <small v-if="loading">Loading…</small>
  </div>
</template>

<style scoped>
.dash {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.card {
  overflow: hidden;
}
@media (max-width: 900px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
