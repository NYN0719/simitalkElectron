// React Native WebView 解决方案
import React from 'react';
import {WebView} from 'react-native-webview';
import {Linking, Alert} from 'react-native';

const buildUrl = (base, path, params) => {
  const q = Object.keys(params).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
  return `${base}${path}?${q}`;
};

export default function SimiWebView(){
  const url = buildUrl('https://www.simitalk.top', '/h5/community/chainless', { lang: 'zh', source: 4 });
  
  // 处理来自WebView的消息
  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('收到WebView消息:', data);
      
      if (data.action === 'openApp') {
        handleOpenApp(data.scheme, data.device);
      }
    } catch (error) {
      console.error('解析WebView消息失败:', error);
    }
  };

  // 处理打开App的逻辑
  const handleOpenApp = async (scheme, device) => {
    try {
      console.log('尝试打开App:', scheme);
      
      // 检查是否可以打开该scheme
      const canOpen = await Linking.canOpenURL(scheme);
      
      if (canOpen) {
        await Linking.openURL(scheme);
        console.log('App已打开');
      } else {
        console.log('App未安装，显示下载选项');
        showDownloadOption(device);
      }
    } catch (error) {
      console.error('打开App失败:', error);
      showDownloadOption(device);
    }
  };

  // 显示下载选项
  const showDownloadOption = (device) => {
    const storeUrl = device === 'ios' 
      ? 'https://apps.apple.com/app/simitalk' // 替换为实际的App Store链接
      : 'https://play.google.com/store/apps/details?id=com.simitalk'; // 替换为实际的Google Play链接
    
    Alert.alert(
      '下载SimiTalk',
      '请下载SimiTalk应用以获得更好的体验',
      [
        { text: '取消', style: 'cancel' },
        { text: '下载', onPress: () => Linking.openURL(storeUrl) }
      ]
    );
  };

  // 处理WebView导航请求
  const handleShouldStartLoadWithRequest = (request) => {
    const url = request.url;
    
    // 如果是自定义scheme，阻止WebView加载并处理
    if (!/^https?:/i.test(url)) {
      console.log('拦截自定义scheme:', url);
      handleOpenApp(url, detectDeviceFromUrl(url));
      return false; // 阻止WebView加载
    }
    
    return true; // 允许正常加载
  };

  // 从URL检测设备类型
  const detectDeviceFromUrl = (url) => {
    if (url.includes('simi://open')) return 'android';
    if (url.includes('simi://community')) return 'ios';
    return 'unknown';
  };

  // 处理WebView错误
  const handleError = (syntheticEvent) => {
    const { nativeEvent } = syntheticEvent;
    console.warn('WebView错误:', nativeEvent);
    
    // 忽略自定义scheme导致的错误
    if (nativeEvent.url && !/^https?:/i.test(nativeEvent.url)) {
      return;
    }
    
    // 处理其他真实错误
    console.error('WebView加载错误:', nativeEvent);
  };

  return (
    <WebView 
      source={{ uri: url }} 
      style={{flex: 1}}
      // 关键配置：拦截自定义scheme
      onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
      onMessage={handleMessage}
      onError={handleError}
      // 注入JavaScript以支持消息通信
      injectedJavaScript={`
        // 设置ReactNativeWebView对象
        window.ReactNativeWebView = window.ReactNativeWebView || {
          postMessage: function(message) {
            window.ReactNativeWebView.postMessage(message);
          }
        };
        
        // 检测是否在App环境中
        window.isInApp = true;
        
        true; // 必须返回true
      `}
      // 自定义UserAgent以标识App环境
      userAgent="SimiTalk/1.0 (React Native) WebView"
    />
  );
}
