<template>
  <div class="book-detail-container" v-loading="loading">
    <el-page-header @back="goBack" class="page-header">
      <template #content>
        <span class="text-large font-600 mr-3"> 图书详情 </span>
      </template>
    </el-page-header>
    
    <div v-if="book" class="detail-content">
      <div class="book-intro">
        <div class="cover-wrapper">
          <img :src="book.cover || defaultCover" class="book-cover" />
        </div>
        
        <div class="info-wrapper">
          <h1 class="title">{{ book.title }}</h1>
          <div class="meta-info">
            <p><strong>作者:</strong> {{ book.author }}</p>
            <p><strong>ISBN:</strong> {{ book.isbn }}</p>
            <p><strong>出版社:</strong> {{ book.publisher }}</p>
            <p><strong>出版日期:</strong> {{ book.publicationDate }}</p>
            <p><strong>分类:</strong> {{ book.categoryName || '未知' }}</p>
            <p><strong>库存:</strong> <span class="stock-num">{{ getAvailableCopies(book) }}</span> / {{ getTotalCopies(book) }}</p>
          </div>
          
          <div class="actions">
            <el-button 
              type="primary" 
              size="large" 
              :disabled="getAvailableCopies(book) <= 0" 
              @click="handleBorrow"
            >
              {{ getAvailableCopies(book) > 0 ? '立即借阅' : '暂时缺货' }}
            </el-button>
            <el-button 
              :type="isCollected ? 'warning' : 'default'" 
              size="large" 
              @click="toggleCollect"
            >
              {{ isCollected ? '取消收藏' : '收藏图书' }}
            </el-button>
          </div>
        </div>
      </div>
      
      <div class="book-desc">
        <h3>内容简介</h3>
        <p class="desc-text">{{ book.description || '暂无简介' }}</p>
      </div>
      
      <div class="book-copies">
        <h3>馆藏副本状态</h3>
        <el-table :data="copies" style="width: 100%" stripe>
          <el-table-column prop="copyId" label="副本编号" width="180" />
          <el-table-column prop="status" label="状态">
             <template #default="scope">
               <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
             </template>
          </el-table-column>
          <el-table-column prop="location" label="位置" />
        </el-table>
      </div>

      <div class="book-comments">
        <div class="comments-header">
          <h3>评论</h3>
          <el-button type="primary" @click="commentDialogVisible = true">发表评论</el-button>
        </div>

        <el-table :data="commentPage.records" style="width: 100%" stripe v-loading="commentLoading">
          <el-table-column prop="userId" label="用户" width="100" />
          <el-table-column prop="rating" label="评分" width="100">
            <template #default="scope">
              <el-rate v-model="scope.row.rating" disabled />
            </template>
          </el-table-column>
          <el-table-column prop="content" label="内容" min-width="260" />
          <el-table-column prop="likeCount" label="点赞" width="80" />
          <el-table-column prop="createTime" label="时间" width="180" />
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="scope">
              <el-button size="small" @click="likeComment(scope.row)">点赞/取消</el-button>
              <el-button size="small" type="warning" @click="reportComment(scope.row)">举报</el-button>
              <el-button
                size="small"
                type="danger"
                v-if="canDeleteComment(scope.row)"
                @click="deleteComment(scope.row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pagination">
          <el-pagination
            v-model:current-page="commentQuery.page"
            v-model:page-size="commentQuery.size"
            :page-sizes="[5, 10, 20]"
            layout="total, sizes, prev, pager, next"
            :total="commentPage.total"
            @size-change="fetchComments"
            @current-change="fetchComments"
          />
        </div>
      </div>
    </div>

    <el-dialog v-model="commentDialogVisible" title="发表评论" width="520px">
      <el-form :model="commentForm" label-width="80px">
        <el-form-item label="评分">
          <el-rate v-model="commentForm.rating" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="commentForm.content" type="textarea" :rows="4" maxlength="100" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="commentDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="commentSubmitting" @click="submitComment">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { bookApi } from '@/api/book'
import { borrowApi } from '@/api/borrow'
import { commentApi } from '@/api/comment'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const bookId = route.params.id
const loading = ref(false)
const book = ref(null)
const copies = ref([])
const isCollected = ref(false)
const defaultCover = 'https://placeholder.com/300x400'

const userStore = useUserStore()
const commentLoading = ref(false)
const commentSubmitting = ref(false)
const commentDialogVisible = ref(false)
const commentQuery = reactive({ page: 1, size: 10 })
const commentPage = reactive({ total: 0, records: [] })
const commentForm = ref({ rating: 5, content: '' })

