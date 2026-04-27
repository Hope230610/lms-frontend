import request from '@/utils/request'

export const categoryApi = {
    getAllCategories() {
        return request.get('/categories/getAllCategories')
    },
    addCategory(data) {
        return request.post('/categories/addCategory', data)
    },
    modifyCategory(data) {
        return request.put('/categories/modifyCategory', data)
    },
    deleteCategory(id) {
        return request.delete(`/categories/deleteCategory/${id}`)
    }
}

