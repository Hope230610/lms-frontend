<template>
  <el-container class="layout-container">
    <el-header class="header">
      <div class="logo">
        <img src="@/assets/vue.svg" alt="logo" style="width: 32px; height: 32px;" />
        <span>图书管理系统</span>
      </div>
      
      <div class="nav-menu">
        <el-menu
          :default-active="activeMenu"
          mode="horizontal"
          router
          :ellipsis="false"
          class="menu-bar"
        >
          <el-menu-item index="/user/books">图书浏览</el-menu-item>
          <el-menu-item index="/user/my-books">我的借阅</el-menu-item>
          <el-menu-item index="/user/reservations">我的预约</el-menu-item>
          <el-menu-item index="/user/inbox">消息通知</el-menu-item>
          <el-menu-item index="/user/profile">个人中心</el-menu-item>
          <el-menu-item index="/user/my-comments">我的评论</el-menu-item>
          <el-menu-item index="/user/chat">智能助手</el-menu-item>
        </el-menu>
      </div>
      
      <div class="user-actions">
        <el-dropdown @command="handleCommand">
          <span class="el-dropdown-link">
            <el-avatar :size="32" icon="UserFilled" />
            <span class="username">{{ userStore.username }}</span>
            <el-icon class="el-icon--right"><arrow-down /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">个人信息</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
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
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { authApi } from '@/api/auth'
import { ElMessage } from 'element-plus'
import { UserFilled, ArrowDown } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)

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
  } else if (command === 'profile') {
    router.push('/user/profile')
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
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

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 18px;
  font-weight: 700;
  color: var(--el-color-primary);
  width: 200px;
  letter-spacing: -0.5px;
}

.nav-menu {
  flex: 1;
  display: flex;
  justify-content: center;
}

.menu-bar {
  border-bottom: none;
  width: 100%;
  justify-content: center;
}

.user-actions {
  width: 200px;
  display: flex;
  justify-content: flex-end;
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

.username {
  font-size: 14px;
  font-weight: 500;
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

/* 水平菜单样式优化 */
:deep(.el-menu--horizontal) {
  border-bottom: none;
}

:deep(.el-menu--horizontal > .el-menu-item) {
  border-bottom: 2px solid transparent;
  color: var(--el-text-color-regular);
  font-weight: 500;
  height: 64px;
  line-height: 64px;
  transition: all 0.2s ease;
}

:deep(.el-menu--horizontal > .el-menu-item:hover) {
  color: var(--el-color-primary);
  background-color: var(--el-bg-color-page);
}

:deep(.el-menu--horizontal > .el-menu-item.is-active) {
  color: var(--el-color-primary);
  border-bottom-color: var(--el-color-primary);
  font-weight: 600;
}
</style>
