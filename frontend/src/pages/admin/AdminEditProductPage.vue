<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import Dropdown from 'primevue/dropdown'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'

import { GENDERS, PRODUCT_TYPES, sizesForType } from '../../domain/catalog'
import { getProduct, updateProduct, type Product } from '../../services/products'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const id = computed(() => String(route.params.id))

const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
const product = ref<Product | null>(null)

const title = ref('')
const category = ref<'NEW' | 'SECOND_HAND'>('NEW')
const gender = ref<'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'>('MEN')
const type = ref<string>('TSHIRT')
const description = ref('')
const price = ref<number>(0)
const variants = ref<{ size: string; stockQty: number }[]>([])

const categoryOptions = [
  { label: 'New', value: 'NEW' },
  { label: 'Second Hand', value: 'SECOND_HAND' },
]

async function load() {
  loading.value = true
  error.value = null
  try {
    const p = await getProduct(id.value)
    product.value = p
    title.value = p.title
    category.value = p.category
    gender.value = (p.gender ?? 'MEN') as any
    type.value = p.type ?? 'TSHIRT'
    description.value = p.description
    price.value = p.priceCents / 100
    variants.value = (p.variants ?? []).map((v) => ({ size: v.size, stockQty: v.stockQty }))
    if (category.value === 'NEW' && variants.value.length === 0) {
      const allowed = sizesForType(type.value)
      variants.value = [{ size: allowed[0] ?? 'M', stockQty: 0 }]
    }
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to load product'
  } finally {
    loading.value = false
  }
}

function addVariantRow() {
  const options = sizesForType(type.value)
  const nextSize = options.find((s) => !variants.value.some((v) => v.size === s)) ?? (options[0] ?? 'M')
  variants.value.push({ size: nextSize, stockQty: 0 })
}

function removeVariant(v: { size: string; stockQty: number }) {
  variants.value = variants.value.filter((x) => x !== v)
}

watch(type, () => {
  if (category.value !== 'NEW') return
  const allowed = sizesForType(type.value)
  variants.value = variants.value.filter((v) => allowed.includes(v.size))
  if (!variants.value.length) variants.value = [{ size: allowed[0] ?? 'M', stockQty: 0 }]
})

watch(category, () => {
  if (category.value !== 'NEW') variants.value = []
  else if (!variants.value.length) {
    const allowed = sizesForType(type.value)
    variants.value = [{ size: allowed[0] ?? 'M', stockQty: 0 }]
  }
})

async function save() {
  saving.value = true
  error.value = null
  try {
    await updateProduct(id.value, {
      title: title.value,
      category: category.value,
      gender: gender.value,
      type: type.value,
      description: description.value,
      priceCents: Math.round((price.value || 0) * 100),
      variants: category.value === 'NEW' ? variants.value : undefined,
    })
    toast.add({ severity: 'success', summary: 'Saved', detail: 'Product updated', life: 2500 })
    router.push({ name: 'products' })
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to save'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="pageScroll">
    <Card>
      <template #title>Admin: Edit Product</template>
      <template #content>
        <small v-if="error" style="color: var(--red-600, #dc2626)">{{ error }}</small>
        <div v-if="loading">Loading…</div>

        <div v-else class="form">
          <label>Title</label>
          <InputText v-model="title" />

          <label>Category</label>
          <Dropdown v-model="category" :options="categoryOptions" optionLabel="label" optionValue="value" />

          <label>Gender</label>
          <Dropdown v-model="gender" :options="GENDERS" optionLabel="label" optionValue="value" />

          <label>Type</label>
          <Dropdown v-model="type" :options="PRODUCT_TYPES" optionLabel="label" optionValue="value" />

          <label>Description</label>
          <Textarea v-model="description" rows="6" autoResize />

          <label>Price</label>
          <InputNumber v-model="price" mode="decimal" :min="0" :max="1000000" :minFractionDigits="2" :maxFractionDigits="2" />

          <div v-if="category === 'NEW'" class="variants">
            <div class="variantsHeader">
              <div style="font-weight: 600">Stock per size</div>
              <Button label="Add size" icon="pi pi-plus" severity="secondary" @click="addVariantRow" />
            </div>
            <DataTable :value="variants" stripedRows>
              <Column header="Size">
                <template #body="{ data }">
                  <Dropdown
                    v-model="data.size"
                    :options="sizesForType(type).map((s) => ({ label: s, value: s }))"
                    optionLabel="label"
                    optionValue="value"
                    style="min-width: 120px"
                  />
                </template>
              </Column>
              <Column header="Qty">
                <template #body="{ data }">
                  <InputNumber v-model="data.stockQty" :min="0" :max="100000" />
                </template>
              </Column>
              <Column header="">
                <template #body="{ data }">
                  <Button severity="danger" icon="pi pi-trash" label="Remove" @click="removeVariant(data)" />
                </template>
              </Column>
            </DataTable>
          </div>

          <div class="actions">
            <Button label="Cancel" severity="secondary" icon="pi pi-times" @click="$router.back()" />
            <Button :loading="saving" label="Save" icon="pi pi-save" @click="save" />
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<style scoped>
.pageScroll {
  height: 100%;
  overflow: auto;
  padding-right: 6px;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 700px;
}
label {
  font-size: 13px;
  opacity: 0.85;
}
.variants {
  padding: 8px 0;
}
.variantsHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
}
</style>

