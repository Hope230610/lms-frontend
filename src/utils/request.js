
import axios from 'axios'
import { ElMessage } from 'element-plus'
// import router from '@/router'
// import { useTokenStore } from '@/stores/token'
import { useUserStore } from "../store/user.js";

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

const service = axios.create({
    baseURL,
    timeout: 10000,
    withCredentials: false
})

const shouldSuppressErrorMessage = (config) => config?.suppressErrorMessage === true

export const getErrorMessage = (error, fallback = '请求失败') => {
    if (!error) {
        return fallback
    }

    if (typeof error === 'string') {
        return error
    }

    return error.displayMessage
        || error.msg
        || error.message
        || error.response?.data?.msg
        || error.response?.data?.message
        || fallback
}

service.interceptors.request.use(
    (config) => {
        const userStore = useUserStore()

        // 自动携带 Token
        if (userStore.token) {
            // config.headers.Authorization = tokenStore.token
            config.headers.Authorization = `Bearer ${userStore.token}`
        }

        // 默认 JSON；FormData 交给浏览器自动补充 multipart boundary
        const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData
        if (!isFormData) {
            config.headers['Content-Type'] ||= 'application/json;charset=utf-8'
        }

        return config
    },
    (error) => Promise.reject(error)
)

service.interceptors.response.use(
    (response) => {
        if (response.config?.responseType === 'blob' || response.data instanceof Blob) {
            return response.data
        }

        const res = response.data

        // 后端成功时返回 code: 1
        if (res.code === 1) {
            return res.data
        }

        // 业务错误（非 HTTP 错误）
        const message = res.msg || res.message || '请求失败'
        if (!shouldSuppressErrorMessage(response.config)) {
            ElMessage.error(message)
        }
        return Promise.reject({
            ...res,
            displayMessage: message,
            config: response.config,
            response
        })
    },
    (error) => {
        const suppressErrorMessage = shouldSuppressErrorMessage(error.config)

        if (error.code === 'ECONNABORTED' || String(error.message || '').toLowerCase().includes('timeout')) {
            error.displayMessage = '请求超时，请稍后重试'
            if (!suppressErrorMessage) {
                ElMessage.error(error.displayMessage)
            }
            return Promise.reject(error)
        }

        if (!error.response) {
            error.displayMessage = '网络异常，请检查后端服务'
            if (!suppressErrorMessage) {
                ElMessage.error(error.displayMessage)
            }
            return Promise.reject(error)
        }

        const { status } = error.response
        const userStore = useUserStore()
        const backendMessage = error.response?.data?.msg || error.response?.data?.message
        let message = backendMessage

        switch (status) {
            case 401:
                message ||= '登录已失效，请重新登录'
                userStore.logout()
                // 使用 window.location 避免循环依赖，且只在非登录页时跳转
                if (window.location.pathname !== '/login') {
                    window.location.href = '/login'
                }
                break

            case 403:
                message ||= '无权限访问该资源'
                break

            case 404:
                message ||= '接口不存在'
                break

            case 500:
                message ||= '服务器内部错误'
                break

            default:
                message ||= `请求错误 (${status})`
        }

        error.displayMessage = message
        if (!suppressErrorMessage) {
            ElMessage.error(message)
        }

        return Promise.reject(error)
    }
)

export default service
