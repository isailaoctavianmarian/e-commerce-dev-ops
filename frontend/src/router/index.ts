import { createRouter, createWebHistory } from 'vue-router'

import DashboardPage from '../pages/DashboardPage.vue'
import LoginPage from '../pages/LoginPage.vue'
import RegisterPage from '../pages/RegisterPage.vue'
import ProductListPage from '../pages/ProductListPage.vue'
import ProductDetailPage from '../pages/ProductDetailPage.vue'
import CartPage from '../pages/CartPage.vue'
import CheckoutPage from '../pages/CheckoutPage.vue'
import AdminAddProductPage from '../pages/admin/AdminAddProductPage.vue'
import AdminEditProductPage from '../pages/admin/AdminEditProductPage.vue'
import AdminOrdersPage from '../pages/admin/AdminOrdersPage.vue'

import { session } from '../services/session'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: { name: 'products' } },
    { path: '/admin/dashboard', name: 'dashboard', component: DashboardPage, meta: { requiresAuth: true, requiresAdmin: true } },
    { path: '/login', name: 'login', component: LoginPage },
    { path: '/register', name: 'register', component: RegisterPage },
    { path: '/products/:category?', name: 'products', component: ProductListPage },
    { path: '/product/:id', name: 'productDetail', component: ProductDetailPage },
    { path: '/cart', name: 'cart', component: CartPage },
    { path: '/checkout', name: 'checkout', component: CheckoutPage },
    {
      path: '/admin/products/new',
      name: 'adminAddProduct',
      component: AdminAddProductPage,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/products/:id/edit',
      name: 'adminEditProduct',
      component: AdminEditProductPage,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/orders',
      name: 'adminOrders',
      component: AdminOrdersPage,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
  ],
})

router.beforeEach(async (to) => {
  // Best-effort: if token exists, load current user once.
  if (!session.isLoaded.value && session.token.value) {
    await session.loadMe().catch(() => session.clear())
  } else {
    session.isLoaded.value = true
  }

  const requiresAuth = Boolean(to.meta.requiresAuth)
  const requiresAdmin = Boolean(to.meta.requiresAdmin)

  if (requiresAuth && !session.user.value) return { name: 'login' }
  if (requiresAdmin && session.user.value?.role !== 'ADMIN') return { name: 'products' }

  return true
})

