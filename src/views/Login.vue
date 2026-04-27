<template>
  <div class="login-rewrite-page">
    <BackgroundCarousel :images="backgroundImages" :interval-ms="5000" :overlay-opacity="0.42" />

    <div class="login-rewrite-shell">
      <div class="login-rewrite-shell__form">
        <AuthFormPanel
          :mode="mode"
          :loading="loading"
          :login-model="loginForm"
          :register-model="registerForm"
          :errors="errors"
          @submit-login="handleLogin"
          @submit-register="handleRegister"
          @toggle-mode="toggleMode"
          @forgot-password="handleForgotPassword"
        />
      </div>

      <div class="login-rewrite-shell__overlay">
        <OverlayPanel :mode="mode" :loading="loading" @toggle-mode="toggleMode" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import BackgroundCarousel from '@/components/login/BackgroundCarousel.vue'
import AuthFormPanel from '@/components/login/AuthFormPanel.vue'
import OverlayPanel from '@/components/login/OverlayPanel.vue'
import { authApi } from '@/api/auth'
import { useUserStore } from '@/store/user'
import { resolveHomePath } from '@/utils/authNavigation'
import reading1 from '@/assets/reading1.jpg'
import reading3 from '@/assets/reading3.jpg'
import '@/styles/login-rewrite.scss'

const router = useRouter()
const userStore = useUserStore()

const backgroundImages = [reading1, reading3]
const mode = ref('login')
const loading = ref(false)
const usernamePattern = /^[a-zA-Z0-9_]{3,20}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const loginForm = reactive({
  username: '',
  password: ''
})

const registerForm = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  login: {
    username: '',
    password: ''
  },
  register: {
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  }
})

const clearLoginErrors = () => {
  errors.login.username = ''
  errors.login.password = ''
}

const clearRegisterErrors = () => {
  errors.register.username = ''
  errors.register.email = ''
  errors.register.password = ''
  errors.register.confirmPassword = ''
}

const clearRegisterForm = () => {
  registerForm.username = ''
  registerForm.email = ''
  registerForm.password = ''
  registerForm.confirmPassword = ''
}

const toggleMode = () => {
  if (loading.value) return
  mode.value = mode.value === 'login' ? 'register' : 'login'
  clearLoginErrors()
  clearRegisterErrors()
}

const validateLoginForm = () => {
  clearLoginErrors()
  let valid = true
  const principal = loginForm.username.trim()

  if (!principal) {
    errors.login.username = '请输入用户名或邮箱'
    valid = false
  } else if (!usernamePattern.test(principal) && !emailPattern.test(principal)) {
    errors.login.username = '请输入合法的用户名或邮箱'
    valid = false
  }

  if (!loginForm.password.trim()) {
    errors.login.password = '请输入密码'
    valid = false
  }

  return valid
}

const validateRegisterForm = () => {
  clearRegisterErrors()
  let valid = true
  const username = registerForm.username.trim()
  const email = registerForm.email.trim()
  const password = registerForm.password

  if (!username) {
    errors.register.username = '请输入用户名'
    valid = false
  } else if (!usernamePattern.test(username)) {
    errors.register.username = '用户名需为 3-20 位字母、数字或下划线'
    valid = false
  }

  if (!email) {
    errors.register.email = '请输入邮箱'
    valid = false
  } else if (!emailPattern.test(email)) {
    errors.register.email = '请输入正确的邮箱地址'
    valid = false
  }

  if (!password.trim()) {
    errors.register.password = '请输入密码'
    valid = false
  } else if (password.length < 8 || password.length > 20) {
    errors.register.password = '长度在 8 到 20 个字符'
    valid = false
  } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z\d]/.test(password)) {
    errors.register.password = '需包含大写、小写、数字和特殊字符'
    valid = false
  }

  if (!registerForm.confirmPassword) {
    errors.register.confirmPassword = '请再次输入密码'
    valid = false
  } else if (registerForm.confirmPassword !== registerForm.password) {
    errors.register.confirmPassword = '两次输入密码不一致!'
    valid = false
  }

  return valid
}

const handleLogin = async () => {
  if (loading.value) return
  if (!validateLoginForm()) return
  const principal = loginForm.username.trim()

  loading.value = true
  try {
    const res = await authApi.login({
      username: principal,
      password: loginForm.password
    })
    const token = res.token
    const userInfo = token ? userStore.setUser(token) : null

    if (!userInfo) {
      userStore.logout()
      ElMessage.error('登录信息解析失败或令牌已过期')
      return
    }

    const resolvedUserId = userInfo.userId ?? res.userId
    const resolvedUsername = userInfo.username || res.username
    userStore.setUserInfo({
      userId: resolvedUserId,
      username: resolvedUsername
    })

    ElMessage.success('登录成功')
    const targetPath = resolveHomePath(userStore.role)
    router.replace(targetPath)
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  if (loading.value) return
  if (!validateRegisterForm()) return

  loading.value = true
  const username = registerForm.username.trim()
  const email = registerForm.email.trim().toLowerCase()
  const pendingUsername = username

  try {
    await authApi.register({
      username,
      password: registerForm.password,
      email
    })

    ElMessage.success('注册成功，请查收验证邮件')

    clearRegisterForm()
    clearRegisterErrors()
    loginForm.username = pendingUsername
    loginForm.password = ''
    mode.value = 'login'
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const handleForgotPassword = () => {
  ElMessageBox.prompt('请输入注册邮箱，我们将发送重置链接', '找回密码', {
    confirmButtonText: '发送',
    cancelButtonText: '取消',
    inputPlaceholder: '邮箱',
    inputValidator: (val) => {
      if (!val) return '请输入邮箱'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return '邮箱格式不正确'
      return true
    }
  })
    .then(async ({ value }) => {
      await authApi.forgotPassword(value)
      ElMessage.success('已发送，请检查邮箱')
    })
    .catch(() => {})
}
</script>
