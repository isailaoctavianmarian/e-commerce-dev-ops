<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'

import { createOrder } from '../services/orders'

const router = useRouter()
const toast = useToast()

const fullName = ref('')
const addressLine1 = ref('')
const city = ref('')
const phone = ref('')
const notes = ref('')

const loading = ref(false)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

async function submit() {
  loading.value = true
  error.value = null
  success.value = null
  try {
    const data = await createOrder({
      fullName: fullName.value,
      addressLine1: addressLine1.value,
      city: city.value,
      phone: phone.value,
      notes: notes.value || undefined,
    })
    success.value = `Order created: ${data.orderId}`
    toast.add({ severity: 'success', summary: 'Order placed', detail: `Order created: ${data.orderId}`, life: 3000 })
    router.push({ name: 'products' })
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to create order'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Error', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="max-width: 560px">
    <Card>
      <template #title>Checkout</template>
      <template #content>
        <div class="form">
          <label>Full name</label>
          <InputText v-model="fullName" />

          <label>Address</label>
          <InputText v-model="addressLine1" />

          <label>City</label>
          <InputText v-model="city" />

          <label>Phone</label>
          <InputText v-model="phone" />

          <label>Notes (optional)</label>
          <Textarea v-model="notes" rows="4" autoResize />

          <Button :loading="loading" label="Place order" icon="pi pi-check" @click="submit" />
        </div>
      </template>
    </Card>
  </div>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
label {
  font-size: 13px;
  opacity: 0.85;
}
</style>

