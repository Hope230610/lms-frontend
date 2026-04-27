<template>
  <div class="chat-page">
    <el-card class="session-panel">
      <template #header>
        <div class="panel-header">
          <span>我的会话</span>
          <el-button size="small" type="primary" :loading="creatingSession" @click="createNewSession">
            新建会话
          </el-button>
        </div>
      </template>

      <el-empty v-if="!sessions.length" description="暂无会话" />
      <el-scrollbar v-else max-height="560px">
        <div
          v-for="item in sessions"
          :key="item.sessionId"
          class="session-item"
          :class="{ active: item.sessionId === currentSessionId }"
          @click="selectSession(item.sessionId)"
        >
          <div class="session-title">{{ formatSessionTitle(item.sessionId) }}</div>
          <div class="session-meta">创建于 {{ formatSessionTime(item.createdAt) }}</div>
          <div class="session-meta">更新于 {{ formatSessionTime(item.updatedAt || item.createdAt) }}</div>
        </div>
      </el-scrollbar>
    </el-card>

    <el-card class="chat-panel">
      <template #header>
        <div class="panel-header">
          <span>智能助手</span>
          <el-button size="small" :loading="historyLoading" @click="refreshCurrentSession">刷新历史</el-button>
        </div>
      </template>

      <el-scrollbar class="message-list" v-loading="historyLoading">
        <div v-if="!messages.length" class="empty-state">
          <el-empty description="开始一段新的图书馆对话吧" />
          <div class="suggestions">
            <el-tag size="small" type="info" @click="sendSuggestion('推荐几本热门图书')">推荐热门图书</el-tag>
            <el-tag size="small" type="info" @click="sendSuggestion('查询我的借阅记录')">查询借阅记录</el-tag>
            <el-tag size="small" type="info" @click="sendSuggestion('帮我找一下图书馆里有哪些 Java 相关的书')">查找 Java 图书</el-tag>
          </div>
        </div>

        <div
          v-for="(message, index) in messages"
          :key="`${message.role}-${index}`"
          class="message-item"
          :class="message.role"
        >
          <el-avatar :size="32" :src="roleAvatar(message.role)" />
          <div class="message-content">
            <div class="message-role">{{ roleLabel(message.role) }}</div>
            <div class="message-text">{{ message.content }}</div>
          </div>
        </div>
      </el-scrollbar>

      <div class="composer">
        <el-input
          v-model="inputMessage"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          placeholder="输入消息，例如：帮我查一下《深入理解 Java 虚拟机》的馆藏位置"
          @keyup.ctrl.enter="sendMessage"
        />
        <el-button type="primary" :loading="sending" @click="sendMessage">发送（Ctrl+Enter）</el-button>
      </div>

      <el-divider content-position="left">结果卡片</el-divider>
      <el-empty v-if="!cards.length" description="当前没有结果卡片" />
      <el-row v-else :gutter="12">
        <el-col v-for="(card, index) in cards" :key="`${card.type}-${index}`" :xs="24" :sm="12">
          <el-card class="info-card" :class="{ clickable: isCardClickable(card) }" @click="handleCardClick(card)">
            <div class="card-head">
              <div class="card-title">{{ card.title || '未命名结果' }}</div>
              <el-tag size="small" :type="getCardTagType(card.type)">{{ getCardTypeLabel(card.type) }}</el-tag>
            </div>

            <div v-for="line in getCardLines(card)" :key="line" class="card-line">{{ line }}</div>

            <div v-if="card.locations?.length" class="card-section">
              <div class="section-label">馆藏位置</div>
              <div class="locations-list">
                <el-tag v-for="location in card.locations" :key="location" size="small" type="info" class="location-tag">
                  {{ location }}
                </el-tag>
              </div>
            </div>

            <div v-if="card.content" class="card-section">
              <div class="section-label">补充说明</div>
              <div class="card-text">{{ card.content }}</div>
            </div>

            <div v-if="isCardClickable(card)" class="card-action">
              <el-button text type="primary">查看详情</el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-divider content-position="left">可执行动作</el-divider>
      <el-empty v-if="!actions.length" description="当前无待确认动作" />
      <el-space v-else wrap>
        <el-button
          v-for="(action, index) in actions"
          :key="`${action.type}-${index}`"
          :type="getActionButtonType(action.type)"
          plain
          :loading="confirmingAction"
          @click="confirmAction(action)"
        >
          {{ action.label || action.type }}
        </el-button>
      </el-space>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { chatApi } from '@/api/chat'
