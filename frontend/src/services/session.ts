import { computed, ref } from 'vue'
import { apiFetch } from './api'

export type User = {
  id: string
  email: string
  role: 'USER' | 'ADMIN'
  name: string | null
}

const TOKEN_KEY = 'auth_token'

const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
const user = ref<User | null>(null)
const isLoaded = ref(false)
const isAdmin = computed(() => user.value?.role === 'ADMIN')

function setToken(next: string) {
  token.value = next
  localStorage.setItem(TOKEN_KEY, next)
}

function clear() {
  token.value = null
  user.value = null
  localStorage.removeItem(TOKEN_KEY)
}

async function login(email: string, password: string) {
  const data = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  setToken(data.token)
  user.value = data.user
  isLoaded.value = true
}

async function loadMe() {
  if (!token.value) throw new Error('No token')
  const data = await apiFetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token.value}` },
  })
  user.value = data.user
  isLoaded.value = true
}

export const session = {
  token,
  user,
  isLoaded,
  isAdmin,
  setToken,
  clear,
  login,
  loadMe,
}

