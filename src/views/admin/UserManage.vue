<template>
  <div class="user-manage-container">
    <div class="toolbar">
      <el-input
        v-model="queryParams.keyword"
        placeholder="搜索用户名或邮箱"
        class="search-input"
        clearable
        @clear="fetchUsers"
        @keyup.enter="fetchUsers"
      >
        <template #append>
          <el-button :icon="Search" @click="fetchUsers" />
        </template>
      </el-input>
      
      <el-button type="primary" @click="showBatchAddDialog = true">批量添加用户</el-button>
    </div>
    
    <el-table :data="users" style="width: 100%" v-loading="loading">
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="email" label="邮箱" />
      <el-table-column prop="role" label="角色" />
      <el-table-column prop="status" label="状态">
        <template #default="scope">
          <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="注册时间" />
      <el-table-column label="操作" width="250">
        <template #default="scope">
          <el-button 
            size="small" 
            :type="scope.row.status === 0 ? 'warning' : 'success'"
            :loading="!!togglingUsers[scope.row.username]"
            :disabled="loading || !!togglingUsers[scope.row.username]"
            @click="handleToggleStatus(scope.row)"
            v-if="scope.row.status !== 2"
          >
            {{ scope.row.status === 0 ? '冻结' : '解冻' }}
          </el-button>
          <el-button 
            size="small" 
            type="danger" 
            @click="handleDelete(scope.row)"
            v-if="scope.row.status !== 2"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    
    <div class="pagination">
      <el-pagination
        v-model:current-page="queryParams.page"
        v-model:page-size="queryParams.size"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- Batch Add Dialog -->
    <el-dialog v-model="showBatchAddDialog" title="批量添加用户" width="500px">
      <el-form :model="batchForm" label-width="80px">
        <el-form-item label="用户列表">
          <el-input 
            v-model="batchForm.userList" 
            type="textarea" 
            :rows="6" 
            placeholder="每行一个用户，格式：username name (空格分隔)" 
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showBatchAddDialog = false">取消</el-button>
          <el-button type="primary" @click="handleBatchAdd">确认添加</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/admin'

const loading = ref(false)
const users = ref([])
const total = ref(0)
const showBatchAddDialog = ref(false)
const togglingUsers = reactive({})

const queryParams = reactive({
  page: 1,
  size: 10,
  keyword: '',
  status: null
})

const batchForm = reactive({
  userList: ''
})

const fetchUsers = async ({ silent = false } = {}) => {
  if (!silent) loading.value = true
  try {
    const res = await adminApi.getUserList(queryParams)
    // Adjust based on API response structure
    if (res.records) {
        users.value = res.records
        total.value = res.total
    } else {
        users.value = res.list || []
        total.value = res.total || 0
    }
  } catch (error) {
    console.error(error)
  } finally {
    if (!silent) loading.value = false
  }
}

const handleSizeChange = (val) => {
  queryParams.size = val
  fetchUsers()
}

const handleCurrentChange = (val) => {
  queryParams.page = val
  fetchUsers()
}

const handleToggleStatus = async (user) => {
  if (togglingUsers[user.username]) return
  const targetStatus = user.status === 0 ? 1 : 0
  
  try {
    togglingUsers[user.username] = true
    await adminApi.modifyUserStatus({
      username: user.username,
      status: targetStatus
    })
    user.status = targetStatus
    ElMessage.success('状态修改成功')
    fetchUsers({ silent: true })
  } catch (error) {
    console.error(error)
  } finally {
    togglingUsers[user.username] = false
  }
}

const handleDelete = (user) => {
  ElMessageBox.confirm(
    `确定要删除用户 ${user.username} 吗？`,
    '删除警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      await adminApi.deleteUser(user.username)
      ElMessage.success('用户删除成功')
      fetchUsers()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const handleBatchAdd = async () => {
  if (!batchForm.userList.trim()) {
    ElMessage.warning('请输入用户列表')
    return
  }
  
  try {
    await adminApi.batchAddUser(batchForm)
    ElMessage.success('批量添加任务已提交')
    showBatchAddDialog.value = false
    batchForm.userList = ''
    fetchUsers()
  } catch (error) {
    console.error(error)
  }
}

const getStatusType = (status) => {
  const map = {
    0: 'success',
    1: 'warning',
    2: 'danger'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    0: '正常',
    1: '已冻结',
    2: '已注销'
  }
  return map[status] || status
}

onMounted(() => {
  fetchUsers()
})
</script>

<style scoped>
.user-manage-container {
  background: white;
  padding: 20px;
  border-radius: 8px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
}

.search-input {
  width: 300px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
