// Android 原生解决方案 - 基于你提供的代码修改
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.net.Uri;
import android.content.Intent;
import android.util.Log;

public class AndroidSolution {
    
    // 你的原始代码修改版
    public void setupWebView() {
        WebView webView = findViewById(R.id.webview);
        
        // 关键修改：使用自定义WebViewClient而不是默认的
        webView.setWebViewClient(new SimiTalkWebViewClient()); // 替换原来的 new WebViewClient()
        
        String url = "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4";
        webView.loadUrl(url);
    }
    
    // 自定义WebViewClient - 解决scheme问题
    private class SimiTalkWebViewClient extends WebViewClient {
        
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme();
            String url = uri.toString();
            
            Log.d("WebView", "尝试加载URL: " + url);
            
            // 关键：拦截自定义scheme，阻止WebView加载
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                Log.d("WebView", "拦截自定义scheme: " + url);
                handleCustomScheme(url);
                return true; // 阻止WebView加载，避免 "domain: undefined" 错误
            }
            
            return false; // 允许正常HTTP/HTTPS加载
        }
        
        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            String url = request.getUrl().toString();
            
            // 忽略自定义scheme导致的错误
            if (!url.startsWith("http://") && !url.startsWith("https://")) {
                Log.d("WebView", "忽略自定义scheme错误: " + url);
                return;
            }
            
            // 处理其他真实错误
            Log.e("WebView", "WebView加载错误: " + error.getDescription());
        }
    }
    
    // 处理自定义scheme
    private void handleCustomScheme(String url) {
        try {
            Log.d("WebView", "处理自定义scheme: " + url);
            
            if (url.startsWith("simi://")) {
                // 尝试打开SimiTalk应用
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                
                if (intent.resolveActivity(getPackageManager()) != null) {
                    startActivity(intent);
                    Log.d("WebView", "SimiTalk应用已打开");
                } else {
                    Log.d("WebView", "SimiTalk应用未安装，显示下载选项");
                    showDownloadOption();
                }
            }
        } catch (Exception e) {
            Log.e("WebView", "处理自定义scheme失败", e);
            showDownloadOption();
        }
    }
    
    // 显示下载选项
    private void showDownloadOption() {
        String playStoreUrl = "https://play.google.com/store/apps/details?id=com.simitalk";
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(playStoreUrl));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(intent);
    }
}

// 使用方法：
// 只需要将你的代码中的这一行：
// webView.setWebViewClient(new WebViewClient()); // 防跳转到外部浏览器
// 
// 改为：
// webView.setWebViewClient(new SimiTalkWebViewClient()); // 解决scheme问题
