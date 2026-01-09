import { apiFetch } from './api'
import { session } from './session'

export type OrderInput = {
  fullName: string
  addressLine1: string
  city: string
  phone: string
  notes?: string
}

export async function createOrder(input: OrderInput) {
  const headers: Record<string, string> = {}
  if (session.token.value) headers.Authorization = `Bearer ${session.token.value}`
  return await apiFetch('/api/orders', {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  })
}

export async function listMyOrders() {
  if (!session.token.value) throw new Error('Not logged in')
  return await apiFetch('/api/orders/my', { headers: { Authorization: `Bearer ${session.token.value}` } })
}

export async function listAdminOrders() {
  if (!session.token.value) throw new Error('Not logged in')
  return await apiFetch('/api/admin/orders', { headers: { Authorization: `Bearer ${session.token.value}` } })
}

export async function adminSetOrderStatus(orderId: string, status: 'PAID' | 'COMPLETED') {
  if (!session.token.value) throw new Error('Not logged in')
  return await apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${session.token.value}` },
    body: JSON.stringify({ status }),
  })
}

