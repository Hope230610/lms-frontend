import request from '@/utils/request'

export const fineApi = {
    getMyFines() {
        return request.get('/fines/getFineRecords')
    },
    payFine(fineId) {
        return request.post(`/fines/payFine/${fineId}`)
    },
    adminFineStats() {
        return request.get('/fines/adminFineStats')
    },
    adminReduceFine(fineId, reduceAmount) {
        return request.post(`/fines/adminReduceFine/${fineId}`, null, { params: { reduceAmount } })
    }
}
