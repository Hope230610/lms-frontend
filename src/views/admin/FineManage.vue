<template>
  <div class="page">
    <el-row :gutter="16">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="header">
              <span>罚款统计</span>
              <el-button @click="fetchStats">刷新</el-button>
            </div>
          </template>
          <el-descriptions :column="1" border v-loading="loading">
            <el-descriptions-item label="总罚款数">{{ stats.totalCount ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="未缴数">{{ stats.unpaidCount ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="已缴数">{{ stats.paidCount ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="未缴总额">{{ stats.unpaidAmount ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="已缴总额">{{ stats.paidAmount ?? '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card>
          <template #header>
            <span>减免罚款</span>
          </template>
          <el-form :model="reduceForm" label-width="90px" class="form">
            <el-form-item label="罚款ID">
              <el-input v-model="reduceForm.fineId" />
            </el-form-item>
            <el-form-item label="减免金额">
              <el-input v-model="reduceForm.reduceAmount" placeholder="例如 10.00" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="submitting" @click="reduce">提交</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { fineApi } from '@/api/fine'

const loading = ref(false)
const submitting = ref(false)
const stats = reactive({})

const reduceForm = reactive({
  fineId: '',
  reduceAmount: ''
})

const fetchStats = async () => {
  loading.value = true
  try {
    const res = await fineApi.adminFineStats()
    Object.assign(stats, res || {})
  } finally {
    loading.value = false
  }
}

const reduce = async () => {
  if (!reduceForm.fineId) {
    ElMessage.warning('请输入罚款ID')
    return
  }
  const amount = Number(reduceForm.reduceAmount)
  if (!Number.isFinite(amount) || amount <= 0) {
    ElMessage.warning('请输入正确的减免金额')
    return
  }
  submitting.value = true
  try {
    await fineApi.adminReduceFine(reduceForm.fineId, reduceForm.reduceAmount)
    ElMessage.success('减免成功')
    reduceForm.fineId = ''
    reduceForm.reduceAmount = ''
    fetchStats()
  } finally {
    submitting.value = false
  }
}

onMounted(fetchStats)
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
.form {
  max-width: 420px;
}
</style>

