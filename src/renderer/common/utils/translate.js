import zhCN from '@/i18n/locales/zh-CN'
import enUS from '@/i18n/locales/en-US'
import zhTW from '@/i18n/locales/zh-TW'
import useI18nPath from "@/hook/useI18n";
// 翻译数据
const allUtilsTransData = new Map()
const getAllUtilsTransData = () => {
  Object.keys(zhTW.message.main.utils).forEach(key => {
    allUtilsTransData.set('zhTW_'+key,zhTW.message.main.utils[key])
  })
  Object.keys(enUS.message.main.utils).forEach(key => {
    allUtilsTransData.set('enUS_'+key,enUS.message.main.utils[key])
  })
  Object.keys(zhCN.message.main.utils).forEach(key => {
    allUtilsTransData.set('zhCN_'+key,zhCN.message.main.utils[key])
  })
  return allUtilsTransData
}
// 翻译会话内容 使用message.main.utils 中的数据
const translateSessionContent = (allUtilsTransData,item) => {
    if(item.thirdID === 'system'){
        // 检查 sessionContent 是否存在
        if (!item.sessionContent) {
          return "";
        }
        
        try {
          const content = JSON.parse(item.sessionContent);
          const locale = localStorage.getItem('language');
          return content[locale] || "";
        } catch (error) {
          // 非 JSON 格式的会话内容直接返回原字符串（如 "[新消息]"）
          return item.sessionContent || "";
        }
    }
    const { getI18nPath } = useI18nPath('message.main.utils');
    const sessionContent = item.sessionContent
    if(!sessionContent) return;
    const entries = allUtilsTransData.entries()
    let result = ''
    for(const [key,value] of entries){
      if(sessionContent.includes(value)){
        result = key.split('_')[1]
      }
    }
    if(result){
      return getI18nPath(result)
    }else{
      return sessionContent
    }
  } 
export {
  allUtilsTransData,
  getAllUtilsTransData,
  translateSessionContent
}