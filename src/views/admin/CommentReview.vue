<template>
  <div class="comment-review-container" v-loading="loading">
    <el-page-header @back="goBack" class="page-header">
      <template #content>
        <span class="text-large font-600 mr-3"> 评论审核 </span>
      </template>
    </el-page-header>

    <el-card class="review-card">
      <template #header>
        <div class="card-header">
          <span>待审核评论</span>
          <el-select v-model="queryParams.status" placeholder="审核状态" clearable style="width: 120px; margin-left: 20px">
            <el-option label="全部" value="" />
            <el-option label="待审核" value="PENDING" />
            <el-option label="已通过" value="NORMAL" />
            <el-option label="已屏蔽" value="BLOCKED" />
          </el-select>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </div>
      </template>

      <el-table :data="commentPage.records" style="width: 100%" stripe v-loading="loading">
        <el-table-column prop="commentId" label="ID" width="80" />
        <el-table-column prop="userId" label="用户ID" width="100" />
        <el-table-column prop="bookTitle" label="图书名称" min-width="180">
          <template #default="scope">
            <router-link :to="`/user/books/${scope.row.bookId}`" class="book-link">{{ scope.row.bookTitle }}</router-link>
          </template>
        </el-table-column>
        <el-table-column prop="rating" label="评分" width="100">
          <template #default="scope">
            <el-rate v-model="scope.row.rating" disabled />
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容" min-width="260" show-overflow-tooltip />
        <el-table-column prop="likeCount" label="点赞" width="80" />
        <el-table-column prop="reportCount" label="举报数" width="80">
          <template #default="scope">
            <el-tag v-if="scope.row.reportCount > 0" type="danger">{{ scope.row.reportCount }}</el-tag>
            <span v-else>0</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column prop="reportReason" label="举报原因" min-width="150" show-overflow-tooltip />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button
              size="small"
              type="success"
              v-if="scope.row.status === 'PENDING'"
              @click="approveComment(scope.row)"
            >
              通过
            </el-button>
            <el-button
              size="small"
              type="danger"
              v-if="scope.row.status === 'PENDING'"
              @click="blockComment(scope.row)"
            >
              屏蔽
            </el-button>
            <el-button
              size="small"
              type="primary"
              v-if="scope.row.status === 'BLOCKED'"
              @click="approveComment(scope.row)"
            >
              恢复
            </el-button>
            <el-button
              size="small"
              type="warning"
              @click="viewCommentDetail(scope.row)"
            >
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.size"
          :page-sizes="[5, 10, 20]"
          :total="commentPage.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { commentApi } from '@/api/comment'

const router = useRouter()

const loading = ref(false)
const commentPage = ref({
  records: [],
  total: 0,
  current: 1,
  size: 10
})

const queryParams = ref({
  page: 1,
  size: 10,
  status: ''
})

const goBack = () => {
  router.push('/admin/reports')
}

const getStatusType = (status) => {
  switch (status) {
    case 'NORMAL':
      return 'success'
    case 'PENDING':
      return 'warning'
    case 'BLOCKED':
      return 'danger'
    default:
      return 'info'
  }
}

const getStatusText = (status) => {
  switch (status) {
    case 'NORMAL':
      return '已通过'
    case 'PENDING':
      return '待审核'
    case 'BLOCKED':
      return '已屏蔽'
    default:
      return '未知'
  }
}

const fetchComments = async () => {
  loading.value = true
  try {
    const pageData = await commentApi.adminGetComments(queryParams.value)
    commentPage.value = pageData || {
      records: [],
      total: 0,
      current: queryParams.value.page,
      size: queryParams.value.size
    }
  } catch (error) {
    console.error('获取评论失败:', error)
    ElMessage.error('获取评论失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  queryParams.value.page = 1
  fetchComments()
}

const handleSizeChange = (size) => {
  queryParams.value.size = size
  fetchComments()
}

const handleCurrentChange = (page) => {
  queryParams.value.page = page
  fetchComments()
}

const approveComment = async (comment) => {
  try {
    await ElMessageBox.confirm('确定要通过这条评论吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success'
    })

    await commentApi.adminReviewComment(comment.commentId, { status: 'NORMAL' })
    ElMessage.success('审核通过')
    fetchComments()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('审核评论失败:', error)
      ElMessage.error('审核失败')
    }
  }
}

const blockComment = async (comment) => {
  try {
    await ElMessageBox.confirm('确定要屏蔽这条评论吗？', '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await commentApi.adminReviewComment(comment.commentId, { status: 'BLOCKED' })
    ElMessage.success('评论已屏蔽')
    fetchComments()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('屏蔽评论失败:', error)
      ElMessage.error('屏蔽失败')
    }
  }
}

const viewCommentDetail = (comment) => {
  ElMessageBox.alert(`
    <div style="text-align: left;">
      <p><strong>用户ID:</strong> ${comment.userId}</p>
      <p><strong>图书ID:</strong> ${comment.bookId}</p>
      <p><strong>图书名称:</strong> ${comment.bookTitle}</p>
      <p><strong>评分:</strong> ${comment.rating}分</p>
      <p><strong>内容:</strong> ${comment.content}</p>
      <p><strong>举报原因:</strong> ${comment.reportReason || '无'}</p>
      <p><strong>点赞数:</strong> ${comment.likeCount}</p>
      <p><strong>举报数:</strong> ${comment.reportCount}</p>
    </div>
  `, '评论详情', {
    dangerouslyUseHTMLString: true
  })
}

onMounted(() => {
  fetchComments()
})
</script>

<style scoped>
.comment-review-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.review-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.book-link {
  color: #42b983;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}
</style>
