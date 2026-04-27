import request from '@/utils/request'

export const reservationApi = {
    applyReserve(bookId) {
        return request.post(`/reserve/applyReserve/${bookId}`)
    },
    cancelReservation(reservationId) {
        return request.delete(`/reserve/cancelReservation/${reservationId}`)
    },
    getMyReservations() {
        return request.get('/reserve/myReservations')
    },
    adminQueue(bookId) {
        return request.get(`/reserve/adminQueue/${bookId}`)
    },
    autoNotify(bookId) {
        return request.post(`/reserve/autoNotify/${bookId}`)
    },
    adminComplete(recordId) {
        return request.post(`/reserve/adminComplete/${recordId}`)
    }
}

