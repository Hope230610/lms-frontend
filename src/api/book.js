import request from '@/utils/request'

const normalizeBook = (book) => {
    if (!book || typeof book !== 'object') return book
    const id = book.id ?? book.bookId
    return { ...book, id }
}

export const bookApi = {
    // 查询图书
    queryBooks(params) {
        return request.get('/books/queryBook', { params }).then((data) => {
            if (Array.isArray(data)) return data.map(normalizeBook)
            return data
        })
    },
    // 高级查询
    advancedQueryBooks(params){
        return request.get('/books/advancedQueryBook', { params }).then((page) => {
            if (page && Array.isArray(page.records)) {
                return { ...page, records: page.records.map(normalizeBook) }
            }
            return page
        })
    },

    // 查询图书详情
    getBookDetail(id) {
        return request.get(`/books/detailBook/${id}`).then(normalizeBook)
    },
    // 新增图书
    addBook(data) {
        return request.post('/books/addBook', data)
    },
    // 修改图书
    modifyBook(id, data) {
        return request.put(`/books/modifyBooks/${id}`, data)
    },
    // 删除图书
    deleteBook(id) {
        return request.delete(`/books/deleteBook/${id}`)
    },
    // 收藏图书
    collectBook(bookId) {
        return request.post(`/books/collectBooks/${bookId}`)
    },
    // 取消收藏
    removeCollect(bookId) {
        return request.delete(`/books/removeCollect/${bookId}`)
    },
    // 展示我的收藏
    getCollections() {
        return request.get('/books/collections').then((page) => {
            if (page && Array.isArray(page.records)) {
                return { ...page, records: page.records.map(normalizeBook) }
            }
            if (Array.isArray(page)) return page.map(normalizeBook)
            return page
        })
    },
    // 查询图书副本
    getBookCopies(id) {
        return request.get(`/books/detailBook/${id}/copies`)
    },
    // 批量导入图书 (JSON)
    batchAddBooks(books) {
        return request.post('/books/batchBook', books)
    },
    // CSV 导入图书
    importBooksCsv(file) {
        const formData = new FormData()
        formData.append('file', file)
        return request.post('/books/import', formData)
    }
}
