<template>
  <div class="login-form-panel">
    <transition name="login-slide-fade" mode="out-in">
      <section v-if="mode === 'login'" key="login" class="login-form-panel__section">
        <div class="login-form-panel__header">
          <h2 class="login-form-panel__title">欢迎回来</h2>
          <p class="login-form-panel__subtitle">请输入您的账号信息以登录图书馆系统</p>
        </div>

        <form class="login-form-panel__form" @submit.prevent="emit('submit-login')" novalidate>
          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><User /></el-icon>
            </span>
            <input
              v-model="loginModel.username"
              class="login-form-panel__input"
              type="text"
              placeholder="用户名 / 邮箱"
              autocomplete="username"
              @keyup.enter="emit('submit-login')"
            />
          </label>
          <p v-if="getError('login', 'username')" class="login-form-panel__error">{{ getError('login', 'username') }}</p>

          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><Lock /></el-icon>
            </span>
            <input
              v-model="loginModel.password"
              class="login-form-panel__input"
              type="password"
              placeholder="密码"
              autocomplete="current-password"
              @keyup.enter="emit('submit-login')"
            />
          </label>
          <p v-if="getError('login', 'password')" class="login-form-panel__error">{{ getError('login', 'password') }}</p>

          <div class="login-form-panel__row">
            <button
              type="button"
              class="login-form-panel__link"
              :disabled="loading"
              @click="emit('forgot-password')"
            >
              忘记密码？
            </button>
          </div>

          <button class="login-form-panel__submit" type="submit" :disabled="loading">
            {{ loading ? '登录中...' : '立即登录' }}
          </button>
        </form>

        <div class="login-form-panel__toggle login-form-panel__toggle--mobile">
          <span>还没有账号？</span>
          <button type="button" :disabled="loading" @click="emit('toggle-mode')">立即注册</button>
        </div>
      </section>

      <section v-else key="register" class="login-form-panel__section">
        <div class="login-form-panel__header">
          <h2 class="login-form-panel__title">创建账号</h2>
          <p class="login-form-panel__subtitle">加入我们的数字图书馆，开启阅读之旅</p>
        </div>

        <form class="login-form-panel__form" @submit.prevent="emit('submit-register')" novalidate>
          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><User /></el-icon>
            </span>
            <input
              v-model="registerModel.username"
              class="login-form-panel__input"
              type="text"
              placeholder="用户名 (3-20位)"
              autocomplete="username"
            />
          </label>
          <p v-if="getError('register', 'username')" class="login-form-panel__error">{{ getError('register', 'username') }}</p>

          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><Message /></el-icon>
            </span>
            <input
              v-model="registerModel.email"
              class="login-form-panel__input"
              type="email"
              placeholder="电子邮箱"
              autocomplete="email"
            />
          </label>
          <p v-if="getError('register', 'email')" class="login-form-panel__error">{{ getError('register', 'email') }}</p>

          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><Lock /></el-icon>
            </span>
            <input
              v-model="registerModel.password"
              class="login-form-panel__input"
              type="password"
              placeholder="设置密码"
              autocomplete="new-password"
            />
          </label>
          <p class="login-form-panel__hint">密码需为8-20位，包含大写、小写、数字和特殊字符</p>
          <p v-if="getError('register', 'password')" class="login-form-panel__error">{{ getError('register', 'password') }}</p>

          <label class="login-form-panel__field">
            <span class="login-form-panel__icon">
              <el-icon><Lock /></el-icon>
            </span>
            <input
              v-model="registerModel.confirmPassword"
              class="login-form-panel__input"
              type="password"
              placeholder="确认密码"
              autocomplete="new-password"
            />
          </label>
          <p v-if="getError('register', 'confirmPassword')" class="login-form-panel__error">{{ getError('register', 'confirmPassword') }}</p>

          <button class="login-form-panel__submit" type="submit" :disabled="loading">
            {{ loading ? '注册中...' : '注册账号' }}
          </button>
        </form>

        <div class="login-form-panel__toggle login-form-panel__toggle--mobile">
          <span>已有账号？</span>
          <button type="button" :disabled="loading" @click="emit('toggle-mode')">返回登录</button>
        </div>
      </section>
    </transition>
  </div>
</template>

<script setup>
import { Lock, Message, User } from '@element-plus/icons-vue'

const props = defineProps({
  mode: {
    type: String,
    default: 'login'
  },
  loading: {
    type: Boolean,
    default: false
  },
  loginModel: {
    type: Object,
    required: true
  },
  registerModel: {
    type: Object,
    required: true
  },
  errors: {
    type: Object,
    default: () => ({
      login: {},
      register: {}
    })
  }
})

const emit = defineEmits(['submit-login', 'submit-register', 'toggle-mode', 'forgot-password'])

const getError = (group, field) => {
  return props.errors?.[group]?.[field] || ''
}
</script>
