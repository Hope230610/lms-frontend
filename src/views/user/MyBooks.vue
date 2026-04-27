<template>
  <div class="my-books-container">
    <el-tabs v-model="activeTab" class="custom-tabs">
      <el-tab-pane label="当前借阅" name="current">
        <el-table :data="currentBorrows" style="width: 100%" v-loading="loading">
          <el-table-column prop="bookTitle" label="书名" min-width="150" />
          <el-table-column prop="borrowDate" label="借阅日期" width="120" />
          <el-table-column prop="dueDate" label="应还日期" width="120" />
          <el-table-column prop="statusLabel" label="状态" width="120">
            <template #default="scope">
              <el-tag :type="scope.row.statusType">{{ scope.row.statusLabel }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="scope">
              <el-button 
                size="small" 
                type="primary" 
                @click="handleRenew(scope.row)"
                :disabled="!scope.row.canRenew"
              >
                续借
              </el-button>
              <el-button 
                size="small" 
                type="success" 
                @click="handleReturn(scope.row)"
                :disabled="!scope.row.canReturn"
              >
                归还
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="借阅历史" name="history">
        <el-table :data="historyBorrows" style="width: 100%" v-loading="loading">
          <el-table-column prop="bookTitle" label="书名" min-width="150" />
          <el-table-column prop="borrowDate" label="借阅日期" width="120" />
          <el-table-column prop="returnDate" label="归还日期" width="120" />
          <el-table-column prop="statusLabel" label="状态" width="120">
            <template #default="scope">
              <el-tag type="info">{{ scope.row.statusLabel }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="罚款记录" name="fines">
        <el-table :data="fines" style="width: 100%" v-loading="loading">
          <el-table-column prop="bookName" label="书名" />
          <el-table-column prop="amount" label="金额" width="100">
            <template #default="scope">
              ¥{{ scope.row.amount }}
            </template>
          </el-table-column>
          <el-table-column prop="reason" label="原因" />
          <el-table-column prop="status" label="状态">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'PAID' ? 'success' : 'danger'">
                {{ scope.row.status === 'PAID' ? '已支付' : '未支付' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="scope">
              <el-button
                size="small"
                type="primary"
                :disabled="scope.row.status === 'PAID'"
                @click="payFine(scope.row)"
              >
                缴纳
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { borrowApi } from '@/api/borrow'
import { fineApi } from '@/api/fine'

const activeTab = ref('current')
const loading = ref(false)
const allRecords = ref([])
const currentBorrows = ref([])
const historyBorrows = ref([])
const fines = ref([])

const fetchData = async () => {
  loading.value = true
  try {
    const res = await borrowApi.getMyRecords()
    const mapped = (res || []).map(toBorrowView)
    allRecords.value = mapped
    currentBorrows.value = mapped.filter((r) => r.group === 'current')
    historyBorrows.value = mapped.filter((r) => r.group === 'history')

    const finesRes = await fineApi.getMyFines()
    fines.value = finesRes || []
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const isOverdue = (record) => {
  if (record?.status !== 0) return false
  if (!record?.returnDate) return false
  const due = new Date(record.returnDate)
  const today = new Date()
  due.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  return due < today
}

const toBorrowView = (record) => {
  const overdue = isOverdue(record)
  const dueDate = record?.returnDate || ''
  const returnDate = record?.actualReturnDate || ''

  let statusLabel = '未知'
  let statusType = 'info'

  if (record?.applyStatus === 0) {
    statusLabel = '借阅审核中'
    statusType = 'warning'
  } else if (record?.applyStatus === 2) {
    statusLabel = '已拒绝'
    statusType = 'danger'
  } else if (record?.status === 1) {
    statusLabel = '已归还'
    statusType = 'info'
  } else if (overdue) {
    statusLabel = '已逾期'
    statusType = 'danger'
  } else if (record?.renewApplyStatus === 0) {
    statusLabel = '续借审核中'
    statusType = 'warning'
  } else if (record?.status === 0) {
    statusLabel = '借阅中'
    statusType = 'primary'
  }

  const group = record?.status === 1 ? 'history' : 'current'
  const canRenew = record?.status === 0 && record?.applyStatus === 1 && !overdue && record?.renewApplyStatus == null
  const canReturn = record?.status === 0 && record?.applyStatus === 1

  return {
    ...record,
    dueDate,
    returnDate,
    statusLabel,
    statusType,
    group,
    canRenew,
    canReturn
  }
}

const handleRenew = (record) => {
  ElMessageBox.confirm('确定要续借这本书吗？续借将延长30天。', '续借确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    try {
      await borrowApi.applyRenew(record.id)
      ElMessage.success('续借申请已提交')
      fetchData()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const handleReturn = (record) => {
  ElMessageBox.confirm('确定要申请归还这本书吗？请在申请后将实体书送还图书馆。', '归还确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    try {
      await borrowApi.requestReturn(record.id)
      ElMessage.success('归还申请已提交，请尽快归还实体书')
      fetchData()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const payFine = (fine) => {
  if (!fine?.fineId) {
    ElMessage.warning('缺少罚款ID')
    return
  }
  ElMessageBox.confirm(`确定缴纳罚款 ¥${fine.amount} 吗？`, '缴纳确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await fineApi.payFine(fine.fineId)
    ElMessage.success('缴纳成功')
    fetchData()
  }).catch(() => {})
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.my-books-container {
  background: white;
  padding: 20px;
  border-radius: 8px;
  min-height: 500px;
}
</style>
