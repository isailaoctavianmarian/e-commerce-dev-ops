<script setup lang="ts">
import Card from 'primevue/card'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import { onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'

import { adminSetOrderStatus, listAdminOrders } from '../../services/orders'

const loading = ref(false)
const orders = ref<any[]>([])
const toast = useToast()
const expandedRows = ref<any[]>([])

function money(cents: number) {
  return (cents / 100).toFixed(2)
}

async function load() {
  loading.value = true
  try {
    const data = await listAdminOrders()
    orders.value = data.orders ?? []
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to load orders'
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}

async function setStatus(orderId: string, status: 'PAID' | 'COMPLETED') {
  try {
    await adminSetOrderStatus(orderId, status)
    toast.add({ severity: 'success', summary: 'Updated', detail: `Order marked ${status}`, life: 2500 })
    await load()
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to update order'
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

onMounted(load)
</script>

<template>
  <Card>
    <template #title>Admin: Orders</template>
    <template #content>
      <DataTable
        v-model:expandedRows="expandedRows"
        :value="orders"
        :loading="loading"
        stripedRows
        paginator
        :rows="10"
        dataKey="id"
      >
        <Column expander style="width: 3rem" />
        <Column field="id" header="Order ID" />
        <Column field="user_id" header="User ID" />
        <Column field="full_name" header="Name" />
        <Column field="phone" header="Phone" />
        <Column field="status" header="Status" />
        <Column field="created_at" header="Created" />
        <Column header="Total">
          <template #body="{ data }">
            {{ data.totalCents != null ? money(data.totalCents) : '-' }}
          </template>
        </Column>
        <Column header="Actions">
          <template #body="{ data }">
            <div style="display: flex; gap: 8px; justify-content: flex-end">
              <Button
                v-if="data.status === 'PENDING'"
                label="Mark PAID"
                icon="pi pi-check"
                @click="setStatus(data.id, 'PAID')"
              />
              <Button
                v-if="data.status === 'PAID'"
                label="Mark COMPLETED"
                icon="pi pi-verified"
                severity="success"
                @click="setStatus(data.id, 'COMPLETED')"
              />
            </div>
          </template>
        </Column>

        <template #expansion="{ data }">
          <div style="padding: 10px 0">
            <DataTable :value="data.items ?? []" stripedRows>
              <Column field="title" header="Item" />
              <Column field="size" header="Size" />
              <Column field="quantity" header="Qty" />
              <Column header="Unit">
                <template #body="{ data: it }">
                  {{ money(it.unitPriceCents) }}
                </template>
              </Column>
              <Column header="Subtotal">
                <template #body="{ data: it }">
                  {{ money(it.subtotalCents) }}
                </template>
              </Column>
            </DataTable>
          </div>
        </template>
      </DataTable>
    </template>
  </Card>
</template>

