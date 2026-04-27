<template>
  <div class="chat-page">
    <el-card class="session-panel">
      <template #header>
        <div class="panel-header">
          <span>会话管理</span>
          <el-button type="primary" size="small" :loading="creatingSession" @click="createNewSession">
            新建会话
          </el-button>
        </div>
      </template>

      <el-empty v-if="!sessions.length" description="暂无会话" />
      <el-scrollbar v-else max-height="520px">
        <div
          v-for="item in sessions"
          :key="item.sessionId"
          class="session-item"
          :class="{ active: item.sessionId === currentSessionId }"
          @click="selectSession(item.sessionId)"
        >
          <div class="session-id">{{ item.sessionId }}</div>
          <div class="session-time">{{ item.createdAt || '-' }}</div>
        </div>
      </el-scrollbar>
    </el-card>

    <el-card class="chat-panel">
      <template #header>
        <div class="panel-header">
          <span>智能对话</span>
          <el-button size="small" :loading="historyLoading" @click="loadHistory(currentSessionId)">刷新历史</el-button>
        </div>
      </template>

      <el-scrollbar class="message-list" v-loading="historyLoading">
        <div v-if="!messages.length" class="empty-state">开始发送消息以发起对话</div>
        <div
          v-for="(message, index) in messages"
          :key="`${message.role}-${index}`"
          class="message-item"
          :class="message.role"
        >
          <el-tag size="small" :type="roleTagType(message.role)">{{ roleLabel(message.role) }}</el-tag>
          <div class="message-content">{{ message.content }}</div>
        </div>
      </el-scrollbar>

      <div class="composer">
        <el-input
          v-model="inputMessage"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          placeholder="输入消息，例如：推荐库存不足但借阅量高的图书"
          @keyup.ctrl.enter="sendMessage"
        />
        <el-button type="primary" :loading="sending" @click="sendMessage">发送（Ctrl+Enter）</el-button>
      </div>

      <el-divider content-position="left">智能卡片</el-divider>
      <el-empty v-if="!cards.length" description="当前无卡片" />
      <el-row v-else :gutter="12">
        <el-col :span="12" v-for="(card, index) in cards" :key="`${card.type}-${index}`">
          <el-card class="info-card">
            <div class="card-title">{{ card.title || '-' }}</div>
            <div class="card-line">类型：{{ card.type || '-' }}</div>
            <div class="card-line" v-if="card.author">作者：{{ card.author }}</div>
            <div class="card-line" v-if="card.isbn">ISBN：{{ card.isbn }}</div>
            <div class="card-line" v-if="card.available !== undefined">可借：{{ card.available }}</div>
            <div class="card-line" v-if="card.recordId">记录ID：{{ card.recordId }}</div>
            <div class="card-line" v-if="card.status">状态：{{ card.status }}</div>
            <div class="card-line" v-if="card.amount !== undefined">金额：{{ card.amount }}</div>
            <div class="card-line" v-if="card.content">{{ card.content }}</div>
            <div class="card-locations" v-if="card.locations && card.locations.length > 0">
              <div class="locations-label">馆藏位置：</div>
              <div class="locations-list">
                <el-tag v-for="(loc, idx) in card.locations" :key="idx" size="small" type="info" class="location-tag">
                  {{ loc }}
                </el-tag>
              </div>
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
          type="warning"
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
import { ElMessage } from 'element-plus'
import { chatApi } from '@/api/chat'
import { getErrorMessage } from '@/utils/request'

const sessions = ref([])
const currentSessionId = ref('')
const messages = ref([])
const cards = ref([])
const actions = ref([])
const inputMessage = ref('')

const creatingSession = ref(false)
const historyLoading = ref(false)
const sending = ref(false)
const confirmingAction = ref(false)

const roleLabel = (role) => {
  const map = { user: '用户', assistant: '助手', function: '工具', tool: '工具', system: '系统' }
  return map[role] || role || '未知'
}

