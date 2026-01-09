<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputNumber from 'primevue/inputnumber'
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'

import { clearCart, getCart, removeCartItem, setCartItem } from '../services/cart'
import { getProduct, type Product } from '../services/products'

const loading = ref(false)
const error = ref<string | null>(null)
const toast = useToast()

type Row = {
  productId: string
  quantity: number
  size?: string
  product?: Product
}

const rows = ref<Row[]>([])

const total = computed(() => {
  return rows.value.reduce((sum, r) => sum + (r.product?.priceCents ?? 0) * r.quantity, 0)
})

function money(cents: number) {
  return (cents / 100).toFixed(2)
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const cart = await getCart()
    const next: Row[] = cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity, size: i.size }))
    rows.value = next
    await Promise.all(
      rows.value.map(async (r) => {
        r.product = await getProduct(r.productId)
      }),
    )
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to load cart'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}

async function updateQty(row: Row, quantity: number) {
  try {
    if (row.product?.category === 'SECOND_HAND') {
      return
    }
    await setCartItem(row.productId, quantity, row.size)
    row.quantity = quantity
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to update quantity'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

async function remove(row: Row) {
  try {
    await removeCartItem(row.productId)
    rows.value = rows.value.filter((r) => r.productId !== row.productId)
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to remove item'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

async function clearAll() {
  try {
    await clearCart()
    rows.value = []
    toast.add({ severity: 'success', summary: 'Cleared', detail: 'Cart cleared', life: 2500 })
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to clear cart'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

onMounted(load)
</script>

<template>
  <Card>
    <template #title>Cart</template>
    <template #content>
      <DataTable :value="rows" :loading="loading" stripedRows>
        <Column header="Product">
          <template #body="{ data }">
            <div>
              <div style="font-weight: 600">{{ data.product?.title ?? data.productId }}</div>
              <small>{{ data.product?.category }} <span v-if="data.size">• size {{ data.size }}</span></small>
            </div>
          </template>
        </Column>
        <Column header="Price">
          <template #body="{ data }">
            {{ data.product ? money(data.product.priceCents) : '-' }}
          </template>
        </Column>
        <Column header="Qty">
          <template #body="{ data }">
            <span v-if="data.product?.category === 'SECOND_HAND'">1</span>
            <InputNumber
              v-else
              :modelValue="data.quantity"
              :min="1"
              :max="99"
              showButtons
              @update:modelValue="(v:any) => updateQty(data, Number(v))"
            />
          </template>
        </Column>
        <Column header="Subtotal">
          <template #body="{ data }">
            {{ data.product ? money(data.product.priceCents * data.quantity) : '-' }}
          </template>
        </Column>
        <Column header="">
          <template #body="{ data }">
            <Button severity="danger" label="Remove" icon="pi pi-trash" @click="remove(data)" />
          </template>
        </Column>
      </DataTable>

      <div style="display: flex; justify-content: flex-end; margin-top: 12px; gap: 10px; align-items: center">
        <div style="font-weight: 700">Total: {{ money(total) }}</div>
        <Button severity="secondary" label="Clear cart" icon="pi pi-trash" @click="clearAll" />
        <Button label="Checkout" icon="pi pi-credit-card" @click="$router.push({ name: 'checkout' })" />
      </div>
    </template>
  </Card>
</template>

