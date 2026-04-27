<template>
  <div class="book-list-container">
    <div class="search-bar">
      <el-input
        v-model="queryParams.keyword"
        placeholder="搜索书名、作者或ISBN"
        class="search-input"
        clearable
        @clear="handleSearch"
        @keyup.enter="handleSearch"
      >
        <template #append>
          <el-button :icon="Search" @click="handleSearch" />
        </template>
      </el-input>
      
      <el-select v-model="queryParams.categoryId" placeholder="全部分类" clearable @change="handleSearch" style="width: 150px; margin-left: 10px;">
        <el-option v-for="cat in categories" :key="cat.categoryId" :label="cat.categoryName" :value="cat.categoryId" />
      </el-select>
    </div>
    
    <div class="books-grid" v-loading="loading">
      <el-empty v-if="!loading && books.length === 0" description="暂无图书" />
      
      <el-card v-for="book in books" :key="book.id" class="book-card" shadow="hover" :body-style="{ padding: '0px' }" @click="goToDetail(book.id)">
        <div class="book-cover">
          <img :src="book.cover || defaultCover" alt="cover" />
          <div class="book-status" :class="{ 'unavailable': getAvailableCopies(book) <= 0 }">
            {{ getAvailableCopies(book) > 0 ? '可借阅' : '已借完' }}
          </div>
        </div>
        <div class="book-info">
          <h3 class="book-title" :title="book.title">{{ book.title }}</h3>
          <p class="book-author">{{ book.author }}</p>
          <div class="book-meta">
            <span class="book-stock">库存: {{ getAvailableCopies(book) }}/{{ getTotalCopies(book) }}</span>
          </div>
        </div>
      </el-card>
    </div>
    
    <div class="pagination">
      <el-pagination
        v-model:current-page="queryParams.page"
        v-model:page-size="queryParams.size"
        :page-sizes="[12, 24, 36, 48]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import { bookApi } from '@/api/book'
import { categoryApi } from '@/api/category'

const router = useRouter()
const loading = ref(false)
const books = ref([])
const total = ref(0)
const defaultCover = 'https://via.placeholder.com/150x200?text=No+Cover'
const categories = ref([])

const queryParams = reactive({
  page: 1,
  size: 12,
  keyword: '',
  categoryId: '',
  status: ''
})

const fetchCategories = async () => {
  try {
    const res = await categoryApi.getAllCategories()
    // 处理树形结构数据，提取所有分类
    const flattenCategories = (cats) => {
      let result = []
      cats.forEach(cat => {
        result.push({ categoryId: cat.categoryId, categoryName: cat.categoryName })
        if (cat.children && cat.children.length > 0) {
          result = result.concat(flattenCategories(cat.children))
        }
      })
      return result
    }
    categories.value = flattenCategories(res || [])
  } catch (error) {
    console.error('获取分类失败:', error)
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

const handleSearch = () => {
  queryParams.page = 1
  fetchBooks()
}

const handleSizeChange = (val) => {
  queryParams.size = val
  fetchBooks()
}

const handleCurrentChange = (val) => {
  queryParams.page = val
  fetchBooks()
}

const goToDetail = (id) => {
  router.push(`/user/books/${id}`)
}

const getAvailableCopies = (book) => {
  return book?.availableCopies ?? book?.available ?? 0
}

const getTotalCopies = (book) => {
  return book?.totalCopies ?? book?.quantity ?? book?.stock ?? 0
}

onMounted(() => {
  fetchCategories()
  fetchBooks()
})
</script>

<style scoped>
.book-list-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.search-bar {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.search-input {
  width: 400px;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 24px;
  min-height: 400px;
}

.book-card {
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border-radius: 12px;
  overflow: hidden;
}

.book-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 24px -8px rgba(0, 0, 0, 0.15);
}

.book-cover {
  height: 280px;
  overflow: hidden;
  position: relative;
  background-color: #f1f5f9;
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.book-card:hover .book-cover img {
  transform: scale(1.05);
}

.book-status {
  position: absolute;
  top: 12px;
  right: 12px;
  background-color: var(--el-color-primary);
  color: white;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.book-status.unavailable {
  background-color: #94a3b8;
}

.book-info {
  padding: 16px;
}

.book-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--el-text-color-primary);
  letter-spacing: -0.3px;
}

.book-author {
  margin: 0 0 12px;
  font-size: 14px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.book-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
