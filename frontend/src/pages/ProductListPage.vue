<script setup lang="ts">
import Card from 'primevue/card'
import DataView from 'primevue/dataview'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'

import type { Product } from '../services/products'
import { deleteProduct, listProducts } from '../services/products'
import { setCartItem } from '../services/cart'
import { session } from '../services/session'
import { GENDERS, PRODUCT_TYPES, sizesForType } from '../domain/catalog'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const error = ref<string | null>(null)
const products = ref<Product[]>([])
const confirm = useConfirm()
const toast = useToast()

const category = computed(() => (route.params.category as string | undefined) ?? null)
const categoryValue = computed<'ALL' | 'NEW' | 'SECOND_HAND'>(() => {
  if (category.value === 'NEW') return 'NEW'
  if (category.value === 'SECOND_HAND') return 'SECOND_HAND'
  return 'ALL'
})

const categoryOptions = [
  { label: 'All', value: 'ALL' },
  { label: 'New', value: 'NEW' },
  { label: 'Second Hand', value: 'SECOND_HAND' },
]

const gender = ref<'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'>('MEN')
const filterType = ref<string | null>(null)
const filterSize = ref<string | null>(null)

const sizeOptions = computed(() => sizesForType(filterType.value).map((s) => ({ label: s, value: s })))

async function load() {
  loading.value = true
  error.value = null
  try {
    const cat = category.value === 'NEW' || category.value === 'SECOND_HAND' ? category.value : undefined
    products.value = await listProducts({
      category: cat,
      gender: cat ? gender.value : undefined,
      type: cat ? (filterType.value ?? undefined) : undefined,
      size: cat ? (filterSize.value ?? undefined) : undefined,
    })
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to load products'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}

function onCategoryChange(v: 'ALL' | 'NEW' | 'SECOND_HAND') {
  if (v === 'ALL') router.push({ name: 'products' })
  else router.push({ name: 'products', params: { category: v } })
}

function money(cents: number) {
  return (cents / 100).toFixed(2)
}

async function addToCart(productId: string) {
  try {
    await setCartItem(productId, 1)
    router.push({ name: 'cart' })
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to add to cart'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  }
}

function addFromList(p: Product) {
  if (p.category === 'NEW') {
    // NEW items require size selection; send user to detail page.
    router.push({ name: 'productDetail', params: { id: p.id } })
    return
  }
  addToCart(p.id)
}

function confirmDelete(p: Product) {
  confirm.require({
    message: `Delete "${p.title}"?`,
    header: 'Confirm delete',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Delete',
    rejectLabel: 'Cancel',
    accept: async () => {
      try {
        await deleteProduct(p.id)
        toast.add({ severity: 'success', summary: 'Deleted', detail: 'Product deleted', life: 2500 })
        await load()
      } catch (e: any) {
        const msg = e?.message ?? 'Failed to delete product'
        error.value = msg
        toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
      }
    },
  })
}

onMounted(load)
watch(category, load)
watch(gender, () => {
  if (categoryValue.value !== 'ALL') load()
})
watch(filterType, () => {
  filterSize.value = null
  if (categoryValue.value !== 'ALL') load()
})
watch(filterSize, () => {
  if (categoryValue.value !== 'ALL') load()
})
</script>

<template>
  <div class="page">
    <div class="header">
    <h2 style="margin: 0">Products</h2>
      <div class="headerRight">
        <Button
          v-if="session.isAdmin.value && (categoryValue === 'NEW' || categoryValue === 'SECOND_HAND')"
          label="Add Product"
          icon="pi pi-plus"
          @click="$router.push({ name: 'adminAddProduct' })"
        />
        <Dropdown
          :modelValue="categoryValue"
          :options="categoryOptions"
          optionLabel="label"
          optionValue="value"
          @update:modelValue="onCategoryChange"
          style="min-width: 220px"
        />
      </div>
    </div>

    <div v-if="categoryValue === 'NEW' || categoryValue === 'SECOND_HAND'" class="filtersBar">
      <SelectButton v-model="gender" :options="GENDERS" optionLabel="label" optionValue="value" />

      <Dropdown
        v-model="filterType"
        :options="PRODUCT_TYPES"
        optionLabel="label"
        optionValue="value"
        showClear
        placeholder="Type"
        style="min-width: 200px"
      />

      <Dropdown
        v-model="filterSize"
        :options="sizeOptions"
        optionLabel="label"
        optionValue="value"
        showClear
        placeholder="Size"
        :disabled="!filterType"
        style="min-width: 160px"
      />

      <Button
        label="Reset"
        icon="pi pi-refresh"
        severity="secondary"
        @click="
          filterType = null;
          filterSize = null;
        "
      />
    </div>

    <DataView class="dv" :value="products" dataKey="id" :loading="loading" layout="grid" paginator :rows="6">
      <template #grid="{ items }">
        <div class="grid">
          <div v-for="p in items" :key="p.id">
            <Card class="card">
              <template #header>
                <img v-if="p.images?.[0]" :src="p.images[0]" alt="Product image" class="img" />
                <div v-else class="img placeholder"></div>
              </template>
              <template #title>{{ p.title }}</template>
              <template #subtitle>
                {{ p.category }} • {{ money(p.priceCents) }}
                <Tag v-if="session.isAdmin.value && p.inStock === false" severity="danger" value="Out of stock" style="margin-left: 8px" />
              </template>
              <template #content>
                <div class="desc">{{ p.description }}</div>
              </template>
              <template #footer>
                <div class="actions">
                  <Button label="View" icon="pi pi-eye" severity="secondary" @click="$router.push({ name: 'productDetail', params: { id: p.id } })" />
                  <Button
                    v-if="!session.isAdmin.value"
                    :label="p.category === 'NEW' ? 'Select size' : 'Add'"
                    icon="pi pi-shopping-cart"
                    :disabled="p.inStock === false"
                    @click="addFromList(p)"
                  />
                  <Button
                    v-if="session.isAdmin.value"
                    label="Edit"
                    icon="pi pi-pencil"
                    @click="$router.push({ name: 'adminEditProduct', params: { id: p.id } })"
                  />
                  <Button
                    v-if="session.isAdmin.value"
                    label="Delete"
                    icon="pi pi-trash"
                    severity="danger"
                    @click="confirmDelete(p)"
                  />
                </div>
              </template>
            </Card>
          </div>
        </div>
      </template>
    </DataView>

  </div>
</template>

<style scoped>
.page {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: 0 0 auto;
}
.headerRight {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dv {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}
.card :deep(.p-card-body) {
  height: 100%;
}
.img {
  width: 100%;
  height: 220px;
  object-fit: contain;
  background: var(--surface-card, #ffffff);
  border-bottom: 1px solid var(--surface-border, #e5e7eb);
}
.placeholder {
  background: #f3f4f6;
}
.desc {
  display: -webkit-box;
  line-clamp: 3;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 3.6em;
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
.filtersBar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
</style>

