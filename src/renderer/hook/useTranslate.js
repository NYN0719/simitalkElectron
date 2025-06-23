//翻译消息文本
import { useAsyncData } from '@/api'
const useTranslate = () => {
  const translate = async ({ messageId,content,targetLanguage }) => {
    const params = {
        messageId,
        content,
    }
    console.log('translate',params)
   const res = await useAsyncData('translate',params)
//    const translateRes = res.content.data
   
   console.log('translate',res)
  }
  return {
    translate
  }
}

export default useTranslate