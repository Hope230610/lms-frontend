import request from '@/utils/request'

const normalizeBorrowRecord = (record) => {
    if (!record || typeof record !== 'object') return record
    const id = record.id ?? record.borrowRecordId
    return { ...record, id }
}

export const adminApi = {
    // 用户列表
    getUserList(params) {
        return request.get('/account/admin/user-list', { params })
    },
    // 修改用户状态
    modifyUserStatus(data) {
        return request.post('/admin/modifyStatus', data)
    },
    // 批量添加用户
    batchAddUser(data) {
        return request.post('/admin/batchAddUser', data)
    },
    // 删除用户
    deleteUser(username) {
        return request.delete(`/admin/deleteUser/${username}`)
    },
    // 管理员查看待审核借阅申请
    getPendingBorrows() {
        return request.get('/borrow/adminPendingBorrow').then((list) => {
            if (Array.isArray(list)) return list.map(normalizeBorrowRecord)
            return list
        })
    },
    // 管理员审批通过借阅申请
    approveApply(recordId) {
        return request.post(`/borrow/adminApproveApply/${recordId}`)
    },
    // 管理员拒绝借阅申请
    rejectApply(recordId) {
        return request.post(`/borrow/adminRejectApply/${recordId}`)
    },
    // 管理员确认归还
    confirmReturn(recordId, data) {
        return request.patch(`/borrow/adminConfirmReturn/${recordId}`, data)
    },
    // 管理员确认归还（POST 版本）
    confirmReturnPost(recordId) {
        return request.post(`/borrow/adminConfirmReturn/${recordId}`)
    },
    // 管理员直接审批借阅（不经申请）
    adminApprove(data) {
        return request.post('/borrow/adminApprove', null, { params: data })
    },
    // 管理员直接续借
    adminRenew(recordId, extendDays = 15) {
        return request.post(`/borrow/adminRenew/${recordId}`, null, { params: { extendDays } })
    },
    // 管理员查询单条罚款预览
    computeFinePreview(recordId) {
        return request.get(`/borrow/adminComputeFine/${recordId}`)
    },
    // 管理员计算单条逾期罚款
    computeFine(recordId, ratePerDay = 1) {
        return request.post(`/borrow/adminComputeFine/${recordId}`, null, { params: { ratePerDay } })
    },
    // 管理员批量计算逾期罚款
    computeOverdueFines(ratePerDay = 1) {
        return request.post('/borrow/adminComputeOverdueFines', null, { params: { ratePerDay } })
    },
    // 管理员查看待审核续借申请
    getPendingRenews() {
        return request.get('/borrow/adminPendingRenew').then((list) => {
            if (Array.isArray(list)) return list.map(normalizeBorrowRecord)
            return list
        })
    },
    // 管理员审批通过续借申请
    approveRenew(recordId) {
        return request.post(`/borrow/adminApproveRenew/${recordId}`)
    },
    // 管理员拒绝续借申请
    rejectRenew(recordId) {
        return request.post(`/borrow/adminRejectRenew/${recordId}`)
    },
    // 待审核申请列表（区分借阅/续借）
    getPendingList(params) {
        return request.get('/borrow/adminPending', { params })
    }
}
