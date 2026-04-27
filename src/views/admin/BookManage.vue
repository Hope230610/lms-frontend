<template>
  <div class="book-manage-container">
    <div class="toolbar">
      <el-input
        v-model="queryParams.keyword"
        placeholder="搜索书名、作者或ISBN"
        class="search-input"
        clearable
        @clear="fetchBooks"
        @keyup.enter="fetchBooks"
      >
        <template #append>
          <el-button :icon="Search" @click="fetchBooks" />
        </template>
      </el-input>
      
      <el-button type="primary" @click="openDialog('add')">新增图书</el-button>
      <el-button type="success" @click="openImportDialog">导入图书</el-button>
    </div>
    
    <el-table :data="books" style="width: 100%" v-loading="loading">
      <el-table-column prop="isbn" label="ISBN" width="140" />
      <el-table-column prop="title" label="书名" min-width="150" />
      <el-table-column prop="author" label="作者" width="120" />
      <el-table-column prop="categoryName" label="分类" width="100" />
      <el-table-column label="总库存" width="80">
        <template #default="scope">
          {{ getTotalCopies(scope.row) }}
        </template>
      </el-table-column>
      <el-table-column label="在馆" width="80">
        <template #default="scope">
          {{ getAvailableCopies(scope.row) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="scope">
          <el-button size="small" @click="openDialog('edit', scope.row)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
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

    <!-- Book Dialog -->
    <el-dialog :title="dialogType === 'add' ? '新增图书' : '编辑图书'" v-model="dialogVisible" width="600px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="书名" prop="title">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" />
        </el-form-item>
        <el-form-item label="ISBN" prop="isbn">
          <el-input v-model="form.isbn" :disabled="dialogType === 'edit'" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="选择分类">
            <el-option
              v-for="item in categoryOptions"
              :key="item.categoryId"
              :label="item.displayName"
              :value="item.categoryId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="出版社" prop="publisher">
          <el-input v-model="form.publisher" />
        </el-form-item>
        <el-form-item label="出版日期" prop="publicationDate">
          <el-date-picker v-model="form.publicationDate" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="库存数量" prop="stock" v-if="dialogType === 'add'">
          <el-input-number v-model="form.stock" :min="1" />
        </el-form-item>
        <el-form-item label="简介" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="封面URL" prop="cover">
          <el-input v-model="form.cover" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确认</el-button>
        </span>
      </template>
    </el-dialog>

    <el-dialog
      v-model="importDialogVisible"
      title="导入图书"
      width="680px"
      @close="resetImportState"
    >
      <el-tabs v-model="importTab">
        <el-tab-pane label="JSON 导入" name="json">
          <el-alert
            title="请输入图书数组 JSON，每个元素应符合新增图书接口字段"
            type="info"
            show-icon
            :closable="false"
            class="import-alert"
          />
          <el-input
            v-model="importJson"
            type="textarea"
            :rows="12"
            placeholder='例如：[{"title":"书名","author":"作者","isbn":"978...","categoryId":1}]'
          />
        </el-tab-pane>

        <el-tab-pane label="CSV 导入" name="csv">
          <el-alert
            title="请选择 CSV 文件进行导入，文件字段需与后端模板保持一致"
            type="info"
            show-icon
            :closable="false"
            class="import-alert"
          />
          <el-upload
            class="import-upload"
            :auto-upload="false"
            :limit="1"
            accept=".csv,text/csv"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
          >
            <el-button type="primary" plain>选择 CSV 文件</el-button>
            <template #tip>
              <div class="el-upload__tip">仅支持 .csv 文件，单次只允许选择 1 个文件</div>
            </template>
          </el-upload>
        </el-tab-pane>
      </el-tabs>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="importDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="importing"
            @click="importTab === 'json' ? handleBatchImport() : handleCsvImport()"
          >
            {{ importTab === 'json' ? '开始 JSON 导入' : '开始 CSV 导入' }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { bookApi } from '@/api/book'
import { categoryApi } from '@/api/category'


const loading = ref(false)
const books = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const categoryTree = ref([])
const categoryOptions = ref([])
const dialogType = ref('add')
const formRef = ref(null)

const importDialogVisible = ref(false)
const importTab = ref('json')
const importJson = ref('')
const importing = ref(false)
const selectedFile = ref(null)

const queryParams = reactive({
  page: 1,
  size: 10,
  keyword: '',
  categoryId: ''
})

const form = reactive({
  id: '',
  title: '',
  author: '',
  isbn: '',
  categoryId: '',
  publisher: '',
  publicationDate: '',
  stock: 1,
  description: '',
  cover: ''
})

const rules = {
  title: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  isbn: [{ required: true, message: '请输入ISBN', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }]
}

const buildCategoryOptions = (list, acc = [], level = 1) => {
  list.forEach((item) => {
    const currentLevel = item?.level ?? level
    const prefix = '　'.repeat(Math.max(0, currentLevel - 1))
    acc.push({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      displayName: `${prefix}${item.categoryName}`,
      level: currentLevel
    })
    if (item?.children?.length) {
      buildCategoryOptions(item.children, acc, currentLevel + 1)
    }
  })
  return acc
}

const fetchCategories = async () => {
  try {
    const res = await categoryApi.getAllCategories()
    categoryOptions.value = buildCategoryOptions(res || [])
  } catch (error) {
    console.error(error)
  }
}

const fetchBooks = async () => {
  loading.value = true
  try {
    const res = await bookApi.advancedQueryBooks(queryParams)
    books.value = res?.records || []
    total.value = res?.total || 0
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const handleSizeChange = (val) => {
  queryParams.size = val
  fetchBooks()
}

const handleCurrentChange = (val) => {
  queryParams.page = val
  fetchBooks()
}

const openDialog = (type, row = null) => {
  dialogType.value = type
  dialogVisible.value = true
  
  if (type === 'add') {
    Object.keys(form).forEach(key => form[key] = '')
    form.stock = 1
  } else {
    Object.assign(form, row)
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (dialogType.value === 'add') {
          await bookApi.addBook(form)
          ElMessage.success('图书添加成功')
        } else {
          await bookApi.modifyBook(form.id, form)
          ElMessage.success('图书修改成功')
        }
        dialogVisible.value = false
        fetchBooks()
      } catch (error) {
        console.error(error)
      }
    }
  })
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除图书 "${row.title}" 吗？此操作将报废所有副本。`,
    '删除警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      await bookApi.deleteBook(row.id)
      ElMessage.success('图书已删除')
      fetchBooks()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const getAvailableCopies = (book) => {
  return book?.availableCopies ?? book?.available ?? 0
}

const getTotalCopies = (book) => {
  return book?.totalCopies ?? book?.quantity ?? book?.stock ?? 0
}

const openImportDialog = () => {
  importDialogVisible.value = true
  importTab.value = 'json'
  importJson.value = ''
  selectedFile.value = null
}

const resetImportState = () => {
  importTab.value = 'json'
  importJson.value = ''
  selectedFile.value = null
}

const handleBatchImport = async () => {
  if (!importJson.value) {
    ElMessage.warning('请输入JSON内容')
    return
  }
  let data
  try {
    data = JSON.parse(importJson.value)
    if (!Array.isArray(data)) {
      ElMessage.error('JSON必须是数组格式')
      return
    }
  } catch (e) {
    ElMessage.error('JSON格式错误')
    return
  }

  importing.value = true
  try {
    await bookApi.batchAddBooks(data)
    ElMessage.success(`成功导入 ${data.length} 本图书`)
    importDialogVisible.value = false
    fetchBooks()
  } catch (error) {
    console.error(error)
    ElMessage.error('批量导入失败')
  } finally {
    importing.value = false
  }
}

const handleFileChange = (uploadFile) => {
  selectedFile.value = uploadFile.raw
}

const handleFileRemove = () => {
  selectedFile.value = null
}

const handleCsvImport = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请选择CSV文件')
    return
  }
  
  importing.value = true
  try {
    await bookApi.importBooksCsv(selectedFile.value)
    ElMessage.success('CSV导入成功')
    importDialogVisible.value = false
    fetchBooks()
  } catch (error) {
    console.error(error)
    ElMessage.error('CSV导入失败')
  } finally {
    importing.value = false
  }
}

onMounted(() => {
  fetchBooks()
  fetchCategories()
})
</script>

<style scoped>
.book-manage-container {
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

.import-alert {
  margin-bottom: 12px;
}

.import-upload {
  padding: 12px 0;
}
</style>
