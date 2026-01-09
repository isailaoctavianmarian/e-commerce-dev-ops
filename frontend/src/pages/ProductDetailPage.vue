<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import Galleria from 'primevue/galleria'
import InputNumber from 'primevue/inputnumber'
import Dropdown from 'primevue/dropdown'
import Tag from 'primevue/tag'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'

import type { Product } from '../services/products'
import { getProduct } from '../services/products'
import { setCartItem } from '../services/cart'
import { session } from '../services/session'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(false)
const error = ref<string | null>(null)
const product = ref<Product | null>(null)
const qty = ref<number>(1)
const size = ref<string | null>(null)

const id = computed(() => String(route.params.id))
const canAddToCart = computed(() => {
  const p = product.value
  if (!p) return false
  if (p.inStock === false) return false
  if (p.category === 'NEW') return Boolean(size.value)
  return true
})

function money(cents: number) {
  return (cents / 100).toFixed(2)
}

async function load() {
  loading.value = true
  error.value = null
  try {
    product.value = await getProduct(id.value)
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to load product'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}

async function addToCart() {
  if (!product.value) return
  try {
    const p = product.value
    if (p.category === 'NEW') {
      if (!size.value) {
        const msg = 'Please select a size'
        error.value = msg
        toast.add({ severity: 'warn', summary: 'Select size', detail: msg, life: 2500 })
        return
      }
      await setCartItem(p.id, qty.value, size.value)
    } else {
      await setCartItem(p.id, 1)
    }
    router.push({ name: 'cart' })
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to add to cart'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

onMounted(load)
</script>

<template>
  <Card v-if="product">
    <template #title>{{ product.title }}</template>
    <template #subtitle>
      {{ product.category }} • {{ money(product.priceCents) }}
      <Tag v-if="product.inStock === false" severity="danger" value="Out of stock" style="margin-left: 10px" />
      <Tag v-else severity="success" value="In stock" style="margin-left: 10px" />
    </template>
    <template #content>
      <div class="wrap">
        <div class="media">
          <Galleria
            v-if="product.images.length"
            :value="product.images"
            :numVisible="5"
            :showThumbnails="true"
            :showItemNavigators="true"
            :circular="true"
          >
            <template #item="{ item }">
              <img :src="item" style="width: 100%; height: 520px; object-fit: contain; background: var(--surface-card, #ffffff)" />
            </template>
            <template #thumbnail="{ item }">
              <img :src="item" style="width: 100%; height: 90px; object-fit: cover" />
            </template>
          </Galleria>
          <div v-else class="noimg">No images</div>
        </div>
        <div class="info">
          <p style="white-space: pre-wrap; margin-top: 0">{{ product.description }}</p>
          <div class="buy">
            <Dropdown
              v-if="product.category === 'NEW'"
              v-model="size"
              :options="(product.variants ?? []).filter(v => v.stockQty > 0).map(v => ({ label: `${v.size} (stock ${v.stockQty})`, value: v.size }))"
              optionLabel="label"
              optionValue="value"
              placeholder="Select size"
              style="min-width: 220px"
            />
            <InputNumber v-if="product.category === 'NEW'" v-model="qty" :min="1" :max="99" showButtons />
            <Button
              v-if="!session.isAdmin.value"
              label="Add to cart"
              icon="pi pi-shopping-cart"
              :disabled="!canAddToCart"
              @click="addToCart"
            />
            <Button
              v-else
              label="Edit product"
              icon="pi pi-pencil"
              @click="$router.push({ name: 'adminEditProduct', params: { id: product.id } })"
            />
          </div>
        </div>
      </div>
    </template>
  </Card>

  <div v-else-if="loading">Loading...</div>
</template>

<style scoped>
.wrap {
  display: grid;
  gap: 16px;
  grid-template-columns: 1.3fr 1fr;
}
.media {
  min-width: 0;
}
.noimg {
  height: 520px;
  display: grid;
  place-items: center;
  border: 1px dashed var(--surface-border, #e5e7eb);
  border-radius: 8px;
}
.buy {
  display: flex;
  gap: 10px;
  align-items: center;
}
@media (max-width: 900px) {
  .wrap {
    grid-template-columns: 1fr;
  }
}
</style>

