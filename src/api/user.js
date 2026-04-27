import request from '@/utils/request'

export const userApi = {
    // 更新个人信息
    updateInfo(data) {
        return request.post('/updateInform', data)
    },
    // 修改密码
    changePassword(data) {
        return request.post('/resetPassword', data)
    },
    // 查询个人信息
    getProfile() {
        return request.get('/user/profile')
    }
}
