import { defineStore } from 'pinia'

const normalizeRoleValue = (role) => {
    if (!role) return ''
    const roleStr = String(role).trim()
    if (!roleStr) return ''
    return roleStr.replace(/^ROLE_/i, '').toUpperCase()
}

const decodeJwtPayload = (token) => {
    const part = token?.split?.('.')?.[1]
    if (!part) return null
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    try {
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
        const json = new TextDecoder().decode(bytes)
        return JSON.parse(json)
    } catch {
        return JSON.parse(decodeURIComponent(escape(binary)))
    }
}

const getTokenClaims = (payload) => {
    const claims = payload?.claims
    if (claims && typeof claims === 'object') return claims
    return payload || {}
}

const isPayloadExpired = (payload) => {
    const exp = Number(payload?.exp)
    if (!Number.isFinite(exp) || exp <= 0) return true
    return Date.now() >= exp * 1000
}

export const useUserStore = defineStore('user', {
    state: () => ({
        token: localStorage.getItem('token') || '',
        role: '',
        userId: localStorage.getItem('userId') || '',
        username: localStorage.getItem('username') || ''
    }),
    actions: {
        normalizeRole(role) {
            return normalizeRoleValue(role)
        },
        parseUserInfoFromToken(token) {
            try {
                const payload = decodeJwtPayload(token)
                if (!payload || isPayloadExpired(payload)) return null

                const claims = getTokenClaims(payload)
                return {
                    userId: claims.userId ?? payload.userId ?? '',
                    username: claims.username ?? payload.username ?? '',
                    role: normalizeRoleValue(claims.role ?? payload.role),
                    exp: payload.exp
                }
            } catch {
                return null
            }
        },

        isTokenExpired(token = this.token) {
            if (!token) return true
            try {
                return isPayloadExpired(decodeJwtPayload(token))
            } catch {
                return true
            }
        },

        syncUserFromToken(token = this.token) {
            if (!token) return null
            const userInfo = this.parseUserInfoFromToken(token)
            if (!userInfo || !userInfo.role) {
                this.logout()
                return null
            }

            this.token = token
            this.role = userInfo.role
            this.userId = userInfo.userId ?? ''
            this.username = userInfo.username ?? ''

            localStorage.setItem('token', token)
            // Legacy role persistence is removed and treated as non-authoritative.
            localStorage.removeItem('role')
            if (this.userId !== undefined && this.userId !== null && this.userId !== '') {
                localStorage.setItem('userId', String(this.userId))
            } else {
                localStorage.removeItem('userId')
            }
            if (this.username) {
                localStorage.setItem('username', this.username)
            } else {
                localStorage.removeItem('username')
            }

            return userInfo
        },

        setUser(token) {
            if (!token) {
                this.logout()
                return null
            }
            return this.syncUserFromToken(token)
        },

        setUserInfo({ userId, username }) {
            if (userId !== undefined && userId !== null && userId !== '') {
                this.userId = userId
                localStorage.setItem('userId', String(userId))
            }
            if (username) {
                this.username = username
                localStorage.setItem('username', username)
            }
        },

        logout() {
            this.token = ''
            this.role = ''
            this.userId = ''
            this.username = ''
            localStorage.removeItem('token')
            localStorage.removeItem('role')
            localStorage.removeItem('userId')
            localStorage.removeItem('username')
        }
    }
})
