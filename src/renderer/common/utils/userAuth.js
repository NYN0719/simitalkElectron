import { useAsyncData } from '../../api/index'
import fetchObj from '../../api/fetchObj'

/**
 * 用户认证工具类 - 单例模式
 * 应用启动时请求一次，缓存已认证的用户和群组完整信息
 */
class UserAuthUtil {
  constructor() {
    this.authenticatedUsers = new Set() // 存储已认证的用户ID（向后兼容）
    this.authenticatedGroups = new Set() // 存储已认证的群组ID（向后兼容）
    this.userAuthData = new Map() // 存储用户完整认证信息 {id: {id, authType, color, iconUrl}}
    this.groupAuthData = new Map() // 存储群组完整认证信息 {id: {id, authType, color, iconUrl}}
    this.rawAuthData = null // 存储原始接口返回数据
    this.isLoaded = false // 是否已加载
    this.loading = false // 是否正在加载
  }

  /**
   * 初始化认证数据（应用启动时调用一次）
   */
  async init() {
    if (this.isLoaded || this.loading) {
      console.log('🔄 认证数据已加载或正在加载中，跳过初始化')
      return
    }

    console.log('🚀 开始初始化认证数据...')
    this.loading = true
    
    try {
      console.log('📡 调用 getUserAuth 接口')
      
      // 调用接口获取所有认证信息
      const response = await useAsyncData('getUserAuth', {})

      console.log('📥 接口响应:', JSON.stringify(response, null, 2))

      if (response && response.resultCode === '200' && response.content) {
        console.log('✅ 接口调用成功，开始处理数据')
        
        // 存储原始数据
        this.rawAuthData = response
        
        // 处理已认证用户
        if (response.content.users && Array.isArray(response.content.users)) {
          console.log('👥 处理已认证用户，共', response.content.users.length, '个')
          
          response.content.users.forEach(user => {
            const userId = String(user.id)
            // 向后兼容：存储到Set中
            this.authenticatedUsers.add(userId)
            // 新功能：存储完整信息到Map中
            this.userAuthData.set(userId, {
              id: user.id,
              authType: user.authType,
              color: user.color,
              iconUrl: user.iconUrl
            })
          })
          
          console.log('💾 已认证用户ID:', Array.from(this.authenticatedUsers))
          console.log('💾 用户认证详细信息:', Object.fromEntries(this.userAuthData))
        }
        
        // 处理已认证群组
        if (response.content.groups && Array.isArray(response.content.groups)) {
          console.log('👥 处理已认证群组，共', response.content.groups.length, '个')
          
          response.content.groups.forEach(group => {
            const groupId = String(group.id)
            // 向后兼容：存储到Set中
            this.authenticatedGroups.add(groupId)
            // 新功能：存储完整信息到Map中
            this.groupAuthData.set(groupId, {
              id: group.id,
              authType: group.authType,
              color: group.color,
              iconUrl: group.iconUrl
            })
          })
          
          console.log('💾 已认证群组ID:', Array.from(this.authenticatedGroups))
          console.log('💾 群组认证详细信息:', Object.fromEntries(this.groupAuthData))
        }
        
        this.isLoaded = true
        console.log('🎉 认证数据加载完成！')
        console.log('📊 已认证用户数:', this.authenticatedUsers.size)
        console.log('📊 已认证群组数:', this.authenticatedGroups.size)
      } else {
        console.warn('⚠️ 接口响应异常:', response)
      }
    } catch (error) {
      console.error('❌ 加载认证数据失败:', error)
    } finally {
      this.loading = false
      console.log('🏁 认证数据初始化完成')
    }
  }

  /**
   * 判断用户是否有认证标志（是否在认证列表中）
   * @param {string|number} userId - 用户ID
   * @returns {boolean}
   */
  hasUserAuth(userId) {
    if (!userId) return false
    return this.authenticatedUsers.has(String(userId))
  }

  /**
   * 判断群组是否有认证标志（是否在认证列表中）
   * @param {string|number} groupId - 群组ID
   * @returns {boolean}
   */
  hasGroupAuth(groupId) {
    if (!groupId) return false
    return this.authenticatedGroups.has(String(groupId))
  }

  /**
   * 检查数据是否已加载
   * @returns {boolean}
   */
  isReady() {
    return this.isLoaded
  }

  /**
   * 重新加载认证数据
   */
  async reload() {
    this.isLoaded = false
    this.authenticatedUsers.clear()
    this.authenticatedGroups.clear()
    this.userAuthData.clear()
    this.groupAuthData.clear()
    this.rawAuthData = null
    await this.init()
  }

  /**
   * 从用户列表中筛选有认证标志的用户
   * @param {Array<string|number>} userIds - 用户ID数组
   * @returns {Array<string>} 有认证标志的用户ID数组
   */
  getUsersWithAuth(userIds) {
    if (!Array.isArray(userIds)) {
      return []
    }
    
    return userIds.filter(userId => this.hasUserAuth(userId))
  }

  /**
   * 从群组列表中筛选有认证标志的群组
   * @param {Array<string|number>} groupIds - 群组ID数组
   * @returns {Array<string>} 有认证标志的群组ID数组
   */
  getGroupsWithAuth(groupIds) {
    if (!Array.isArray(groupIds)) {
      return []
    }
    
    return groupIds.filter(groupId => this.hasGroupAuth(groupId))
  }

  /**
   * 获取所有有认证标志的用户ID
   * @returns {Array<string>} 用户ID数组
   */
  getAllUsersWithAuth() {
    return Array.from(this.authenticatedUsers)
  }

  /**
   * 获取所有有认证标志的群组ID
   * @returns {Array<string>} 群组ID数组
   */
  getAllGroupsWithAuth() {
    return Array.from(this.authenticatedGroups)
  }

  /**
   * 获取用户的认证信息（用于显示标识和边框）
   * @param {string|number} userId - 用户ID
   * @returns {Object|null} 用户认证信息 {id, authType, color, iconUrl} 或 null
   */
  getUserAuthInfo(userId) {
    if (!userId) return null
    return this.userAuthData.get(String(userId)) || null
  }

  /**
   * 获取群组的认证信息（用于显示标识和边框）
   * @param {string|number} groupId - 群组ID
   * @returns {Object|null} 群组认证信息 {id, authType, color, iconUrl} 或 null
   */
  getGroupAuthInfo(groupId) {
    if (!groupId) return null
    return this.groupAuthData.get(String(groupId)) || null
  }
}

// 创建单例实例
const userAuthUtil = new UserAuthUtil()

export default userAuthUtil