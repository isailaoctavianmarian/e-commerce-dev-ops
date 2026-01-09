import { apiFetch } from './api'

export type Cart = {
  items: { productId: string; quantity: number; size?: string }[]
}

export async function getCart() {
  return (await apiFetch('/api/cart')) as Cart
}

export async function setCartItem(productId: string, quantity: number, size?: string) {
  return (await apiFetch('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity, size }),
  })) as Cart
}

export async function removeCartItem(productId: string) {
  return (await apiFetch(`/api/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE' })) as Cart
}

export async function clearCart() {
  return (await apiFetch('/api/cart/clear', { method: 'POST' })) as Cart
}

