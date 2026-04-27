import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'
import { resolveHomePath } from '@/utils/authNavigation'

const Login = () => import('@/views/Login.vue')
const VerifyEmail = () => import('@/views/VerifyEmail.vue')
const ResetPassword = () => import('@/views/ResetPassword.vue')
const AdminLayout = () => import('@/views/admin/AdminLayout.vue')
const UserLayout = () => import('@/views/user/UserLayout.vue')

// User Views
const BookList = () => import('@/views/user/BookList.vue')
const BookDetail = () => import('@/views/user/BookDetail.vue')
const MyBooks = () => import('@/views/user/MyBooks.vue')
const MyReservations = () => import('@/views/user/MyReservations.vue')
const Inbox = () => import('@/views/user/Inbox.vue')
const UserProfile = () => import('@/views/user/UserProfile.vue')
const UserChatConsole = () => import('@/views/user/UserChatConsole.vue')
const MyComments = () => import('@/views/user/MyComments.vue')

// Admin Views
const UserManage = () => import('@/views/admin/UserManage.vue')
const BookManage = () => import('@/views/admin/BookManage.vue')
const BorrowManage = () => import('@/views/admin/BorrowManage.vue')
const CategoryManage = () => import('@/views/admin/CategoryManage.vue')
const ReservationManage = () => import('@/views/admin/ReservationManage.vue')
const FineManage = () => import('@/views/admin/FineManage.vue')
const ReportDashboard = () => import('@/views/admin/ReportDashboard.vue')
const InventoryManage = () => import('@/views/admin/InventoryManage.vue')
const MessageNotify = () => import('@/views/admin/MessageNotify.vue')
const ChatConsole = () => import('@/views/admin/ChatConsole.vue')
const PurchaseSuggestions = () => import('@/views/admin/PurchaseSuggestions.vue')
const StatisticsHistory = () => import('@/views/admin/StatisticsHistory.vue')
const CommentReview = () => import('@/views/admin/CommentReview.vue')
const NotFound = () => import('@/views/NotFound.vue')

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/login',
            component: Login,
            meta: { guest: true }
        },
        {
            path: '/verify-email',
            component: VerifyEmail,
            meta: { guest: true }
        },
        {
            path: '/reset-password',
            component: ResetPassword,
            meta: { guest: true }
        },
        {
            path: '/admin',
            component: AdminLayout,
            meta: { requiresAuth: true, role: 'ADMIN' },
            children: [
                { path: '', redirect: '/admin/users' },
                { path: 'users', component: UserManage },
                { path: 'books', component: BookManage },
                { path: 'borrows', component: BorrowManage },
                { path: 'categories', component: CategoryManage },
                { path: 'reservations', component: ReservationManage },
                { path: 'fines', component: FineManage },
                { path: 'reports', component: ReportDashboard },
                { path: 'inventory', component: InventoryManage },
                { path: 'messages', component: MessageNotify },
                { path: 'chat', component: ChatConsole },
                { path: 'purchase', component: PurchaseSuggestions },
                { path: 'statistics', component: StatisticsHistory },
                { path: 'comments', component: CommentReview }
            ]
        },
        {
            path: '/user',
            component: UserLayout,
            meta: { requiresAuth: true, role: 'USER' },
            children: [
                { path: '', redirect: '/user/books' },
                { path: 'books', component: BookList },
                { path: 'books/:id', component: BookDetail },
                { path: 'my-books', component: MyBooks },
                { path: 'reservations', component: MyReservations },
                { path: 'inbox', component: Inbox },
                { path: 'profile', component: UserProfile },
                { path: 'chat', component: UserChatConsole },
                { path: 'my-comments', component: MyComments }
            ]
        },
        {
            path: '/',
            redirect: '/login'
        },
        {
            path: '/:pathMatch(.*)*',
            component: NotFound
        }
    ]
})

router.beforeEach((to, from, next) => {
    const userStore = useUserStore()
    const token = userStore.token

    if (token) {
        const userInfo = userStore.syncUserFromToken(token)
        if (!userInfo) {
            if (to.path === '/login') {
                next()
            } else {
                next('/login')
            }
            return
        }
    }

    const isAuthenticated = !!userStore.token

    // 未登录访问需要认证的页面
    if (to.meta.requiresAuth && !isAuthenticated) {
        next('/login')
        return
    }

    // 已登录访问游客页面
    if (to.meta.guest && isAuthenticated) {
        const targetPath = resolveHomePath(userStore.role)
        if (to.path !== targetPath) {
            next(targetPath)
        } else {
            next()
        }
        return
    }

    // 角色权限检查
    if (to.meta.role && userStore.role !== to.meta.role) {
        const targetPath = resolveHomePath(userStore.role)
        next(targetPath)
        return
    }

    next()
})

export default router
