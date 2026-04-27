<template>
  <div class="page">
    <el-tabs v-model="activeTab" @tab-click="handleTab">
      <el-tab-pane label="采购预警" name="low">
        <div class="toolbar">
          <el-input-number v-model="threshold" :min="0" />
          <el-button type="primary" @click="fetchLowStock">查询</el-button>
        </div>
        <el-table :data="lowStockList" v-loading="loading" style="width: 100%">
          <el-table-column prop="bookId" label="图书ID" width="100" />
          <el-table-column prop="title" label="书名" min-width="180" />
          <el-table-column prop="author" label="作者" width="120" />
          <el-table-column prop="stock" label="库存" width="100" />
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="入库/报废" name="ops">
        <el-card>
          <el-form :model="opForm" label-width="90px" class="op-form">
            <el-form-item label="图书ID">
              <el-input v-model="opForm.bookId" />
            </el-form-item>
            <el-form-item label="数量">
              <el-input-number v-model="opForm.quantity" :min="1" />
            </el-form-item>
            <el-form-item label="原因">
              <el-input v-model="opForm.reason" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="submitting" @click="inbound">入库</el-button>
              <el-button type="danger" :loading="submitting" @click="scrap">报废</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="库存盘点" name="audit">
        <div class="toolbar">
          <el-button type="primary" @click="fetchAudit">刷新</el-button>
        </div>
        <el-table :data="auditList" v-loading="loading" style="width: 100%">
          <el-table-column prop="bookId" label="图书ID" width="100" />
          <el-table-column prop="title" label="书名" min-width="180" />
          <el-table-column prop="stock" label="库存" width="100" />
          <el-table-column prop="categoryName" label="分类" width="120" />
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="库存日志" name="logs">
        <div class="toolbar">
          <el-input v-model="logBookId" placeholder="图书ID" style="width: 200px" />
          <el-button type="primary" @click="fetchLogs">查询</el-button>
        </div>
        <el-table :data="logList" v-loading="loading" style="width: 100%">
          <el-table-column prop="inventoryLogId" label="日志ID" width="120" />
          <el-table-column prop="type" label="类型" width="120">
            <template #default="scope">
              {{ getTypeText(scope.row.type) }}
            </template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column prop="reason" label="原因" min-width="180" />
          <el-table-column prop="operatorId" label="操作人ID" width="100" />
          <el-table-column prop="createTime" label="时间" width="180" />
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { inventoryApi } from '@/api/inventory'

const activeTab = ref('low')
const loading = ref(false)
const submitting = ref(false)

const threshold = ref(10)
const lowStockList = ref([])

const auditList = ref([])

const logBookId = ref('')
const logList = ref([])

const opForm = reactive({
  bookId: '',
  quantity: 1,
  reason: ''
})

const fetchLowStock = async () => {
  loading.value = true
  try {
    const res = await inventoryApi.lowStockBooks({ threshold: threshold.value })
    lowStockList.value = res || []
  } finally {
    loading.value = false
  }
}

const inbound = async () => {
  if (!opForm.bookId) {
    ElMessage.warning('请输入图书ID')
    return
  }
  submitting.value = true
  try {
    await inventoryApi.inbound({
      bookId: opForm.bookId,
      quantity: opForm.quantity,
      reason: opForm.reason
    })
    ElMessage.success('入库成功')
  } finally {
    submitting.value = false
  }
}

const scrap = async () => {
  if (!opForm.bookId) {
    ElMessage.warning('请输入图书ID')
    return
  }
  submitting.value = true
  try {
    await inventoryApi.scrap({
      bookId: opForm.bookId,
      quantity: opForm.quantity,
      reason: opForm.reason
    })
    ElMessage.success('报废登记成功')
  } finally {
    submitting.value = false
  }
}

const fetchAudit = async () => {
  loading.value = true
  try {
    const res = await inventoryApi.auditAllStock()
    auditList.value = res || []
  } finally {
    loading.value = false
  }
}

const fetchLogs = async () => {
  if (!logBookId.value) {
    ElMessage.warning('请输入图书ID')
    return
  }
  loading.value = true
  try {
    const res = await inventoryApi.bookInventoryLogs(logBookId.value)
    logList.value = res || []
  } finally {
    loading.value = false
  }
}

const handleTab = (tab) => {
  if (tab.paneName === 'low') fetchLowStock()
  if (tab.paneName === 'audit') fetchAudit()
}

const getTypeText = (type) => {
  const map = { 1: '入库', 2: '出库', 3: '报废' }
  return map[type] || type
}

onMounted(fetchLowStock)
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.op-form {
  max-width: 520px;
}
</style>

