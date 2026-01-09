import { API_URL, apiFetch } from './api'
import { session } from './session'

export type Product = {
  id: string
  title: string
  category: 'NEW' | 'SECOND_HAND'
  gender?: 'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'
  type?: string
  description: string
  priceCents: number
  images: string[]
  variants?: { size: string; stockQty: number }[]
  inStock?: boolean
}

export async function listProducts(params?: {
  category?: 'NEW' | 'SECOND_HAND'
  gender?: 'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'
  type?: string
  size?: string
}) {
  const qs = new URLSearchParams()
  if (params?.category) qs.set('category', params.category)
  if (params?.gender) qs.set('gender', params.gender)
  if (params?.type) qs.set('type', params.type)
  if (params?.size) qs.set('size', params.size)

  const query = qs.toString() ? `?${qs.toString()}` : ''
  const headers: Record<string, string> = {}
  if (session.token.value) headers.Authorization = `Bearer ${session.token.value}`
  const data = await apiFetch(`/api/products${query}`, { headers })
  return (data.products as Product[]).map(normalizeProduct)
}

export async function getProduct(id: string) {
  const headers: Record<string, string> = {}
  if (session.token.value) headers.Authorization = `Bearer ${session.token.value}`
  const data = await apiFetch(`/api/products/${encodeURIComponent(id)}`, { headers })
  return normalizeProduct(data.product as Product)
}

export async function deleteProduct(id: string) {
  if (!session.token.value) throw new Error('Not logged in')
  await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.token.value}` },
  })
}

export async function updateProduct(
  id: string,
  payload: {
    title: string
    category: 'NEW' | 'SECOND_HAND'
    gender: 'WOMEN' | 'MEN' | 'BOYS' | 'GIRLS'
    type: string
    description: string
    priceCents: number
    variants?: { size: string; stockQty: number }[]
  },
) {
  if (!session.token.value) throw new Error('Not logged in')
  const data = await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${session.token.value}` },
    body: JSON.stringify(payload),
  })
  return normalizeProduct(data.product as Product)
}

function normalizeProduct(p: Product): Product {
  const images = (p.images ?? []).map((img) => {
    if (!img) return img
    if (img.startsWith('http://') || img.startsWith('https://')) return img
    if (img.startsWith('/')) return `${API_URL}${img}`
    return img
  })
  return { ...p, images }
}

