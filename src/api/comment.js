import request from '@/utils/request'

export const commentApi = {
    addComment(bookId, data) {
        return request.post(`/comments/addComment/${bookId}`, data)
    },
    deleteComment(commentId) {
        return request.delete(`/comments/deleteComment/${commentId}`)
    },
    getCommentsByBook(bookId, params) {
        return request.get(`/comments/getCommentsByBook/${bookId}`, { params })
    },
    getMyComments(params) {
        return request.get('/comments/getMyComments', { params })
    },
    likeComment(commentId) {
        return request.post(`/comments/likeComment/${commentId}`)
    },
    reportComment(commentId, data) {
        return request.post(`/comments/reportComment/${commentId}`, data)
    },
    adminReviewComment(commentId, data) {
        return request.post(`/comments/adminReviewComment/${commentId}`, data)
    },
    adminGetComments(params) {
        return request.get('/comments/adminGetComments', { params })
    }
}

