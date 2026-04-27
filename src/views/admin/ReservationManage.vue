<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>预约队列管理</span>
        </div>
      </template>

      <div class="toolbar">
        <el-input v-model="bookId" placeholder="输入图书ID" style="width: 200px" />
        <el-button type="primary" @click="fetchQueue">查询队列</el-button>
        <el-button type="success" :disabled="!bookId" @click="autoNotify">自动通知</el-button>
      </div>

      <el-table :data="queue" v-loading="loading" style="width: 100%">
        <el-table-column prop="reservationId" label="预约ID" width="110" />
        <el-table-column prop="username" label="用户" width="140" />
        <el-table-column prop="bookName" label="图书" min-width="180" />
        <el-table-column prop="reservationDate" label="预约时间" width="180" />
        <el-table-column prop="status" label="状态" width="120" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { reservationApi } from '@/api/reservation'

const bookId = ref('')
const loading = ref(false)
const queue = ref([])

const fetchQueue = async () => {
  if (!bookId.value) {
    ElMessage.warning('请输入图书ID')
    return
  }
  loading.value = true
  try {
    const res = await reservationApi.adminQueue(bookId.value)
    queue.value = res || []
  } finally {
    loading.value = false
  }
}

const autoNotify = async () => {
  if (!bookId.value) return
  loading.value = true
  try {
    await reservationApi.autoNotify(bookId.value)
    ElMessage.success('已触发通知')
    fetchQueue()
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 16px;
}
</style>

