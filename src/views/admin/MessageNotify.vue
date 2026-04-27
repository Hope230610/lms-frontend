<template>
  <div class="page">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="发送消息" name="message">
        <el-card>
          <el-form :model="form" label-width="90px" class="form">
            <el-form-item label="接收范围">
              <el-select v-model="form.receiverType" style="width: 200px">
                <el-option label="全部用户" value="ALL" />
                <el-option label="指定用户" value="USER" />
                <el-option label="管理员" value="ADMIN" />
              </el-select>
            </el-form-item>
            <el-form-item label="用户ID" v-if="form.receiverType === 'USER'">
              <el-input v-model="receiverIdsText" placeholder="用英文逗号分隔，如：1,2,3" />
            </el-form-item>
            <el-form-item label="标题">
              <el-input v-model="form.title" maxlength="200" />
            </el-form-item>
            <el-form-item label="内容">
              <el-input v-model="form.content" type="textarea" :rows="6" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="submitting" @click="sendMessage">发送</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="发送通知" name="notification">
        <el-card>
          <el-form :model="form" label-width="90px" class="form">
            <el-form-item label="接收范围">
              <el-select v-model="form.receiverType" style="width: 200px">
                <el-option label="全部用户" value="ALL" />
                <el-option label="指定用户" value="USER" />
                <el-option label="管理员" value="ADMIN" />
              </el-select>
            </el-form-item>
            <el-form-item label="用户ID" v-if="form.receiverType === 'USER'">
              <el-input v-model="receiverIdsText" placeholder="用英文逗号分隔，如：1,2,3" />
            </el-form-item>
            <el-form-item label="标题">
              <el-input v-model="form.title" maxlength="200" />
            </el-form-item>
            <el-form-item label="内容">
              <el-input v-model="form.content" type="textarea" :rows="6" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="submitting" @click="sendNotification">发送</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { messageApi } from '@/api/message'
import { notificationApi } from '@/api/notification'

const activeTab = ref('message')
const submitting = ref(false)

const form = reactive({
  receiverType: 'ALL',
  title: '',
  content: ''
})

const receiverIdsText = ref('')

const parseReceiverIds = () => {
  if (form.receiverType !== 'USER') return []
  return receiverIdsText.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0)
}

const validate = () => {
  if (!form.title.trim()) {
    ElMessage.warning('请输入标题')
    return false
  }
  if (form.receiverType === 'USER' && parseReceiverIds().length === 0) {
    ElMessage.warning('请输入至少一个用户ID')
    return false
  }
  return true
}

const sendMessage = async () => {
  if (!validate()) return
  submitting.value = true
  try {
    await messageApi.sendSystemMessage({
      title: form.title,
      content: form.content,
      receiverType: form.receiverType,
      receiverIds: parseReceiverIds()
    })
    ElMessage.success('已发送')
    form.title = ''
    form.content = ''
    receiverIdsText.value = ''
  } finally {
    submitting.value = false
  }
}

const sendNotification = async () => {
  if (!validate()) return
  submitting.value = true
  try {
    await notificationApi.sendNotification({
      title: form.title,
      content: form.content,
      receiverType: form.receiverType,
      receiverIds: parseReceiverIds()
    })
    ElMessage.success('已发送')
    form.title = ''
    form.content = ''
    receiverIdsText.value = ''
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.form {
  max-width: 700px;
}
</style>

