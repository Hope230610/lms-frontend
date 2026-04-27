import request from '@/utils/request'

const compactParams = (params = {}) => {
    const next = {}
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            next[key] = value
        }
    })
    return next
}

export const statisticsApi = {
    getHistory(params = {}) {
        return request.get('/admin/statistics/history', { params: compactParams(params) })
    },

    getDetail(id) {
        return request.get(`/admin/statistics/${id}`)
    },

    getLatest(type) {
        return request.get(`/admin/statistics/latest/${type}`)
    },

    executeTask(statType) {
        return request.post('/admin/statistics/execute', {}, { params: { statType } })
    },

    deleteStatistics(id) {
        return request.delete(`/admin/statistics/${id}`)
    }
}