import { useUserStore } from '@/store/user'
import { getErrorMessage } from '@/utils/request'

const router = useRouter()
const userStore = useUserStore()

const sessions = ref([])
const messages = ref([])
const cards = ref([])
const actions = ref([])
const currentSessionId = ref('')
const inputMessage = ref('')
const creatingSession = ref(false)
const historyLoading = ref(false)
const sending = ref(false)
const confirmingAction = ref(false)

const roleLabel = (role) => {
  const map = { user: '我', assistant: '智能助手', function: '系统', tool: '系统', system: '系统' }
  return map[role] || role || '未知'
}

const roleAvatar = (role) => {
  if (role === 'user') {
    return 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  }
  return 'https://cube.elemecdn.com/1/8e/aeffeb4de2c46e0e23ac71ed44c39png.png'
}

const getCardTypeLabel = (type) => {
  const map = {
    book: '图书',
    borrow_record: '借阅记录',
    fine: '罚款',
    message: '消息'
  }
  return map[type] || type || '结果'
}

const getCardTagType = (type) => {
  const map = {
    book: 'success',
    borrow_record: 'warning',
    fine: 'danger',
    message: 'info'
  }
  return map[type] || 'info'
}

const getActionButtonType = (type) => {
  const map = {
    confirm_borrow: 'primary',
    confirm_return: 'warning',
    confirm_renew: 'success'
  }
  return map[type] || 'primary'
}

const getCardLines = (card) => {
  const lines = []
  if (card.author) lines.push(`作者：${card.author}`)
  if (card.isbn) lines.push(`ISBN：${card.isbn}`)
  if (card.available !== undefined && card.available !== null) lines.push(`可借数量：${card.available}`)
  if (card.recordId) lines.push(`记录ID：${card.recordId}`)
  if (card.borrowDate) lines.push(`借阅日期：${card.borrowDate}`)
  if (card.dueDate) lines.push(`应还日期：${card.dueDate}`)
  if (card.status) lines.push(`状态：${card.status}`)
  if (card.amount !== undefined && card.amount !== null) lines.push(`金额：${card.amount}`)
  return lines
}

const isCardClickable = (card) => card?.type === 'book' && !!card?.bookId

const getSessionScope = () => userStore.userId || userStore.username || 'anonymous'
const getSessionListKey = () => `user-chat:sessions:${getSessionScope()}`
const getCurrentSessionKey = () => `user-chat:current:${getSessionScope()}`

