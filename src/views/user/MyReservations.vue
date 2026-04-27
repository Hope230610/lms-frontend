<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>我的预约</span>
          <el-button @click="fetchList">刷新</el-button>
        </div>
      </template>

      <el-table :data="list" v-loading="loading" style="width: 100%">
        <el-table-column prop="bookName" label="图书" min-width="180" />
        <el-table-column prop="reservationDate" label="预约时间" width="180" />
        <el-table-column prop="status" label="状态" width="140">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="scope">
            <el-button
              size="small"
              type="danger"
              :disabled="!canCancel(scope.row)"
              @click="cancel(scope.row)"
            >
              取消
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { reservationApi } from '@/api/reservation'

const loading = ref(false)
const list = ref([])

const fetchList = async () => {
  loading.value = true
  try {
    const res = await reservationApi.getMyReservations()
    list.value = res || []
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const canCancel = (row) => {
  return ['PENDING', 'NOTIFIED'].includes(row?.status)
}

const cancel = (row) => {
  if (!row?.reservationId) {
    ElMessage.warning('缺少预约ID，无法取消')
    return
  }
  ElMessageBox.confirm('确定要取消该预约吗？', '取消确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await reservationApi.cancelReservation(row.reservationId)
    ElMessage.success('已取消预约')
    fetchList()
  }).catch(() => {})
}

const getStatusType = (status) => {
  const map = {
    PENDING: 'warning',
    NOTIFIED: 'success',
    COMPLETED: 'info',
    CANCELLED: 'info'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    PENDING: '排队中',
    NOTIFIED: '已通知取书',
    COMPLETED: '已完成',
    CANCELLED: '已取消'
  }
  return map[status] || status
}

onMounted(fetchList)
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>

