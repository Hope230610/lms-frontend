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

export const reportApi = {
    borrowStats() {
        return request.get('/stats/borrowStats')
    },
    popularBooks(limit = 10) {
        return request.get('/stats/popularBooks', { params: { limit } })
    },
    overdueAnalysis() {
        return request.get('/stats/overdueAnalysis')
    },
    borrowStatsReport() {
        return request.get('/stats/borrowStatsReport')
    },
    popularBooksReport(limit = 10) {
        return request.get('/stats/popularBooksReport', { params: { limit } })
    },
    overdueAnalysisReport() {
        return request.get('/stats/overdueAnalysisReport')
    },
    bookBorrowStats(params = {}) {
        return request.get('/stats/bookBorrowStats', { params: compactParams(params) })
    },
    userBorrowStats(params = {}) {
        return request.get('/stats/userBorrowStats', { params: compactParams(params) })
    },
    fineStats(params = {}) {
        return request.get('/stats/fineStats', { params: compactParams(params) })
    },
    commentStats(params = {}) {
        return request.get('/stats/commentStats', { params: compactParams(params) })
    },
    reserveStats(params = {}) {
        return request.get('/stats/reserveStats', { params: compactParams(params) })
    },
    userActivityStats(params = {}) {
        return request.get('/stats/userActivityStats', { params: compactParams(params) })
    },
    exportBorrowStatsCsv() {
        return request.get('/stats/exportBorrowStatsCsv', { responseType: 'blob' })
    },
    exportPopularBooksCsv(limit = 10) {
        return request.get('/stats/exportPopularBooksCsv', { params: { limit }, responseType: 'blob' })
    },
    exportBorrowStatsExcel() {
        return request.get('/stats/exportBorrowStatsExcel', { responseType: 'blob' })
    },
    exportBorrowStatsPdf() {
        return request.get('/stats/exportBorrowStatsPdf', { responseType: 'blob' })
    },
    exportPopularBooksExcel(limit = 10) {
        return request.get('/stats/exportPopularBooksExcel', { params: { limit }, responseType: 'blob' })
    },
    exportPopularBooksPdf(limit = 10) {
        return request.get('/stats/exportPopularBooksPdf', { params: { limit }, responseType: 'blob' })
    },
    // AI深度分析报表
    borrowStatsReportWithAI() {
        return request.get('/stats/borrowStatsReportWithAI')
    },
    popularBooksReportWithAI(limit = 10) {
        return request.get('/stats/popularBooksReportWithAI', { params: { limit } })
    },
    overdueAnalysisReportWithAI() {
        return request.get('/stats/overdueAnalysisReportWithAI')
    }
}

