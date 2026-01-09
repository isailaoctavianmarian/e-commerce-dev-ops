<script setup lang="ts">
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'
import InputNumber from 'primevue/inputnumber'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import { ref, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'

import { apiFetch } from '../../services/api'
import { session } from '../../services/session'
import { GENDERS, PRODUCT_TYPES, sizesForType } from '../../domain/catalog'

type Category = 'NEW' | 'SECOND_HAND'

const toast = useToast()

const title = ref('')
const category = ref<Category>('NEW')
const gender = ref<'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'>('MEN')
const type = ref<string>('TSHIRT')
const description = ref('')
const price = ref<number>(0)
const createdId = ref<string | null>(null)
const error = ref<string | null>(null)
const loading = ref(false)
const didUploadImages = ref(false)
const selectedImages = ref<File[]>([])
const variants = ref<{ size: string; stockQty: number }[]>([{ size: 'M', stockQty: 10 }])

const categoryOptions = [
  { label: 'New', value: 'NEW' },
  { label: 'Second Hand', value: 'SECOND_HAND' },
]

function authHeader() {
  if (!session.token.value) throw new Error('Not logged in')
  return { Authorization: `Bearer ${session.token.value}` }
}

async function createProduct() {
  error.value = null
  loading.value = true
  try {
    const data = await apiFetch('/api/products', {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({
        title: title.value,
        category: category.value,
        gender: gender.value,
        type: type.value,
        description: description.value,
        priceCents: Math.round((price.value || 0) * 100),
        variants: category.value === 'NEW' ? variants.value : undefined,
      }),
    })
    createdId.value = data.product.id
    toast.add({ severity: 'success', summary: 'Saved', detail: 'Product created successfully', life: 2500 })

    if (selectedImages.value.length) {
      const fd = new FormData()
      for (const f of selectedImages.value) fd.append('images', f)

      await apiFetch(`/api/products/${createdId.value}/images`, {
        method: 'POST',
        headers: authHeader(),
        body: fd,
      })
      didUploadImages.value = true
      toast.add({ severity: 'success', summary: 'Uploaded', detail: 'Images uploaded successfully', life: 2500 })
    }
  } catch (e: any) {
    error.value = e?.message ?? 'Failed to create product'
  } finally {
    loading.value = false
  }
}

function onSelectFiles(event: any) {
  // PrimeVue v3 doesn't provide strict event types here without extra setup
  selectedImages.value = (event?.files ?? []) as File[]
}

function onClearFiles() {
  selectedImages.value = []
}

function reset() {
  title.value = ''
  category.value = 'NEW'
  gender.value = 'MEN'
  type.value = 'TSHIRT'
  description.value = ''
  price.value = 0
  createdId.value = null
  didUploadImages.value = false
  selectedImages.value = []
  variants.value = [{ size: 'M', stockQty: 10 }]
  error.value = null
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
  if (category.value !== 'NEW') {
    variants.value = []
  } else if (!variants.value.length) {
    const allowed = sizesForType(type.value)
    variants.value = [{ size: allowed[0] ?? 'M', stockQty: 0 }]
  }
})
</script>

<template>
  <div class="pageScroll">
    <Card>
      <template #title>Admin: Add Product</template>
      <template #content>
        <div v-if="!createdId" class="form">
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

          <label>Images</label>
          <FileUpload
            name="images"
            accept="image/*"
            :multiple="true"
            :maxFileSize="5000000"
            chooseLabel="Choose images"
            :customUpload="true"
            :showUploadButton="false"
            :showCancelButton="true"
            @select="onSelectFiles"
            @clear="onClearFiles"
          />
          <small v-if="selectedImages.length" style="opacity: 0.8">{{ selectedImages.length }} image(s) selected (will upload after save)</small>

          <small v-if="error" style="color: var(--red-600, #dc2626)">{{ error }}</small>

          <Button :loading="loading" label="Create product" icon="pi pi-plus" @click="createProduct" />
        </div>

        <div v-else class="created">
          <div style="font-weight: 600">Product saved successfully</div>
          <div>Product ID: {{ createdId }}</div>
          <small v-if="didUploadImages" style="color: var(--green-700, #15803d)">Images uploaded.</small>
          <small v-if="error" style="color: var(--red-600, #dc2626)">{{ error }}</small>

          <div class="createdActions">
            <Button label="Create another product" icon="pi pi-refresh" severity="secondary" @click="reset" />
            <Button label="Go to products" icon="pi pi-list" @click="$router.push({ name: 'products' })" />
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
.created {
  max-width: 700px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.createdActions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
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
</style>

