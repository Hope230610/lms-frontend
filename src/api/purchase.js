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

export const purchaseApi = {
    getSuggestions(params = {}) {
        return request.get('/purchase/suggestions', { params: compactParams(params) })
    },
    exportSuggestionsExcel(params = {}) {
        return request.get('/purchase/suggestions/export', {
            params: compactParams(params),
            responseType: 'blob'
        })
    },
    exportSuggestionsCsv(params = {}) {
        return request.get('/purchase/suggestions/exportCsv', {
            params: compactParams(params),
            responseType: 'blob'
        })
    }
}
