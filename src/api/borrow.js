import request from '@/utils/request'

const normalizeBorrowRecord = (record) => {
    if (!record || typeof record !== 'object') return record
    const id = record.id ?? record.borrowRecordId
    return { ...record, id }
}

export const borrowApi = {
    // 管理员直接审批借阅
    adminApprove({ userId, bookId, days = 30 }) {
        return request.post('/borrow/adminApprove', null, { params: { userId, bookId, days } })
    },
    // 管理员直接续借
    adminRenew(recordId, extendDays = 15) {
        return request.post(`/borrow/adminRenew/${recordId}`, null, { params: { extendDays } })
    },
    // 管理员确认归还（POST 版本）
    adminConfirmReturnPost(recordId) {
        return request.post(`/borrow/adminConfirmReturn/${recordId}`)
    },
    // 管理员查询单条罚款预览
    adminComputeFinePreview(recordId) {
        return request.get(`/borrow/adminComputeFine/${recordId}`)
    },
    // 管理员计算单条逾期罚款
    adminComputeFine(recordId, ratePerDay = 1) {
        return request.post(`/borrow/adminComputeFine/${recordId}`, null, { params: { ratePerDay } })
    },
    // 管理员批量计算逾期罚款
    adminComputeOverdueFines(ratePerDay = 1) {
        return request.post('/borrow/adminComputeOverdueFines', null, { params: { ratePerDay } })
    },
    // 用户提交借阅申请
    applyBorrow(bookId, days = 30) {
        return request.post(`/borrow/applyBorrow?bookId=${bookId}&days=${days}`)
    },
    // 用户提交续借申请
    applyRenew(recordId, extendDays = 30) {
        return request.post(`/borrow/userApplyRenew/${recordId}?extendDays=${extendDays}`)
    },
    // 用户申请归还
    requestReturn(recordId) {
        return request.post(`/borrow/userRequestReturn/${recordId}`)
    },
    // 查看我的借阅记录
    getMyRecords() {
        return request.get('/borrow/myBorrowRecords').then((list) => {
            if (Array.isArray(list)) return list.map(normalizeBorrowRecord)
            return list
        })
    },
    // 查看我的罚款明细
    getMyFines() {
        return request.get('/borrow/checkMyFines')
    }
}
