import { ref, provide, inject } from 'vue'
import { getAuth } from '@/api/home' // 假设API在这里，你需要根据实际路径调整

const authListSymbol = Symbol('authList')

// 提供认证信息的 composable（在父组件中使用）
export function useAuthProvider() {
    const authList = ref([])
    const groupAuthList = ref([])
    const communityAuthList = ref([])
    const loading = ref(false)
    const error = ref(null)

    // 获取认证信息
    const fetchAuthList = async () => {
        try {
            loading.value = true
            error.value = null
            const response = await getAuth()
            
            // 根据实际的接口返回结构解析数据
            if (response?.content) {
                // 用户认证信息
                if (response.content.users) {
                    authList.value = response.content.users
                }
                // 群组认证信息
                if (response.content.groups) {
                    groupAuthList.value = response.content.groups
                }
                // 社区认证信息
                if (response.content.communitys) {
                    communityAuthList.value = response.content.communitys
                }
            } else if (response?.data?.content) {
                if (response.data.content.users) {
                    authList.value = response.data.content.users
                }
                if (response.data.content.groups) {
                    groupAuthList.value = response.data.content.groups
                }
                if (response.data.content.communitys) {
                    communityAuthList.value = response.data.content.communitys
                }
            } else if (response?.body?.content) {
                if (response.body.content.users) {
                    authList.value = response.body.content.users
                }
                if (response.body.content.groups) {
                    groupAuthList.value = response.body.content.groups
                }
                if (response.body.content.communitys) {
                    communityAuthList.value = response.body.content.communitys
                }
            } else {
                authList.value = []
                groupAuthList.value = []
                communityAuthList.value = []
            }
        } catch (err) {
            console.error('获取认证信息失败:', err)
            error.value = err
            authList.value = []
            groupAuthList.value = []
            communityAuthList.value = []
        } finally {
            loading.value = false
        }
    }

    // 提供给子组件
    provide(authListSymbol, {
        authList,
        groupAuthList,
        communityAuthList,
        loading,
        error,
        fetchAuthList
    })

    return {
        authList,
        groupAuthList,
        communityAuthList,
        loading,
        error,
        fetchAuthList
    }
}

// 消费认证信息的 composable（在子组件中使用）
export function useAuth() {
    const authContext = inject(authListSymbol, null)
    
    if (!authContext) {
        console.warn('useAuth must be used within a component that provides auth context')
        return {
            authList: ref([]),
            groupAuthList: ref([]),
            communityAuthList: ref([]),
            loading: ref(false),
            error: ref(null),
            fetchAuthList: () => {}
        }
    }

    return authContext
}

// 根据用户ID获取认证信息的工具函数
export function getAuthByUserId(authList, userId) {
    if (!authList || !Array.isArray(authList) || !userId) {
        return null
    }
    
    // getAuth接口返回的content.users中的id字段是字符串，需要与userId匹配
    return authList.find(auth => {
        const authId = auth.id
        // 支持字符串和数字的匹配
        return authId === String(userId) || authId === userId || String(authId) === String(userId)
    })
}

// 根据ID和类型获取认证信息的通用工具函数
export function getAuthById(authList, groupAuthList, communityAuthList, id, authType = 'user') {
    if (!id) {
        return null
    }
    
    let targetList
    if (authType === 'group') {
        targetList = groupAuthList
    } else if (authType === 'community') {
        targetList = communityAuthList
    } else {
        targetList = authList
    }
    
    if (!targetList || !Array.isArray(targetList)) {
        return null
    }
    
    return targetList.find(auth => {
        const authId = auth.id
        // 支持字符串和数字的匹配
        return authId === String(id) || authId === id || String(authId) === String(id)
    })
}
