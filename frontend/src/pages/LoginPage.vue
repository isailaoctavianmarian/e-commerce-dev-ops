<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'

import { session } from '../services/session'

const router = useRouter()
const toast = useToast()

const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const loading = ref(false)

async function onSubmit() {
  error.value = null
  loading.value = true
  try {
    await session.login(email.value, password.value)
    toast.add({ severity: 'success', summary: 'Welcome', detail: 'Logged in successfully', life: 2500 })
    router.push({ name: 'dashboard' })
  } catch (e: any) {
    const msg = e?.message ?? 'Login failed'
    error.value = msg
    toast.add({ severity: 'error', summary: 'Login failed', detail: msg, life: 3000 })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="max-width: 420px">
    <Card>
      <template #title>Login</template>
      <template #content>
        <div class="form">
          <label>Email</label>
          <InputText v-model="email" type="email" autocomplete="email" />

          <label>Password</label>
          <Password v-model="password" toggleMask :feedback="false" />

          <Button :loading="loading" label="Login" icon="pi pi-sign-in" @click="onSubmit" />
          <Button
            severity="secondary"
            label="Create account"
            icon="pi pi-user-plus"
            @click="$router.push({ name: 'register' })"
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

