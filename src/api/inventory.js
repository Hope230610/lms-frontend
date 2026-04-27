import request from '@/utils/request'

export const inventoryApi = {
    inbound(params) {
        return request.post('/inventory/bookInbound', null, { params })
    },
    scrap(params) {
        return request.post('/inventory/bookScrap', null, { params })
    },
    lowStockBooks(params) {
        return request.get('/inventory/lowStockBooks', { params })
    },
    bookInventoryLogs(bookId) {
        return request.get(`/inventory/bookInventoryLogs/${bookId}`)
    },
    auditAllStock() {
        return request.get('/inventory/auditAllStock')
    }
}

