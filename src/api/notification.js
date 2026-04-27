import request from '@/utils/request'

export const notificationApi = {
    sendNotification(data) {
        return request.post('/notifications/sendNotification', data)
    },
    getNotifications(params) {
        return request.get('/notifications/getNotifications', { params })
    },
    markAsRead(notificationId) {
        return request.post(`/notifications/markAsRead/${notificationId}`)
    },
    deleteNotification(notificationId) {
        return request.delete(`/notifications/deleteNotification/${notificationId}`)
    },
    getUnreadCount() {
        return request.get('/notifications/getUnreadCount')
    }
}