const safeParse = (value, fallback) => {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

const readStoredSessions = () => {
  const raw = localStorage.getItem(getSessionListKey())
  const parsed = safeParse(raw || '[]', [])
  return Array.isArray(parsed) ? parsed : []
}

const sortSessions = (list) => {
  return [...list].sort((left, right) => {
    const leftTime = new Date(left.updatedAt || left.createdAt || 0).getTime()
    const rightTime = new Date(right.updatedAt || right.createdAt || 0).getTime()
    return rightTime - leftTime
  })
}

const normalizeVisibleMessages = (list) => {
  if (!Array.isArray(list)) {
    return []
  }
  return list
    .filter((item) => item && item.role !== 'tool' && !(item.role === 'assistant' && item.toolCallId))
    .map((item) => ({
      role: item.role,
      content: item.content
    }))
}

const appendAssistantErrorMessage = (error, fallback) => {
  messages.value.push({
    role: 'assistant',
    content: getErrorMessage(error, fallback)
  })
}

const persistSessions = () => {
  localStorage.setItem(getSessionListKey(), JSON.stringify(sessions.value))
}

const persistCurrentSession = () => {
  if (currentSessionId.value) {
    localStorage.setItem(getCurrentSessionKey(), currentSessionId.value)
  } else {
    localStorage.removeItem(getCurrentSessionKey())
  }
}

const upsertSession = (payload) => {
  const normalized = {
    sessionId: payload.sessionId,
    createdAt: payload.createdAt || new Date().toISOString(),
    updatedAt: payload.updatedAt || payload.createdAt || new Date().toISOString(),
    cards: Array.isArray(payload.cards) ? payload.cards : [],
    actions: Array.isArray(payload.actions) ? payload.actions : []
  }
  const next = [...sessions.value]
  const index = next.findIndex((item) => item.sessionId === normalized.sessionId)
  if (index >= 0) {
    next[index] = {
      ...next[index],
      ...normalized
    }
  } else {
    next.unshift(normalized)
  }
  sessions.value = sortSessions(next)
  persistSessions()
}

const getSessionState = (sessionId) => {
  return sessions.value.find((item) => item.sessionId === sessionId) || null
}

const applySessionState = (sessionId) => {
  const session = getSessionState(sessionId)
  cards.value = session?.cards || []
  actions.value = session?.actions || []
}

const formatSessionTitle = (sessionId) => {
  if (!sessionId) return '未命名会话'
  return `会话 ${sessionId.slice(0, 8)}`
}

const formatSessionTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const createNewSession = async () => {
  creatingSession.value = true
  try {
    const session = await chatApi.createSession()
    if (!session?.sessionId) {
      ElMessage.error('创建会话失败')
      return null
    }

    currentSessionId.value = session.sessionId
    messages.value = []
    cards.value = []
    actions.value = []
    upsertSession({
      sessionId: session.sessionId,
      createdAt: session.createdAt || new Date().toISOString(),
      updatedAt: session.createdAt || new Date().toISOString(),
      cards: [],
      actions: []
    })
    persistCurrentSession()
    ElMessage.success('会话已创建')
    return session
  } catch (error) {
    ElMessage.error(getErrorMessage(error, '创建会话失败'))
    return null
  } finally {
    creatingSession.value = false
  }
}

const ensureSessionExists = async () => {
  if (currentSessionId.value) {
    return currentSessionId.value
  }
  const session = await createNewSession()
  return session?.sessionId || ''
}

const loadHistory = async (sessionId) => {
  if (!sessionId) {
    return
  }
  historyLoading.value = true
  currentSessionId.value = sessionId
  persistCurrentSession()
  applySessionState(sessionId)
  try {
    const history = await chatApi.getHistory(sessionId)
    messages.value = normalizeVisibleMessages(history?.messages)
  } catch (error) {
    ElMessage.error(getErrorMessage(error, '加载会话历史失败'))
  } finally {
    historyLoading.value = false
  }
}

const selectSession = async (sessionId) => {
  await loadHistory(sessionId)
}

const refreshCurrentSession = async () => {
  await loadHistory(currentSessionId.value)
}

const updateCurrentSessionState = (payload = {}) => {
  if (!currentSessionId.value) {
    return
  }
  const current = getSessionState(currentSessionId.value)
  upsertSession({
    sessionId: currentSessionId.value,
    createdAt: current?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    cards: payload.cards ?? cards.value,
    actions: payload.actions ?? actions.value
  })
}

const sendSuggestion = (message) => {
  inputMessage.value = message
  sendMessage()
}

const sendMessage = async () => {
  const message = inputMessage.value.trim()
  if (!message) {
    ElMessage.warning('请输入消息')
    return
  }

  const sessionId = await ensureSessionExists()
  if (!sessionId) {
    return
  }

  sending.value = true
  const rollbackLength = messages.value.length
  messages.value.push({ role: 'user', content: message })
  try {
    const response = await chatApi.sendMessage({ message, sessionId })
    if (response?.sessionId) {
      currentSessionId.value = response.sessionId
      persistCurrentSession()
    }
    if (response?.reply) {
      messages.value.push({ role: 'assistant', content: response.reply })
    }
    cards.value = response?.cards || []
    actions.value = response?.actions || []
    updateCurrentSessionState({
      cards: cards.value,
      actions: actions.value
    })
    inputMessage.value = ''
  } catch (error) {
    messages.value = messages.value.slice(0, rollbackLength)
    messages.value.push({ role: 'user', content: message })
    appendAssistantErrorMessage(error, '发送失败')
    ElMessage.error(getErrorMessage(error, '发送失败'))
  } finally {
    sending.value = false
  }
}

const handleCardClick = (card) => {
  if (isCardClickable(card)) {
    router.push(`/user/books/${card.bookId}`)
  }
}

const getConfirmMessage = (action) => {
  return `确认执行“${action.label || action.type}”吗？`
}

const confirmAction = async (action) => {
  try {
    await ElMessageBox.confirm(getConfirmMessage(action), '操作确认', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const sessionId = await ensureSessionExists()
    if (!sessionId) {
      return
    }

    confirmingAction.value = true
    const response = await chatApi.confirmAction({
      actionType: action.type,
      sessionId,
      bookId: action.bookId,
      recordId: action.recordId,
      extendDays: action?.params?.extendDays
    })

    if (response?.reply) {
      messages.value.push({ role: 'assistant', content: response.reply })
    }
    cards.value = response?.cards || []
    actions.value = response?.actions || []
    updateCurrentSessionState({
      cards: cards.value,
      actions: actions.value
    })
    ElMessage.success('动作已确认')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      appendAssistantErrorMessage(error, '动作确认失败')
      ElMessage.error(getErrorMessage(error, '动作确认失败'))
    }
  } finally {
    confirmingAction.value = false
  }
}

const initializeSessions = async () => {
  sessions.value = sortSessions(readStoredSessions())
  const storedCurrentSessionId = localStorage.getItem(getCurrentSessionKey())

  if (storedCurrentSessionId && getSessionState(storedCurrentSessionId)) {
    await loadHistory(storedCurrentSessionId)
    return
  }

  if (sessions.value.length > 0) {
    await loadHistory(sessions.value[0].sessionId)
    return
  }

  await createNewSession()
}

onMounted(() => {
  initializeSessions()
})
</script>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 16px;
}

