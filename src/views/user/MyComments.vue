<template>
  <div class="my-comments-container" v-loading="loading">
    <el-page-header @back="goBack" class="page-header">
      <template #content>
        <span class="text-large font-600 mr-3"> 我的评论 </span>
      </template>
    </el-page-header>

    <el-card class="comments-card">
      <template #header>
        <div class="card-header">
          <span>我的评论记录</span>
          <el-select v-model="queryParams.status" placeholder="状态" clearable style="width: 120px; margin-left: 20px">
            <el-option label="全部" value="" />
            <el-option label="正常" value="NORMAL" />
            <el-option label="待审核" value="PENDING" />
            <el-option label="已屏蔽" value="BLOCKED" />
          </el-select>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </div>
      </template>

      <el-table :data="commentPage.records" style="width: 100%" stripe v-loading="loading">
        <el-table-column prop="bookId" label="图书ID" width="100" />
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
        <el-table-column prop="content" label="内容" min-width="260" />
        <el-table-column prop="likeCount" label="点赞" width="80" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button size="small" type="danger" @click="deleteComment(scope.row)">删除</el-button>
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
  router.push('/user/profile')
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
      return '正常'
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
    const pageData = await commentApi.getMyComments(queryParams.value)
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

const deleteComment = async (comment) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await commentApi.deleteComment(comment.commentId)
    ElMessage.success('删除成功')
    fetchComments()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('删除评论失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

onMounted(() => {
  fetchComments()
})
</script>

<style scoped>
.my-comments-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.comments-card {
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
