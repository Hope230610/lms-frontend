<template>
  <div class="page">
    <el-card class="card">
      <h2>重置密码</h2>
      <el-form :model="form" label-width="90px">
        <el-form-item label="新密码">
          <el-input v-model="form.newPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="form.confirmPassword" type="password" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submit">提交</el-button>
          <el-button @click="goLogin">返回登录</el-button>
        </el-form-item>
      </el-form>

      <el-result
        v-if="result.status"
        :icon="result.status === 'success' ? 'success' : 'error'"
        :title="result.status === 'success' ? '重置成功' : '重置失败'"
        :sub-title="result.message"
      />
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api/auth'

const route = useRoute()
const router = useRouter()

const submitting = ref(false)
const strongPasswordPattern = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/
const form = reactive({
  newPassword: '',
  confirmPassword: ''
})

const result = reactive({
  status: '',
  message: ''
})

const goLogin = () => {
  router.push('/login')
}

const submit = async () => {
  const token = route.query.token
  if (!token) {
    ElMessage.error('缺少token')
    return
  }
  if (!form.newPassword || form.newPassword.length < 8 || form.newPassword.length > 20) {
    ElMessage.warning('密码长度需在 8-20 位之间')
    return
  }
  if (!strongPasswordPattern.test(form.newPassword)) {
    ElMessage.warning('密码需包含大写、小写、数字和特殊字符')
    return
  }
  if (form.newPassword !== form.confirmPassword) {
    ElMessage.warning('两次密码不一致')
    return
  }

  submitting.value = true
  try {
    await authApi.resetPasswordVerify({
      token,
      newPassword: form.newPassword
    })
    result.status = 'success'
    result.message = '可以使用新密码登录'
  } catch (e) {
    result.status = 'error'
    result.message = '重置失败或链接已过期'
  } finally {
    submitting.value = false
  }
}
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
</style>
