<template>
  <div class="page">
    <el-row :gutter="16" class="cards">
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>借阅统计</span>
              <el-button size="small" @click="downloadBorrowCsv">导出CSV</el-button>
            </div>
          </template>
          <el-table :data="borrowStats" v-loading="loading" size="small">
            <el-table-column prop="date" label="日期" width="140" />
            <el-table-column prop="count" label="数量" />
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>热门图书</span>
              <el-button size="small" @click="downloadPopularCsv">导出CSV</el-button>
            </div>
          </template>
          <el-table :data="popularBooks" v-loading="loading" size="small">
            <el-table-column prop="title" label="书名" min-width="160" />
            <el-table-column prop="borrow_count" label="借阅次数" width="100" />
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card>
          <template #header>
            <span>逾期分析（样例）</span>
          </template>
          <el-table :data="overdueList" v-loading="loading" size="small">
            <el-table-column prop="borrowRecordId" label="记录ID" width="110" />
            <el-table-column prop="userId" label="用户ID" width="90" />
            <el-table-column prop="bookId" label="图书ID" width="90" />
            <el-table-column prop="returnDate" label="到期日" width="120" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="advanced-card">
      <template #header>
        <div class="card-header">
          <span>高级报表查询</span>
          <el-button size="small" @click="queryAdvancedReport">刷新</el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="query-form">
        <el-form-item label="报表类型">
          <el-select v-model="queryForm.type" style="width: 220px" @change="handleTypeChange">
            <el-option
              v-for="item in reportTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="维度" v-if="supportsDimension">
          <el-select v-model="queryForm.dimension" style="width: 120px">
            <el-option label="按月" value="MONTH" />
            <el-option label="按用户" value="USER" />
            <el-option label="按图书" value="BOOK" />
            <el-option label="按分类" value="CATEGORY" />
            <el-option label="按类型" value="TYPE" />
          </el-select>
        </el-form-item>

        <el-form-item label="时间范围" v-if="supportsDateRange">
          <el-date-picker
            v-model="queryForm.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            range-separator="至"
          />
        </el-form-item>

        <el-form-item label="TopN" v-if="supportsLimit">
          <el-input-number v-model="queryForm.limit" :min="1" :max="100" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="advancedLoading" @click="queryAdvancedReport">查询</el-button>
          <el-button @click="resetAdvancedQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-alert
        v-if="advancedSummary"
        :type="queryForm.type.includes('WithAI') ? 'success' : 'info'"
        show-icon
        class="summary-alert"
      >
        <template #title>
          <strong>{{ queryForm.type.includes('WithAI') ? 'AI深度分析' : '总结' }}</strong>
        </template>
        <div style="white-space: pre-wrap; line-height: 1.8;">
          {{ advancedSummary }}
        </div>
      </el-alert>

      <el-table :data="advancedRows" v-loading="advancedLoading" size="small">
        <el-table-column
          v-for="column in advancedColumns"
          :key="column"
          :prop="column"
          :label="resolveColumnLabel(column)"
          min-width="120"
        />
      </el-table>
    </el-card>

    <el-card class="export-card">
      <template #header>
        <span>导出中心</span>
      </template>

      <div class="export-group">
        <div class="export-title">借阅统计导出</div>
        <el-space>
          <el-button :loading="exportLoading.borrowCsv" @click="downloadBorrowCsv">CSV</el-button>
          <el-button :loading="exportLoading.borrowExcel" @click="downloadBorrowExcel">Excel</el-button>
          <el-button :loading="exportLoading.borrowPdf" @click="downloadBorrowPdf">PDF</el-button>
        </el-space>
      </div>

      <div class="export-group">
        <div class="export-title">热门图书导出（Top {{ queryForm.limit }}）</div>
        <el-space>
          <el-button :loading="exportLoading.popularCsv" @click="downloadPopularCsv">CSV</el-button>
          <el-button :loading="exportLoading.popularExcel" @click="downloadPopularExcel">Excel</el-button>
          <el-button :loading="exportLoading.popularPdf" @click="downloadPopularPdf">PDF</el-button>
        </el-space>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { reportApi } from '@/api/report'

const loading = ref(false)
const advancedLoading = ref(false)
const borrowStats = ref([])
const popularBooks = ref([])
const overdueList = ref([])

const advancedRows = ref([])
const advancedColumns = ref([])
const advancedSummary = ref('')

const queryForm = reactive({
  type: 'borrowStatsReport',
  dimension: 'MONTH',
  dateRange: [],
  limit: 10
})

const reportTypeOptions = [
  { label: '借阅统计+总结', value: 'borrowStatsReport', limit: false, dimension: false, date: false },
  { label: '借阅统计+AI分析', value: 'borrowStatsReportWithAI', limit: false, dimension: false, date: false },
  { label: '热门图书+总结', value: 'popularBooksReport', limit: true, dimension: false, date: false },
  { label: '热门图书+AI分析', value: 'popularBooksReportWithAI', limit: true, dimension: false, date: false },
  { label: '逾期分析+总结', value: 'overdueAnalysisReport', limit: false, dimension: false, date: false },
  { label: '逾期分析+AI分析', value: 'overdueAnalysisReportWithAI', limit: false, dimension: false, date: false },
  { label: '图书借阅统计', value: 'bookBorrowStats', limit: false, dimension: true, date: true },
  { label: '用户借阅统计', value: 'userBorrowStats', limit: false, dimension: true, date: true },
  { label: '罚款统计', value: 'fineStats', limit: false, dimension: true, date: true },
  { label: '评论统计', value: 'commentStats', limit: false, dimension: true, date: true },
  { label: '预约统计', value: 'reserveStats', limit: false, dimension: true, date: true },
  { label: '用户活跃度统计', value: 'userActivityStats', limit: false, dimension: true, date: true }
]

