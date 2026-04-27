<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="card-header">
          <div class="header-title">
            <span>采购建议</span>
            <el-tag :type="isAiMode ? 'primary' : 'info'" effect="plain">
              {{ isAiMode ? 'AI增强模式' : '规则模式' }}
            </el-tag>
          </div>
          <el-space wrap>
            <el-button :loading="exportingExcel" @click="downloadExcel">
              {{ isAiMode ? '导出 AI Excel' : '导出 Excel' }}
            </el-button>
            <el-button :loading="exportingCsv" @click="downloadCsv">
              {{ isAiMode ? '导出 AI CSV' : '导出 CSV' }}
            </el-button>
            <el-button type="primary" :loading="loading" @click="refreshSuggestions">刷新</el-button>
          </el-space>
        </div>
      </template>

      <div class="toolbar">
        <el-space wrap>
          <el-radio-group v-model="mode" size="small" @change="handleModeChange">
            <el-radio-button label="basic">规则模式</el-radio-button>
            <el-radio-button label="ai">AI增强</el-radio-button>
          </el-radio-group>

          <el-select v-model="priorityFilter" placeholder="优先级筛选" clearable style="width: 160px">
            <el-option label="HIGH" value="HIGH" />
            <el-option label="MEDIUM" value="MEDIUM" />
            <el-option label="LOW" value="LOW" />
          </el-select>
        </el-space>
      </div>

      <el-alert
        v-if="isAiMode"
        class="mode-alert"
        title="AI 增强会为每条建议生成解释，首次加载可能稍慢；若未配置 LLM，将自动降级为提示文案。"
        type="info"
        :closable="false"
        show-icon
      />

      <el-table :data="filteredSuggestions" v-loading="loading" stripe>
        <el-table-column prop="bookId" label="图书ID" width="100" />
        <el-table-column prop="title" label="书名" min-width="180" />
        <el-table-column prop="currentStock" label="当前库存" width="100" />
        <el-table-column prop="monthlyBorrowCount" label="月借阅量" width="110" />
        <el-table-column prop="growthRate" label="增长率" width="110">
          <template #default="scope">
            {{ formatGrowthRate(scope.row.growthRate) }}
          </template>
        </el-table-column>
        <el-table-column prop="suggestedPurchaseQty" label="建议采购量" width="110" />
        <el-table-column prop="priority" label="优先级" width="100">
          <template #default="scope">
            <el-tag :type="priorityType(scope.row.priority)">{{ scope.row.priority }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="规则建议" min-width="220" show-overflow-tooltip />
        <el-table-column v-if="isAiMode" label="AI 理由" min-width="320">
          <template #default="scope">
            <div class="multiline-cell">
              {{ scope.row.aiReason || 'AI分析暂不可用，已回退为规则建议。' }}
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { purchaseApi } from '@/api/purchase'

const loading = ref(false)
const exportingExcel = ref(false)
const exportingCsv = ref(false)
const priorityFilter = ref('')
const mode = ref('basic')
const suggestions = ref([])
const suggestionsCache = reactive({
  basic: null,
  ai: null
})

const isAiMode = computed(() => mode.value === 'ai')

const filteredSuggestions = computed(() => {
  if (!priorityFilter.value) return suggestions.value
  return suggestions.value.filter((item) => item.priority === priorityFilter.value)
})

const priorityType = (priority) => {
  const map = { HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' }
  return map[priority] || ''
}

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

const currentModeKey = () => (isAiMode.value ? 'ai' : 'basic')

const currentApiParams = () => ({
  aiEnhanced: isAiMode.value
})

const currentFilename = (extension) => (
  isAiMode.value ? `purchase_suggestions_ai.${extension}` : `purchase_suggestions.${extension}`
)

const formatGrowthRate = (value) => {
  const numericValue = Number(value)
  if (Number.isNaN(numericValue)) return value || '0.00%'
  return `${(numericValue * 100).toFixed(2)}%`
}

const fetchSuggestions = async ({ force = false } = {}) => {
  const cacheKey = currentModeKey()
  if (!force && suggestionsCache[cacheKey]) {
    suggestions.value = suggestionsCache[cacheKey]
    return
  }

  suggestions.value = []
  loading.value = true
  try {
    const data = await purchaseApi.getSuggestions(currentApiParams())
    suggestionsCache[cacheKey] = Array.isArray(data) ? data : []
    suggestions.value = suggestionsCache[cacheKey]
  } catch {
    ElMessage.error(isAiMode.value ? 'AI增强采购建议加载失败' : '采购建议加载失败')
  } finally {
    loading.value = false
  }
}

const refreshSuggestions = () => {
  suggestionsCache[currentModeKey()] = null
  fetchSuggestions({ force: true })
}

const handleModeChange = () => {
  fetchSuggestions()
}

const downloadExcel = async () => {
  exportingExcel.value = true
  try {
    const blob = await purchaseApi.exportSuggestionsExcel(currentApiParams())
    downloadBlob(blob, currentFilename('xlsx'))
  } catch {
    ElMessage.error('Excel 导出失败')
  } finally {
    exportingExcel.value = false
  }
}

const downloadCsv = async () => {
  exportingCsv.value = true
  try {
    const blob = await purchaseApi.exportSuggestionsCsv(currentApiParams())
    downloadBlob(blob, currentFilename('csv'))
  } catch {
    ElMessage.error('CSV 导出失败')
  } finally {
    exportingCsv.value = false
  }
}

onMounted(() => fetchSuggestions())
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar {
  margin-bottom: 12px;
}

.mode-alert {
  margin-bottom: 12px;
}

.multiline-cell {
  white-space: pre-line;
  line-height: 1.6;
}
</style>
