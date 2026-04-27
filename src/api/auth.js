import request from '@/utils/request'

export const authApi = {
    // 登录
    login(data) {
        return request.post('/account/login', data)
    },
    // 注册
    register(data) {
        return request.post('/account/register', data)
    },
    // 退出登录
    logout() {
        return request.post('/account/logout')
    },
    // 邮箱验证
    verifyEmail(tokenOrParams) {
        if (typeof tokenOrParams === 'string') {
            return request.get('/account/verify-email', { params: { token: tokenOrParams } })
        }
        return request.get('/account/verify-email', { params: tokenOrParams })
    },
    // 重置密码（旧换新）
    resetPassword(data) {
        return request.post('/account/reset-password', data)
    },
    // 找回密码（发送邮件）
    forgotPassword(email) {
        return request.post('/account/forgot-password', { email })
    },
    // 找回密码（验证重置）
    resetPasswordVerify(data) {
        return request.post('/account/reset-password-verify', data)
    },
}