.session-panel,
.chat-panel {
  min-height: calc(100vh - 160px);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.session-item {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #fff;
}

.session-item:hover {
  border-color: var(--el-color-primary);
  transform: translateY(-1px);
}

.session-item.active {
  border-color: var(--el-color-primary);
  background: #ecf5ff;
}

.session-title {
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 6px;
}

.session-meta {
  font-size: 12px;
  color: #6b7280;
  line-height: 1.5;
}

.message-list {
  height: 360px;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 12px;
  background: linear-gradient(180deg, #fafafa 0%, #f5f7fa 100%);
}

.empty-state {
  padding-top: 20px;
}

.message-item {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}

.message-item.user {
  flex-direction: row-reverse;
}

.message-content {
  flex: 1;
  max-width: 78%;
}

.message-item.user .message-content {
  text-align: right;
}

.message-role {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
}

.message-text {
  background: white;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 10px 12px;
  white-space: pre-wrap;
  line-height: 1.6;
}

.message-item.user .message-text {
  background: #ecf5ff;
  border-color: #bfdbfe;
}

.composer {
  margin-top: 14px;
  display: grid;
  gap: 10px;
}

.suggestions {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.info-card {
  margin-bottom: 12px;
  border-radius: 12px;
}

.info-card.clickable {
  cursor: pointer;
}

.info-card.clickable:hover {
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #111827;
}

.card-line {
  color: #4b5563;
  font-size: 14px;
  line-height: 1.7;
}

.card-section {
  margin-top: 10px;
}

.section-label {
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 6px;
}

.card-text {
  color: #374151;
  line-height: 1.6;
  white-space: pre-wrap;
}

.locations-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.location-tag {
  margin-bottom: 4px;
}

.card-action {
  margin-top: 12px;
  text-align: right;
}

@media (max-width: 1100px) {
  .chat-page {
    grid-template-columns: 1fr;
  }

  .session-panel,
  .chat-panel {
    min-height: auto;
  }
}

@media (max-width: 768px) {
  .message-content {
    max-width: 86%;
  }

  .message-list {
    height: 320px;
  }
}
</style>
