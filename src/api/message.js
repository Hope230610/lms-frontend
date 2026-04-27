import request from '@/utils/request'

export const messageApi = {
    sendSystemMessage(data) {
        return request.post('/messages/sendSystemMessage', data)
    },
    getSystemMessages(params) {
        return request.get('/messages/getSystemMessages', { params })
    },
    markAsRead(messageId) {
        return request.post(`/messages/markAsRead/${messageId}`)
    },
    deleteMessage(messageId) {
        return request.delete(`/messages/deleteMessage/${messageId}`)
    },
    getUnreadCount() {
        return request.get('/messages/getUnreadCount')
    }
}

