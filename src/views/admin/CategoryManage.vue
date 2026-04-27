<template>
  <div class="page">
    <el-card>
      <template #header>
        <div class="header">
          <span>分类管理</span>
          <div class="actions">
            <el-button type="primary" :disabled="!isAdmin" @click="openAddDialog(null)">新增一级分类</el-button>
            <el-button @click="fetchTree">刷新</el-button>
          </div>
        </div>
      </template>

      <el-row :gutter="16">
        <el-col :span="10">
          <el-tree
            :data="treeData"
            node-key="categoryId"
            :props="{ label: 'categoryName', children: 'children' }"
            default-expand-all
            highlight-current
            @current-change="handleSelect"
          />
        </el-col>
        <el-col :span="14">
          <el-empty v-if="!selected" description="请选择左侧分类" />
          <el-descriptions v-else :column="1" border>
            <el-descriptions-item label="ID">{{ selected.categoryId }}</el-descriptions-item>
            <el-descriptions-item label="名称">{{ selected.categoryName }}</el-descriptions-item>
            <el-descriptions-item label="父级ID">{{ selected.parentId ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="层级">{{ selected.level ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="路径">{{ selected.path ?? '-' }}</el-descriptions-item>
          </el-descriptions>

          <div v-if="selected" class="detail-actions">
            <el-button type="primary" :disabled="!isAdmin" @click="openAddDialog(selected)">新增子分类</el-button>
            <el-button :disabled="!isAdmin" @click="openEditDialog(selected)">编辑</el-button>
            <el-button type="danger" :disabled="!isAdmin" @click="deleteSelected">删除</el-button>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.mode === 'add' ? '新增分类' : '编辑分类'" width="480px">
      <el-form :model="dialog.form" label-width="90px">
        <el-form-item label="名称">
          <el-input v-model="dialog.form.categoryName" maxlength="50" />
        </el-form-item>
        <el-form-item label="父级ID" v-if="dialog.mode === 'add'">
          <el-input v-model="dialog.form.parentId" disabled />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="dialog.submitting" @click="submitDialog">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { categoryApi } from '@/api/category'
import { useUserStore } from '@/store/user'

const loading = ref(false)
const treeData = ref([])
const selected = ref(null)
const userStore = useUserStore()
const isAdmin = computed(() => userStore.role === 'ADMIN')

const dialog = reactive({
  visible: false,
  mode: 'add',
  submitting: false,
  form: {
    categoryId: null,
    categoryName: '',
    parentId: null
  }
})

const fetchTree = async () => {
  loading.value = true
  try {
    const res = await categoryApi.getAllCategories()
    treeData.value = res || []
  } finally {
    loading.value = false
  }
}

const handleSelect = (node) => {
  selected.value = node || null
}

const openAddDialog = (parent) => {
  dialog.mode = 'add'
  dialog.form = {
    categoryId: null,
    categoryName: '',
    parentId: parent?.categoryId ?? null
  }
  dialog.visible = true
}

const openEditDialog = (node) => {
  dialog.mode = 'edit'
  dialog.form = {
    categoryId: node.categoryId,
    categoryName: node.categoryName,
    parentId: node.parentId ?? null
  }
  dialog.visible = true
}

const submitDialog = async () => {
  if (!dialog.form.categoryName?.trim()) {
    ElMessage.warning('请输入分类名称')
    return
  }
  if (!isAdmin.value) {
    ElMessage.error('仅管理员可操作')
    return
  }
  dialog.submitting = true
  try {
    if (dialog.mode === 'add') {
      await categoryApi.addCategory({
        categoryName: dialog.form.categoryName,
        parentId: dialog.form.parentId
      })
      ElMessage.success('添加成功')
    } else {
      await categoryApi.modifyCategory({
        categoryId: dialog.form.categoryId,
        categoryName: dialog.form.categoryName,
        parentId: dialog.form.parentId
      })
      ElMessage.success('修改成功')
    }
    dialog.visible = false
    fetchTree()
  } catch (e) {
    console.error(e)
  } finally {
    dialog.submitting = false
  }
}

const deleteSelected = () => {
  if (!selected.value?.categoryId) return
  if (!isAdmin.value) {
    ElMessage.error('仅管理员可操作')
    return
  }
  ElMessageBox.confirm('确定删除该分类吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await categoryApi.deleteCategory(selected.value.categoryId)
    ElMessage.success('删除成功')
    selected.value = null
    fetchTree()
  }).catch(() => {})
}

onMounted(fetchTree)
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
.detail-actions {
  margin-top: 16px;
  display: flex;
  gap: 10px;
}
.actions {
  display: flex;
  gap: 10px;
}
</style>
