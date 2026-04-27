<template>
  <div class="page">
    <el-card class="card">
      <h2>邮箱验证</h2>
      <el-result
        v-if="status"
        :icon="status === 'success' ? 'success' : 'error'"
        :title="status === 'success' ? '验证成功' : '验证失败'"
        :sub-title="message"
      />
      <div v-else class="loading">
        <span>正在验证...</span>
      </div>
      <div class="actions">
        <el-button type="primary" @click="goLogin">返回登录</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/auth'

const route = useRoute()
const router = useRouter()

const status = ref('')
const message = ref('')

const goLogin = () => {
  router.push('/login')
}

onMounted(async () => {
  const token = route.query.token
  if (!token) {
    status.value = 'error'
    message.value = '缺少token'
    return
  }
  try {
    await authApi.verifyEmail({ token })
    status.value = 'success'
    message.value = '邮箱验证成功，可以使用账号登录'
  } catch (e) {
    status.value = 'error'
    message.value = '邮箱验证失败或链接已过期'
  }
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}
.card {
  width: 520px;
}
.loading {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 20px 0;
}
.actions {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}
</style>
