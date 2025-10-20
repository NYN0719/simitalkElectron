# SimiTalk WebView 集成指南

## 问题说明
当网页使用 `window.location.href = 'simi://open'` 时，WebView会尝试加载这个URL，但因为 `simi://` 不是有效的HTTP协议，所以会显示 "error loading page domain: undefined" 错误。

## 解决方案
通过拦截WebView的自定义scheme请求，在App侧处理scheme跳转，避免WebView尝试加载非HTTP URL。

## 各平台集成方法

### 1. React Native (推荐)

**原始代码：**
```jsx
import React from 'react';
import {WebView} from 'react-native-webview';

export default function SimiWebView(){
  const url = buildUrl('https://www.simitalk.top', '/h5/community/chainless', { lang: 'zh', source: 4 });
  return <WebView source={{ uri: url }} style={{flex:1}} />;
}
```

**修改后：**
```jsx
import React from 'react';
import {WebView} from 'react-native-webview';
import {Linking, Alert} from 'react-native';

export default function SimiWebView(){
  const url = buildUrl('https://www.simitalk.top', '/h5/community/chainless', { lang: 'zh', source: 4 });
  
  return (
    <WebView 
      source={{ uri: url }} 
      style={{flex: 1}}
      onShouldStartLoadWithRequest={(request) => {
        const url = request.url;
        if (!/^https?:/i.test(url)) {
          Linking.openURL(url).catch(() => {});
          return false; // 阻止WebView加载
        }
        return true;
      }}
      onError={(e) => {
        if (!/^https?:/i.test(e.nativeEvent.url)) return;
        console.error('WebView错误:', e);
      }}
    />
  );
}
```

### 2. Android 原生

**原始代码：**
```java
WebView webView = findViewById(R.id.webview);
webView.setWebViewClient(new WebViewClient()); // 防跳转到外部浏览器
String url = "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4";
webView.loadUrl(url);
```

**修改后：**
```java
WebView webView = findViewById(R.id.webview);
webView.setWebViewClient(new SimiTalkWebViewClient()); // 使用自定义WebViewClient
String url = "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4";
webView.loadUrl(url);

// 添加自定义WebViewClient类
private class SimiTalkWebViewClient extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        String scheme = uri.getScheme();
        
        if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
            // 处理自定义scheme
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uri.toString()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
            return true; // 阻止WebView加载
        }
        
        return false; // 允许正常加载
    }
    
    @Override
    public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
        String url = request.getUrl().toString();
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            return; // 忽略自定义scheme错误
        }
        Log.e("WebView", "WebView错误: " + error.getDescription());
    }
}
```

### 3. iOS 原生

**原始代码：**
```swift
import WebKit

let webView = WKWebView(frame: view.bounds)
view.addSubview(webView)
let url = URL(string: "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4")!
webView.load(URLRequest(url: url))
```

**修改后：**
```swift
import WebKit

let webView = WKWebView(frame: view.bounds)
webView.navigationDelegate = self // 添加这一行
view.addSubview(webView)
let url = URL(string: "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4")!
webView.load(URLRequest(url: url))

// 添加WKNavigationDelegate扩展
extension YourViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        
        let urlString = url.absoluteString
        if !urlString.hasPrefix("http://") && !urlString.hasPrefix("https://") {
            UIApplication.shared.open(url) { success in
                if !success {
                    // 处理打开失败的情况
                }
            }
            decisionHandler(.cancel) // 阻止WebView加载
            return
        }
        
        decisionHandler(.allow)
    }
    
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if let urlError = error as? URLError,
           let url = urlError.userInfo[NSURLErrorFailingURLErrorKey] as? URL,
           !url.absoluteString.hasPrefix("http://") && !url.absoluteString.hasPrefix("https://") {
            return; // 忽略自定义scheme错误
        }
        print("WebView错误: \(error)")
    }
}
```

## 关键点总结

1. **React Native**: 使用 `onShouldStartLoadWithRequest` 拦截自定义scheme
2. **Android**: 使用自定义 `WebViewClient` 的 `shouldOverrideUrlLoading` 方法
3. **iOS**: 使用 `WKNavigationDelegate` 的 `decidePolicyFor` 方法

## 验证方法

1. 应用修改后重新编译
2. 在设备上测试点击"打开App"按钮
3. 应该不再出现 "domain: undefined" 错误
4. 如果App已安装，应该正常打开；如果未安装，应该跳转到应用商店

## 注意事项

- 确保在 `AndroidManifest.xml` 中添加必要的权限
- iOS需要在 `Info.plist` 中配置 `LSApplicationQueriesSchemes`
- 根据实际的应用商店链接更新下载URL
