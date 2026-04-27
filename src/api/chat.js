import request from '@/utils/request'

const chatRequestConfig = {
    suppressErrorMessage: true,
    timeout: 300000
}

export const chatApi = {
    createSession() {
        return request.post('/chat/session', null, chatRequestConfig)
    },
    getHistory(sessionId) {
        return request.get('/chat/history', {
            ...chatRequestConfig,
            params: { sessionId }
        })
    },
    sendMessage(data) {
        return request.post('/chat/send', data, chatRequestConfig)
    },
    confirmAction(data) {
        return request.post('/chat/confirm', data, chatRequestConfig)
    }
}