const exportLoading = reactive({
  borrowCsv: false,
  borrowExcel: false,
  borrowPdf: false,
  popularCsv: false,
  popularExcel: false,
  popularPdf: false
})

const currentTypeConfig = computed(
  () => reportTypeOptions.find((item) => item.value === queryForm.type) || reportTypeOptions[0]
)
const supportsLimit = computed(() => currentTypeConfig.value.limit)
const supportsDimension = computed(() => currentTypeConfig.value.dimension)
const supportsDateRange = computed(() => currentTypeConfig.value.date)

const fetchOverview = async () => {
  loading.value = true
  try {
    borrowStats.value = await reportApi.borrowStats()
    popularBooks.value = await reportApi.popularBooks(10)
    overdueList.value = await reportApi.overdueAnalysis()
  } catch {
    ElMessage.error('基础报表加载失败')
  } finally {
    loading.value = false
  }
}

const buildStatsParams = () => {
  const [startDate, endDate] = queryForm.dateRange || []
  return {
    dimension: queryForm.dimension,
    startDate,
    endDate
  }
}

const resolveAdvancedRows = (result) => {
  if (!result) return []
  if (Array.isArray(result)) return result
  if (Array.isArray(result.data)) return result.data
  return [result]
}

const queryAdvancedReport = async () => {
  advancedLoading.value = true
  try {
    const handlers = {
      borrowStatsReport: () => reportApi.borrowStatsReport(),
      borrowStatsReportWithAI: () => reportApi.borrowStatsReportWithAI(),
      popularBooksReport: () => reportApi.popularBooksReport(queryForm.limit),
      popularBooksReportWithAI: () => reportApi.popularBooksReportWithAI(queryForm.limit),
      overdueAnalysisReport: () => reportApi.overdueAnalysisReport(),
      overdueAnalysisReportWithAI: () => reportApi.overdueAnalysisReportWithAI(),
      bookBorrowStats: () => reportApi.bookBorrowStats(buildStatsParams()),
      userBorrowStats: () => reportApi.userBorrowStats(buildStatsParams()),
      fineStats: () => reportApi.fineStats(buildStatsParams()),
      commentStats: () => reportApi.commentStats(buildStatsParams()),
      reserveStats: () => reportApi.reserveStats(buildStatsParams()),
      userActivityStats: () => reportApi.userActivityStats(buildStatsParams())
    }

    const data = await handlers[queryForm.type]()
    // 设置总结和AI分析
    const isWithAI = queryForm.type.includes('WithAI')
    if (isWithAI && data?.aiAnalysis) {
      // 如果是AI分析报表，使用AI分析内容
      advancedSummary.value = data.aiAnalysis
    } else {
      // 普通报表使用summary字段
      advancedSummary.value = data?.summary || ''
    }

    // 设置数据行和列
    advancedRows.value = resolveAdvancedRows(data)
    advancedColumns.value = advancedRows.value.length ? Object.keys(advancedRows.value[0]) : []
  } catch {
    ElMessage.error('高级报表查询失败')
  } finally {
    advancedLoading.value = false
  }
}

const resetAdvancedQuery = () => {
  queryForm.type = 'borrowStatsReport'
  queryForm.dimension = 'MONTH'
  queryForm.dateRange = []
  queryForm.limit = 10
  advancedSummary.value = ''
  advancedRows.value = []
  advancedColumns.value = []
}

const handleTypeChange = () => {
  if (!supportsDimension.value) queryForm.dimension = 'MONTH'
  if (!supportsDateRange.value) queryForm.dateRange = []
  if (!supportsLimit.value) queryForm.limit = 10
}

const resolveColumnLabel = (key) => {
  const map = {
    date: '日期',
    count: '数量',
    title: '标题',
    borrow_count: '借阅次数',
    borrowCount: '借阅次数',
    category: '分类',
    userId: '用户ID',
    key: '维度',
    amount: '金额',
    month: '月份',
    activityScore: '活跃分'
  }
  return map[key] || key
}

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

const runExport = async (key, requestFn, filename) => {
  exportLoading[key] = true
  try {
    const blob = await requestFn()
    downloadBlob(blob, filename)
  } catch {
    ElMessage.error('导出失败')
  } finally {
    exportLoading[key] = false
  }
}

const downloadBorrowCsv = () => runExport('borrowCsv', () => reportApi.exportBorrowStatsCsv(), 'borrow_stats.csv')
const downloadBorrowExcel = () => runExport('borrowExcel', () => reportApi.exportBorrowStatsExcel(), 'borrow_stats.xlsx')
const downloadBorrowPdf = () => runExport('borrowPdf', () => reportApi.exportBorrowStatsPdf(), 'borrow_stats.pdf')
const downloadPopularCsv = () => runExport('popularCsv', () => reportApi.exportPopularBooksCsv(queryForm.limit), 'popular_books.csv')
const downloadPopularExcel = () => runExport('popularExcel', () => reportApi.exportPopularBooksExcel(queryForm.limit), 'popular_books.xlsx')
const downloadPopularPdf = () => runExport('popularPdf', () => reportApi.exportPopularBooksPdf(queryForm.limit), 'popular_books.pdf')

onMounted(async () => {
  await fetchOverview()
  await queryAdvancedReport()
})
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
  display: grid;
  gap: 16px;
}

.cards {
  align-items: flex-start;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.query-form {
  margin-bottom: 8px;
}

.summary-alert {
  margin-bottom: 12px;
}

.export-card {
  display: grid;
  gap: 12px;
}

.export-group {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.export-title {
  font-weight: 600;
}
</style>
