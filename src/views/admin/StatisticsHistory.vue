<template>
  <div class="page">
    <el-card class="search-card">
      <template #header>
        <div class="card-header">
          <span>统计历史查询</span>
          <el-button type="primary" size="small" @click="handleExecute">手动执行统计</el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="query-form">
        <el-form-item label="统计类型">
          <el-select v-model="queryForm.statType" style="width: 150px">
            <el-option label="全部" value="" />
            <el-option label="每日统计" value="DAILY" />
            <el-option label="每周统计" value="WEEKLY" />
            <el-option label="每月统计" value="MONTHLY" />
          </el-select>
        </el-form-item>

        <el-form-item label="统计日期范围">
          <el-date-picker
            v-model="queryForm.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            range-separator="至"
            style="width: 240px"
          />
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="queryForm.status" style="width: 120px">
            <el-option label="全部" value="" />
            <el-option label="成功" value="SUCCESS" />
            <el-option label="失败" value="FAILED" />
            <el-option label="运行中" value="RUNNING" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="data-card">
      <template #header>
        <div class="card-header">
          <span>统计结果列表</span>
          <el-space>
            <el-button size="small" @click="handleRefresh">刷新</el-button>
            <el-button size="small" type="danger" :disabled="!selectedRows.length" @click="handleDelete">
              批量删除
            </el-button>
          </el-space>
        </div>
      </template>

      <el-table
        :data="tableData"
        v-loading="loading"
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="ID" width="80" sortable />
        <el-table-column prop="statType" label="统计类型" width="110">
          <template #default="{ row }">
            <el-tag :type="getStatTypeTag(row.statType)">{{ getStatTypeName(row.statType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="statDate" label="统计日期" width="120" sortable />
        <el-table-column prop="summary" label="统计摘要" min-width="220" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTag(row.status)">{{ getStatusName(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdTime" label="创建时间" width="180" sortable />
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button size="small" @click="handleViewDetail(row)">详情</el-button>
            <el-button size="small" type="danger" @click="handleDeleteSingle(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-if="pagination.total > 0"
        v-model:page-size="pagination.pageSize"
        v-model:current-page="pagination.currentPage"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 16px"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </el-card>

    <el-dialog v-model="detailVisible" title="统计详情" width="80%" @closed="handleDialogClosed">
      <template #header>
        <div class="dialog-header">
          <span>{{ currentDetail.statType || '-' }} - {{ currentDetail.statDate || '-' }}</span>
          <el-tag :type="getStatTypeTag(currentDetail.statType)">{{ getStatTypeName(currentDetail.statType) }}</el-tag>
        </div>
      </template>

      <el-alert
        v-if="currentDetail.summary"
        :title="currentDetail.summary"
        type="info"
        show-icon
        class="summary-alert"
      />

      <div v-if="statData" class="stat-content">
        <el-collapse v-model="activeNames" accordion>
          <el-collapse-item title="借阅统计" name="borrowStats">
            <el-table :data="statData.borrowStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.borrowStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="用户借阅统计" name="userStats">
            <el-table :data="statData.userStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.userStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="罚款统计" name="fineStats">
            <el-table :data="statData.fineStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.fineStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="预约统计" name="reserveStats">
            <el-table :data="statData.reserveStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.reserveStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="评论统计" name="commentStats">
            <el-table :data="statData.commentStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.commentStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="用户活跃度统计" name="activityStats">
            <el-table :data="statData.activityStats?.data || []" size="small">
              <el-table-column v-for="col in getColumns(statData.activityStats?.data)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="热门图书" name="popularBooks">
            <el-table :data="statData.popularBooks || []" size="small">
              <el-table-column v-for="col in getColumns(statData.popularBooks)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>

          <el-collapse-item title="逾期记录" name="overdueRecords">
            <el-table :data="statData.overdueRecords || []" size="small">
              <el-table-column v-for="col in getColumns(statData.overdueRecords)" :key="col" :prop="col" :label="resolveColumnLabel(col)" />
            </el-table>
          </el-collapse-item>
        </el-collapse>
      </div>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="executeVisible" title="手动执行统计" width="500px">
      <el-form :model="executeForm" label-width="100px">
        <el-form-item label="统计类型">
          <el-radio-group v-model="executeForm.statType">
            <el-radio value="DAILY">每日统计</el-radio>
            <el-radio value="WEEKLY">每周统计</el-radio>
            <el-radio value="MONTHLY">每月统计</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item>
          <el-alert title="手动执行统计会覆盖当天已有的同类型统计结果" type="warning" show-icon />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="executeVisible = false">取消</el-button>
        <el-button type="primary" :loading="executeLoading" @click="handleConfirmExecute">执行统计</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { statisticsApi } from '@/api/statistics'

const loading = ref(false)
const executeLoading = ref(false)
const tableData = ref([])
const selectedRows = ref([])
const detailVisible = ref(false)
const executeVisible = ref(false)
const statData = ref(null)
const activeNames = ref(['borrowStats'])
const currentDetail = ref({})

const queryForm = reactive({
  statType: '',
  dateRange: [],
  status: ''
})

const pagination = reactive({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

const executeForm = reactive({
  statType: 'DAILY'
})

const getStatTypeTag = (type) => {
  const map = {
    DAILY: 'primary',
    WEEKLY: 'success',
    MONTHLY: 'warning'
  }
  return map[type] || 'info'
}

const getStatTypeName = (type) => {
  const map = {
    DAILY: '每日统计',
    WEEKLY: '每周统计',
    MONTHLY: '每月统计'
  }
  return map[type] || type || '-'
}

const getStatusTag = (status) => {
  const map = {
    SUCCESS: 'success',
    FAILED: 'danger',
    RUNNING: 'warning'
  }
  return map[status] || 'info'
}

const getStatusName = (status) => {
  const map = {
    SUCCESS: '成功',
    FAILED: '失败',
    RUNNING: '运行中'
  }
  return map[status] || status || '-'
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
    activityScore: '活跃度'
  }
  return map[key] || key
}

const getColumns = (data) => {
  if (!Array.isArray(data) || data.length === 0) {
    return []
  }
  return Object.keys(data[0] || {})
}

const parseStatData = (raw) => {
  if (!raw) {
    return null
  }
  if (typeof raw === 'object') {
    return raw
  }
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const fetchData = async () => {
  loading.value = true
  try {
    const params = {
      statType: queryForm.statType,
      status: queryForm.status,
      pageNum: pagination.currentPage,
      pageSize: pagination.pageSize
    }
    if (queryForm.dateRange?.length === 2) {
      params.startDate = queryForm.dateRange[0]
      params.endDate = queryForm.dateRange[1]
    }

    const data = await statisticsApi.getHistory(params)
    tableData.value = data?.list || []
    pagination.total = data?.total || 0
  } catch {
    ElMessage.error('获取统计历史失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = async () => {
  pagination.currentPage = 1
  await fetchData()
}

const handleReset = async () => {
  queryForm.statType = ''
  queryForm.dateRange = []
  queryForm.status = ''
  pagination.currentPage = 1
  selectedRows.value = []
  await fetchData()
}

const handleRefresh = async () => {
  selectedRows.value = []
  await fetchData()
}

const handleExecute = () => {
  executeForm.statType = 'DAILY'
  executeVisible.value = true
}

const handleConfirmExecute = async () => {
  executeLoading.value = true
  try {
    await statisticsApi.executeTask(executeForm.statType)
    ElMessage.success('统计任务已触发')
    executeVisible.value = false
    await fetchData()
  } catch {
    ElMessage.error('执行统计失败')
  } finally {
    executeLoading.value = false
  }
}

const handleViewDetail = async (row) => {
  try {
    const detail = await statisticsApi.getDetail(row.id)
    currentDetail.value = detail || {}
    statData.value = parseStatData(detail?.statData)
    activeNames.value = ['borrowStats']
    detailVisible.value = true
  } catch (error) {
    console.error('获取统计详情失败:', error)
    ElMessage.error('获取统计详情失败')
  }
}

const handleDeleteSingle = async (row) => {
  try {
    await ElMessageBox.confirm(`确定要删除统计记录 ${row.id} 吗？`, '删除确认', {
      type: 'warning'
    })
    await statisticsApi.deleteStatistics(row.id)
    ElMessage.success('删除成功')
    await fetchData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleDelete = async () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请选择要删除的记录')
    return
  }

  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedRows.value.length} 条记录吗？`, '删除确认', {
      type: 'warning'
    })

    await Promise.all(selectedRows.value.map((item) => statisticsApi.deleteStatistics(item.id)))
    ElMessage.success('批量删除成功')
    selectedRows.value = []
    await fetchData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleSelectionChange = (rows) => {
  selectedRows.value = [...rows]
}

const handleSizeChange = async (size) => {
  pagination.pageSize = size
  await fetchData()
}

const handleCurrentChange = async (current) => {
  pagination.currentPage = current
  await fetchData()
}

const handleDialogClosed = () => {
  currentDetail.value = {}
  statData.value = null
}

onMounted(() => {
  fetchData()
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

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.query-form {
  margin-bottom: 8px;
}

.dialog-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-content {
  margin-top: 16px;
}

.summary-alert {
  margin-bottom: 16px;
}
</style>
