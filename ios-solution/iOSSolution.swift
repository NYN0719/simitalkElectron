// iOS 原生解决方案 - 基于你提供的代码修改
import WebKit
import UIKit

class SimiTalkWebViewController: UIViewController {
    
    // 你的原始代码修改版
    func setupWebView() {
        let webView = WKWebView(frame: view.bounds)
        view.addSubview(webView)
        
        // 关键修改：设置navigationDelegate来拦截scheme
        webView.navigationDelegate = self
        
        let url = URL(string: "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4")!
        webView.load(URLRequest(url: url))
    }
}

// MARK: - WKNavigationDelegate
extension SimiTalkWebViewController: WKNavigationDelegate {
    
    // 关键方法：拦截导航请求
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        
        let urlString = url.absoluteString
        print("WebView尝试加载: \(urlString)")
        
        // 关键：拦截自定义scheme，阻止WebView加载
        if !urlString.hasPrefix("http://") && !urlString.hasPrefix("https://") {
            print("拦截自定义scheme: \(urlString)")
            handleCustomScheme(urlString)
            decisionHandler(.cancel) // 阻止WebView加载，避免错误
            return
        }
        
        decisionHandler(.allow) // 允许正常HTTP/HTTPS加载
    }
    
    // 处理WebView错误
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        print("WebView导航失败: \(error.localizedDescription)")
        
        // 忽略自定义scheme导致的错误
        if let urlError = error as? URLError,
           let url = urlError.userInfo[NSURLErrorFailingURLErrorKey] as? URL,
           !url.absoluteString.hasPrefix("http://") && !url.absoluteString.hasPrefix("https://") {
            print("忽略自定义scheme错误: \(url.absoluteString)")
            return;
        }
        
        // 处理其他真实错误
        print("WebView加载错误: \(error)")
    }
    
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        print("WebView临时导航失败: \(error.localizedDescription)")
        
        // 忽略自定义scheme导致的错误
        if let urlError = error as? URLError,
           let url = urlError.userInfo[NSURLErrorFailingURLErrorKey] as? URL,
           !url.absoluteString.hasPrefix("http://") && !url.absoluteString.hasPrefix("https://") {
            print("忽略自定义scheme错误: \(url.absoluteString)")
            return;
        }
        
        // 处理其他真实错误
        print("WebView临时加载错误: \(error)")
    }
}

// MARK: - 处理自定义scheme
extension SimiTalkWebViewController {
    
    private func handleCustomScheme(_ url: String) {
        print("处理自定义scheme: \(url)")
        
        guard let schemeURL = URL(string: url) else {
            print("无效的URL: \(url)")
            return
        }
        
        // 检查是否可以打开该scheme
        if UIApplication.shared.canOpenURL(schemeURL) {
            UIApplication.shared.open(schemeURL) { success in
                if success {
                    print("SimiTalk应用已打开")
                } else {
                    print("打开SimiTalk应用失败")
                    self.showDownloadOption()
                }
            }
        } else {
            print("SimiTalk应用未安装")
            showDownloadOption()
        }
    }
    
    private func showDownloadOption() {
        let alert = UIAlertController(
            title: "下载SimiTalk",
            message: "请下载SimiTalk应用以获得更好的体验",
            preferredStyle: .alert
        )
        
        alert.addAction(UIAlertAction(title: "取消", style: .cancel))
        alert.addAction(UIAlertAction(title: "下载", style: .default) { _ in
            self.openAppStore()
        })
        
        present(alert, animated: true)
    }
    
    private func openAppStore() {
        guard let url = URL(string: "https://apps.apple.com/app/simitalk") else { return }
        UIApplication.shared.open(url)
    }
}

// 使用方法：
// 只需要在你的代码中添加：
// webView.navigationDelegate = self
// 并实现上面的扩展方法即可
