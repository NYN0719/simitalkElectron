/*
 * @Author: your name
 * @Date: 2024-12-02 16:24:39
 * @LastEditTime: 2024-12-02 16:51:09
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/api/file.js
 */


import { useAsyncData } from '@/api/index'
import { createUploadChatFileAuthenticationInfo } from 'api/fetchObj'


/**
 * @description: 上传聊天文件
 * @param {*} file
 * @return {*}
 */

export const useUploadChatFile = async (file) => {
    return useAsyncData(createUploadChatFileAuthenticationInfo(file))
}

/**
 *  @description: 上传Oracle文件
 * 
 */

export const uploadOracleFile = async (file) => {

}
