<template>
  <div class="page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <el-tab-pane label="消息" name="messages">
        <el-table :data="messagePage.records" v-loading="loading" style="width: 100%">
          <el-table-column prop="title" label="标题" min-width="200" />
          <el-table-column prop="createTime" label="时间" width="180" />
          <el-table-column prop="status" label="状态" width="120">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'UNREAD' ? 'warning' : 'success'">
                {{ scope.row.status === 'UNREAD' ? '未读' : '已读' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="scope">
              <el-button size="small" @click="openMessage(scope.row)">查看</el-button>
              <el-button size="small" type="danger" @click="deleteMessage(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pagination">
          <el-pagination
            v-model:current-page="messageQuery.page"
            v-model:page-size="messageQuery.size"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            :total="messagePage.total"
            @size-change="fetchMessages"
            @current-change="fetchMessages"
          />
        </div>
      </el-tab-pane>

      <el-tab-pane label="通知" name="notifications">
        <el-table :data="notificationPage.records" v-loading="loading" style="width: 100%">
          <el-table-column prop="title" label="标题" min-width="200" />
          <el-table-column prop="createTime" label="时间" width="180" />
          <el-table-column prop="status" label="状态" width="120">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'UNREAD' ? 'warning' : 'success'">
                {{ scope.row.status === 'UNREAD' ? '未读' : '已读' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="scope">
              <el-button size="small" @click="openNotification(scope.row)">查看</el-button>
              <el-button size="small" type="danger" @click="deleteNotification(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pagination">
          <el-pagination
            v-model:current-page="notificationQuery.page"
            v-model:page-size="notificationQuery.size"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            :total="notificationPage.total"
            @size-change="fetchNotifications"
            @current-change="fetchNotifications"
          />
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="detailDialog.visible" :title="detailDialog.title" width="600px">
      <div class="content">{{ detailDialog.content }}</div>
      <template #footer>
        <el-button @click="detailDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { messageApi } from '@/api/message'
import { notificationApi } from '@/api/notification'

const activeTab = ref('messages')
const loading = ref(false)

const messageQuery = reactive({ page: 1, size: 10 })
const notificationQuery = reactive({ page: 1, size: 10 })

const messagePage = reactive({ total: 0, records: [] })
const notificationPage = reactive({ total: 0, records: [] })

const detailDialog = reactive({ visible: false, title: '', content: '' })

const fetchMessages = async () => {
  loading.value = true
  try {
    const res = await messageApi.getSystemMessages(messageQuery)
    messagePage.total = res?.total || 0
    messagePage.records = res?.records || []
  } finally {
    loading.value = false
  }
}

const fetchNotifications = async () => {
  loading.value = true
  try {
    const res = await notificationApi.getNotifications(notificationQuery)
    notificationPage.total = res?.total || 0
    notificationPage.records = res?.records || []
  } finally {
    loading.value = false
  }
}

const handleTabClick = (tab) => {
  if (tab.paneName === 'messages') fetchMessages()
  if (tab.paneName === 'notifications') fetchNotifications()
}

const openMessage = async (row) => {
  detailDialog.title = row.title
  detailDialog.content = row.content || ''
  detailDialog.visible = true
  if (row.status === 'UNREAD') {
    try {
      await messageApi.markAsRead(row.messageId)
      row.status = 'READ'
    } catch (e) {
      console.error(e)
    }
  }
}

const openNotification = async (row) => {
  detailDialog.title = row.title
  detailDialog.content = row.content || ''
  detailDialog.visible = true
  if (row.status === 'UNREAD') {
    try {
      await notificationApi.markAsRead(row.notificationId)
      row.status = 'READ'
    } catch (e) {
      console.error(e)
    }
  }
}

const deleteMessage = (row) => {
  ElMessageBox.confirm('确定删除该消息吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await messageApi.deleteMessage(row.messageId)
    ElMessage.success('已删除')
    fetchMessages()
  }).catch(() => {})
}

const deleteNotification = (row) => {
  ElMessageBox.confirm('确定删除该通知吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await notificationApi.deleteNotification(row.notificationId)
    ElMessage.success('已删除')
    fetchNotifications()
  }).catch(() => {})
}

onMounted(fetchMessages)
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
  min-height: 500px;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.content {
  white-space: pre-wrap;
  line-height: 1.6;
}
</style>

