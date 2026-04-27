<template>
  <aside class="login-overlay-panel">
    <transition name="login-slide-fade" mode="out-in">
      <div v-if="mode === 'login'" key="login" class="login-overlay-panel__content">
        <div class="login-overlay-panel__badge">
          <el-icon><Collection /></el-icon>
        </div>
        <h2 class="login-overlay-panel__title">新来的？</h2>
        <p class="login-overlay-panel__subtitle">注册一个新账号，开始探索我们丰富的藏书资源和数字化服务。</p>
        <button class="login-overlay-panel__action" :disabled="loading" @click="emit('toggle-mode')">立即注册</button>
      </div>

      <div v-else key="register" class="login-overlay-panel__content">
        <div class="login-overlay-panel__badge">
          <el-icon><Reading /></el-icon>
        </div>
        <h2 class="login-overlay-panel__title">已有账号？</h2>
        <p class="login-overlay-panel__subtitle">欢迎回来！请使用您的个人信息登录，继续您的阅读之旅。</p>
        <button class="login-overlay-panel__action" :disabled="loading" @click="emit('toggle-mode')">返回登录</button>
      </div>
    </transition>
  </aside>
</template>

<script setup>
import { Collection, Reading } from '@element-plus/icons-vue'

defineProps({
  mode: {
    type: String,
    default: 'login'
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle-mode'])
</script>
