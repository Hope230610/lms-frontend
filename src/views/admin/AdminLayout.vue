<template>
  <el-container class="layout-container">
    <el-aside width="220px" class="aside">
      <div class="logo">
        <img src="@/assets/vue.svg" alt="logo" style="width: 32px; height: 32px;" />
        <span>LMS 管理后台</span>
      </div>

      <el-menu
        :default-active="activeMenu"
        router
        class="side-menu"
        background-color="#FFFFFF"
        text-color="#475569"
        active-text-color="#4F46E5"
      >
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/books">
          <el-icon><Reading /></el-icon>
          <span>图书管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/borrows">
          <el-icon><Tickets /></el-icon>
          <span>借阅管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/categories">
          <el-icon><Menu /></el-icon>
          <span>分类管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/reservations">
          <el-icon><Bell /></el-icon>
          <span>预约队列</span>
        </el-menu-item>
        <el-menu-item index="/admin/fines">
          <el-icon><Coin /></el-icon>
          <span>罚款管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/reports">
          <el-icon><DataAnalysis /></el-icon>
          <span>统计报表</span>
        </el-menu-item>
        <el-menu-item index="/admin/statistics">
          <el-icon><Monitor /></el-icon>
          <span>统计历史</span>
        </el-menu-item>
        <el-menu-item index="/admin/inventory">
          <el-icon><Box /></el-icon>
          <span>库存管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/messages">
          <el-icon><ChatDotRound /></el-icon>
          <span>消息通知</span>
        </el-menu-item>
        <el-menu-item index="/admin/chat">
          <el-icon><ChatLineSquare /></el-icon>
          <span>智能对话</span>
        </el-menu-item>
        <el-menu-item index="/admin/purchase">
          <el-icon><ShoppingCart /></el-icon>
          <span>采购建议</span>
        </el-menu-item>
        <el-menu-item index="/admin/comments">
          <el-icon><ChatDotRound /></el-icon>
          <span>评论审核</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="header">
        <div class="breadcrumb">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>管理系统</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentRouteName }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="user-actions">
          <el-dropdown @command="handleCommand">
            <span class="el-dropdown-link">
              <el-avatar :size="32" icon="UserFilled" />
              <span class="username">管理员</span>
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { authApi } from '@/api/auth'
import { ElMessage } from 'element-plus'
import { UserFilled, ArrowDown, User, Reading, Tickets, Menu, Bell, Coin, DataAnalysis, Monitor, Box, ChatDotRound, ChatLineSquare, ShoppingCart } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)

const currentRouteName = computed(() => {
  const map = {
    '/admin/users': '用户管理',
    '/admin/books': '图书管理',
    '/admin/borrows': '借阅管理',
    '/admin/categories': '分类管理',
    '/admin/reservations': '预约队列',
    '/admin/fines': '罚款管理',
    '/admin/reports': '统计报表',
    '/admin/statistics': '统计历史',
    '/admin/inventory': '库存管理',
    '/admin/messages': '消息通知',
    '/admin/chat': '智能对话',
    '/admin/purchase': '采购建议',
    '/admin/comments': '评论审核'
  }
  return map[route.path] || '管理'
})

const handleCommand = async (command) => {
  if (command === 'logout') {
    try {
      await authApi.logout()
    } catch (e) {
      console.error(e)
    }
    userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.aside {
  background-color: #FFFFFF;
  border-right: 1px solid var(--el-border-color-base);
  display: flex;
  flex-direction: column;
  box-shadow: var(--el-box-shadow-light);
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 18px;
  font-weight: 700;
  color: var(--el-color-primary);
  border-bottom: 1px solid var(--el-border-color-base);
  background-color: #FFFFFF;
  letter-spacing: -0.5px;
}

.side-menu {
  border-right: none;
  flex: 1;
  background-color: #FFFFFF;
}

.header {
  background-color: #FFFFFF;
  border-bottom: 1px solid var(--el-border-color-base);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 64px;
  box-shadow: var(--el-box-shadow-light);
}

.user-actions {
  display: flex;
  align-items: center;
}

.el-dropdown-link {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-regular);
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.2s ease;
}

.el-dropdown-link:hover {
  background-color: var(--el-bg-color-page);
  color: var(--el-color-primary);
}

.main-content {
  background-color: var(--el-bg-color-page);
  padding: 24px;
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 菜单样式优化 */
:deep(.el-menu-item) {
  border-radius: 6px;
  margin: 0 8px;
  height: 44px;
  line-height: 44px;
  display: flex;
  align-items: center;
  color: var(--el-text-color-regular);
  font-weight: 500;
}

:deep(.el-menu-item:hover) {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

:deep(.el-menu-item.is-active) {
  background-color: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}

/* 面包屑导航样式 */
.breadcrumb {
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

:deep(.el-breadcrumb__inner) {
  color: var(--el-text-color-secondary);
}

:deep(.el-breadcrumb__inner.is-link) {
  color: var(--el-color-primary);
}
</style>
