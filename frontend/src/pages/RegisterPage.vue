<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'

import { apiFetch } from '../services/api'
import { session } from '../services/session'

const router = useRouter()
const toast = useToast()

const email = ref('')
const password = ref('')
const name = ref('')
const error = ref<string | null>(null)
const loading = ref(false)

async function onSubmit() {
  error.value = null
  loading.value = true
  try {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: email.value, password: password.value, name: name.value || undefined }),
    })
    session.setToken(data.token)
    session.user.value = data.user
    toast.add({ severity: 'success', summary: 'Welcome', detail: 'Account created successfully', life: 2500 })
    router.push({ name: 'dashboard' })
  } catch (e: any) {
    const msg = e?.message ?? 'Register failed'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Register failed', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="max-width: 420px">
    <Card>
      <template #title>Create account</template>
      <template #content>
        <div class="form">
          <label>Name (optional)</label>
          <InputText v-model="name" autocomplete="name" />

          <label>Email</label>
          <InputText v-model="email" type="email" autocomplete="email" />

          <label>Password</label>
          <Password v-model="password" toggleMask />

          <Button :loading="loading" label="Register" icon="pi pi-user-plus" @click="onSubmit" />
          <Button
            severity="secondary"
            label="Back to login"
            icon="pi pi-arrow-left"
            @click="$router.push({ name: 'login' })"
          />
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

