<script setup lang="ts">
import PanelMenu from 'primevue/panelmenu'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { session } from '../services/session'

const router = useRouter()

const menuModel = computed(() => {
  const base = [
    {
      label: 'New Items',
      icon: 'pi pi-tag',
      command: () => router.push({ name: 'products', params: { category: 'NEW' } }),
    },
    {
      label: 'Second Hand Items',
      icon: 'pi pi-replay',
      command: () => router.push({ name: 'products', params: { category: 'SECOND_HAND' } }),
    },
  ]

  if (session.isAdmin.value) {
    base.unshift({
      label: 'Dashboard',
      icon: 'pi pi-home',
      command: () => router.push({ name: 'dashboard' }),
    })

    base.push(
      { separator: true } as any,
      {
        label: 'Add Product',
        icon: 'pi pi-plus',
        command: () => router.push({ name: 'adminAddProduct' }),
      },
      {
        label: 'Orders',
        icon: 'pi pi-list',
        command: () => router.push({ name: 'adminOrders' }),
      },
    )
  }

  return base
})
</script>

<template>
  <div class="shell">
    <Toast />
    <ConfirmDialog />
    <aside class="left">
      <div class="brand" @click="$router.push({ name: 'products' })">E-Commerce</div>
      <PanelMenu :model="menuModel" />

      <div class="auth">
        <div v-if="session.user.value" class="who">
          <div class="email">{{ session.user.value.email }}</div>
          <div class="role">{{ session.user.value.role }}</div>
        </div>
        <Button v-if="!session.user.value" label="Login" icon="pi pi-sign-in" @click="$router.push({ name: 'login' })" />
        <Button
          v-else
          label="Logout"
          severity="secondary"
          icon="pi pi-sign-out"
          @click="
            session.clear();
            $router.push({ name: 'products' })
          "
        />
      </div>
    </aside>

    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  height: 100vh;
  background: var(--surface-ground, #f4f4f5);
  overflow: hidden;
}
.left {
  width: 280px;
  padding: 12px;
  background: var(--surface-card, #ffffff);
  border-right: 1px solid var(--surface-border, #e5e7eb);
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
}
.brand {
  font-weight: 700;
  font-size: 18px;
  padding: 8px 10px;
  cursor: pointer;
}
.content {
  flex: 1;
  padding: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.auth {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.who {
  padding: 8px 10px;
  border: 1px solid var(--surface-border, #e5e7eb);
  border-radius: 8px;
}
.email {
  font-size: 13px;
  word-break: break-all;
}
.role {
  margin-top: 4px;
  font-size: 12px;
  opacity: 0.75;
}
</style>

