<template>
  <div class="borrow-manage-container">
    <div class="toolbar">
      <el-button type="warning" :loading="batchFineLoading" @click="handleBatchComputeFine">
        批量计算逾期罚款
      </el-button>
    </div>

    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <el-tab-pane label="借阅审核" name="borrow">
        <el-table :data="borrowList" style="width: 100%" v-loading="loading">
          <el-table-column prop="username" label="申请人" />
          <el-table-column prop="bookTitle" label="申请图书" />
          <el-table-column prop="createTime" label="申请时间" />
          <el-table-column prop="waitHours" label="等待时长(小时)" />
          <el-table-column label="操作" width="200">
            <template #default="scope">
              <el-button size="small" type="success" @click="approveBorrow(scope.row)">通过</el-button>
              <el-button size="small" type="danger" @click="rejectBorrow(scope.row)">拒绝</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="续借审核" name="renew">
        <el-table :data="renewList" style="width: 100%" v-loading="loading">
          <el-table-column prop="username" label="申请人" />
          <el-table-column prop="bookTitle" label="申请图书" />
          <el-table-column prop="createTime" label="申请时间" />
          <el-table-column label="操作" width="200">
            <template #default="scope">
              <el-button size="small" type="success" @click="approveRenew(scope.row)">通过</el-button>
              <el-button size="small" type="danger" @click="rejectRenew(scope.row)">拒绝</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="归还确认" name="return">
        <div class="return-input">
           <el-input v-model="returnRecordId" placeholder="输入借阅记录ID" style="width: 200px; margin-right: 10px;" />
           <el-button type="primary" @click="openReturnDialog(returnRecordId)">确认归还</el-button>
           <div style="margin-top: 10px; color: #666; font-size: 12px;">注：实际场景通常通过扫描图书条码查找记录</div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- Return Confirm Dialog -->
    <el-dialog v-model="returnDialogVisible" title="确认归还" width="500px">
      <el-form :model="returnForm" label-width="100px">
        <el-form-item label="是否有损坏">
          <el-switch v-model="returnForm.damage" />
        </el-form-item>
        <el-form-item label="损坏描述" v-if="returnForm.damage">
          <el-input v-model="returnForm.damageDescription" type="textarea" />
        </el-form-item>
        <el-form-item label="损坏罚款" v-if="returnForm.damage">
          <el-input-number v-model="returnForm.damageFine" :min="0" :precision="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="returnDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleConfirmReturn">确认入库</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/admin'

const activeTab = ref('borrow')
const loading = ref(false)
const borrowList = ref([])
const renewList = ref([])
const returnRecordId = ref('')
const returnDialogVisible = ref(false)
const currentRecordId = ref('')
const batchFineLoading = ref(false)

const returnForm = reactive({
  damage: false,
  damageDescription: '',
  damageFine: 0.0
})

const fetchBorrows = async () => {
  loading.value = true
  try {
    const res = await adminApi.getPendingBorrows()
    borrowList.value = res || []
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const fetchRenews = async () => {
  loading.value = true
  try {
    const res = await adminApi.getPendingRenews()
    renewList.value = res || []
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const handleTabClick = (tab) => {
  if (tab.paneName === 'borrow') {
    fetchBorrows()
  } else if (tab.paneName === 'renew') {
    fetchRenews()
  }
}

const approveBorrow = async (row) => {
  try {
    await adminApi.approveApply(row.id)
    ElMessage.success('已批准借阅')
    fetchBorrows()
  } catch (error) {
    console.error(error)
  }
}

const rejectBorrow = async (row) => {
  ElMessageBox.prompt('请输入拒绝原因', '拒绝申请', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).then(async ({ value }) => {
    try {
      // API might support reason, or we just call reject
      await adminApi.rejectApply(row.id)
      ElMessage.info('已拒绝申请')
      fetchBorrows()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const approveRenew = async (row) => {
  try {
    await adminApi.approveRenew(row.id)
    ElMessage.success('已批准续借')
    fetchRenews()
  } catch (error) {
    console.error(error)
  }
}

const rejectRenew = async (row) => {
  try {
    await adminApi.rejectRenew(row.id)
    ElMessage.info('已拒绝续借')
    fetchRenews()
  } catch (error) {
    console.error(error)
  }
}

const handleBatchComputeFine = async () => {
  batchFineLoading.value = true
  try {
    const res = await adminApi.computeOverdueFines(1.0)
    ElMessage.success(typeof res === 'string' ? res : '批量计算完成')
    if (activeTab.value === 'borrow') {
      await fetchBorrows()
    } else if (activeTab.value === 'renew') {
      await fetchRenews()
    }
  } catch (error) {
    console.error(error)
    ElMessage.error('批量计算逾期罚款失败')
  } finally {
    batchFineLoading.value = false
  }
}

const openReturnDialog = (recordId) => {
  if (!recordId) {
    ElMessage.warning('请输入记录ID')
    return
  }
  currentRecordId.value = recordId
  returnForm.damage = false
  returnForm.damageDescription = ''
  returnForm.damageFine = 0.0
  returnDialogVisible.value = true
}

const handleConfirmReturn = async () => {
  try {
    await adminApi.confirmReturn(currentRecordId.value, returnForm)
    ElMessage.success('归还确认成功')
    returnDialogVisible.value = false
    returnRecordId.value = ''
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  fetchBorrows()
})
</script>

<style scoped>
.borrow-manage-container {
  background: white;
  padding: 20px;
  border-radius: 8px;
}

.return-input {
  padding: 20px;
  text-align: center;
}
</style>