const roleTagType = (role) => {
  const map = { user: '', assistant: 'success', function: 'info', tool: 'info', system: 'warning' }
  return map[role] || ''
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

const ensureSessionExists = async () => {
  if (currentSessionId.value) return currentSessionId.value
  const session = await createNewSession()
  return session?.sessionId || ''
}

const createNewSession = async () => {
  creatingSession.value = true
  try {
    const session = await chatApi.createSession()
    if (!session?.sessionId) {
      ElMessage.error('创建会话失败')
      return null
    }
    sessions.value.unshift(session)
    currentSessionId.value = session.sessionId
    messages.value = []
    cards.value = []
    actions.value = []
    return session
  } catch (error) {
    ElMessage.error(getErrorMessage(error, '创建会话失败'))
    return null
  } finally {
    creatingSession.value = false
  }
}

const selectSession = async (sessionId) => {
  currentSessionId.value = sessionId
  await loadHistory(sessionId)
}

const loadHistory = async (sessionId) => {
  if (!sessionId) return
  historyLoading.value = true
  try {
    const history = await chatApi.getHistory(sessionId)
    messages.value = normalizeVisibleMessages(history?.messages)
    cards.value = []
    actions.value = []
  } catch (error) {
    ElMessage.error(getErrorMessage(error, '加载会话历史失败'))
  } finally {
    historyLoading.value = false
  }
}

const sendMessage = async () => {
  const message = inputMessage.value.trim()
  if (!message) {
    ElMessage.warning('请输入消息')
    return
  }

  const sessionId = await ensureSessionExists()
  if (!sessionId) return

  sending.value = true
  const rollbackLength = messages.value.length
  try {
    messages.value.push({ role: 'user', content: message })
    const response = await chatApi.sendMessage({ message, sessionId })
    if (response?.reply) {
      messages.value.push({ role: 'assistant', content: response.reply })
    }
    cards.value = response?.cards || []
    actions.value = response?.actions || []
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

const confirmAction = async (action) => {
  if (!currentSessionId.value) {
    ElMessage.warning('会话不存在，请先创建会话')
    return
  }

  confirmingAction.value = true
  try {
    const response = await chatApi.confirmAction({
      actionType: action.type,
      sessionId: currentSessionId.value,
      bookId: action.bookId,
      recordId: action.recordId,
      extendDays: action?.params?.extendDays
    })
    if (response?.reply) {
      messages.value.push({ role: 'assistant', content: response.reply })
    }
    actions.value = response?.actions || []
    cards.value = response?.cards || []
    ElMessage.success('动作已确认')
  } catch (error) {
    appendAssistantErrorMessage(error, '动作确认失败')
    ElMessage.error(getErrorMessage(error, '动作确认失败'))
  } finally {
    confirmingAction.value = false
  }
}

onMounted(async () => {
  await createNewSession()
})
</script>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
}

.session-panel,
.chat-panel {
  height: calc(100vh - 160px);
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.session-item {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 8px;
  cursor: pointer;
}

.session-item.active {
  border-color: var(--el-color-primary);
  background: #ecf5ff;
}

.session-id {
  font-size: 12px;
  line-height: 1.4;
  word-break: break-all;
}

.session-time {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}

.message-list {
  height: 340px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 10px;
  background: #fafafa;
}

.message-item {
  margin-bottom: 10px;
}

.message-content {
  margin-top: 6px;
  white-space: pre-wrap;
  line-height: 1.5;
  background: white;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  padding: 8px;
}

.composer {
  margin-top: 12px;
  display: grid;
  gap: 8px;
}

.empty-state {
  color: #909399;
  font-size: 13px;
}

.info-card {
  margin-bottom: 12px;
}

.card-title {
  font-weight: 600;
  margin-bottom: 6px;
}

.card-line {
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
}

.card-locations {
  margin-top: 8px;
}

.locations-label {
  color: #606266;
  font-size: 13px;
  margin-bottom: 6px;
}

.locations-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.location-tag {
  margin-bottom: 4px;
}

@media (max-width: 1200px) {
  .chat-page {
    grid-template-columns: 1fr;
  }

  .session-panel,
  .chat-panel {
    height: auto;
  }
}
</style>