const fetchBookDetail = async () => {
  loading.value = true
  try {
    const res = await bookApi.getBookDetail(bookId)
    book.value = res
    // Check if collected - API might not return this directly, 
    // might need to check against user's collection list or if API provides `isCollected` field.
    // Assuming API might return it or we ignore for now.
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const fetchCopies = async () => {
  try {
    const res = await bookApi.getBookCopies(bookId)
    copies.value = res
  } catch (error) {
    console.error(error)
  }
}

const fetchComments = async () => {
  commentLoading.value = true
  try {
    const res = await commentApi.getCommentsByBook(bookId, commentQuery)
    commentPage.total = res?.total || 0
    commentPage.records = res?.records || []
  } catch (e) {
    console.error(e)
  } finally {
    commentLoading.value = false
  }
}

const submitComment = async () => {
  if (!commentForm.value.content?.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  commentSubmitting.value = true
  try {
    await commentApi.addComment(bookId, {
      content: commentForm.value.content,
      rating: commentForm.value.rating
    })
    ElMessage.success('评论已提交')
    commentDialogVisible.value = false
    commentForm.value = { rating: 5, content: '' }
    fetchComments()
  } catch (e) {
    console.error(e)
  } finally {
    commentSubmitting.value = false
  }
}

const likeComment = async (row) => {
  try {
    await commentApi.likeComment(row.commentId)
    fetchComments()
  } catch (e) {
    console.error(e)
  }
}

const reportComment = (row) => {
  ElMessageBox.prompt('请输入举报原因', '举报评论', {
    confirmButtonText: '提交',
    cancelButtonText: '取消'
  }).then(async ({ value }) => {
    await commentApi.reportComment(row.commentId, { reason: value })
    ElMessage.success('举报已提交')
  }).catch(() => {})
}

const canDeleteComment = (row) => {
  const isAdmin = userStore.role === 'ADMIN'
  const isOwner = String(row.userId) === String(userStore.userId)
  return isAdmin || isOwner
}

const deleteComment = (row) => {
  ElMessageBox.confirm('确定删除该评论吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await commentApi.deleteComment(row.commentId)
    ElMessage.success('已删除')
    fetchComments()
  }).catch(() => {})
}

const handleBorrow = () => {
  ElMessageBox.confirm(
    '确定要借阅这本书吗？借阅期限为30天。',
    '借阅确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info',
    }
  ).then(async () => {
    try {
      await borrowApi.applyBorrow(bookId)
      ElMessage.success('借阅申请已提交，请等待管理员审核')
      fetchBookDetail() // Refresh stock
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const toggleCollect = async () => {
  try {
    if (isCollected.value) {
      await bookApi.removeCollect(bookId)
      isCollected.value = false
      ElMessage.success('已取消收藏')
    } else {
      await bookApi.collectBook(bookId)
      isCollected.value = true
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error(error)
  }
}

const goBack = () => {
  router.back()
}

const getStatusType = (status) => {
  const map = {
    'AVAILABLE': 'success',
    'BORROWED': 'warning',
    'RESERVED': 'info',
    'MAINTENANCE': 'danger',
    'SCRAPPED': 'info'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    'AVAILABLE': '可借阅',
    'BORROWED': '已借出',
    'RESERVED': '预约中',
    'MAINTENANCE': '维护中',
    'SCRAPPED': '已报废'
  }
  return map[status] || status
}

const getAvailableCopies = (book) => {
  return book?.availableCopies ?? book?.available ?? 0
}

const getTotalCopies = (book) => {
  return book?.totalCopies ?? book?.quantity ?? book?.stock ?? 0
}

onMounted(() => {
  fetchBookDetail()
  fetchCopies()
  fetchComments()
})
</script>

<style scoped>
.book-detail-container {
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 20px;
}

.detail-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.book-intro {
  display: flex;
  gap: 30px;
  margin-bottom: 40px;
}

.cover-wrapper {
  flex-shrink: 0;
  width: 240px;
  height: 320px;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-wrapper {
  flex: 1;
}

.title {
  font-size: 28px;
  margin: 0 0 20px;
  color: #303133;
}

.meta-info {
  font-size: 16px;
  color: #606266;
  line-height: 2;
  margin-bottom: 30px;
}

.stock-num {
  color: var(--el-color-primary);
  font-weight: bold;
  font-size: 18px;
}

.book-desc {
  margin-bottom: 40px;
}

.book-desc h3 {
  border-left: 4px solid var(--el-color-primary);
  padding-left: 10px;
  margin-bottom: 15px;
}

.desc-text {
  line-height: 1.6;
  color: #606266;
  text-indent: 2em;
}

.book-copies h3 {
  border-left: 4px solid var(--el-color-primary);
  padding-left: 10px;
  margin-bottom: 15px;
}

.book-comments {
  margin-top: 40px;
}

.comments-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
