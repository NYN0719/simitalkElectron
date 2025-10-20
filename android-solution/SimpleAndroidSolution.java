// 简化版Android解决方案 - 最小修改
// 只需要在你的现有WebView代码中添加这个WebViewClient

import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebView;
import android.net.Uri;
import android.content.Intent;
import android.util.Log;

public class SimpleWebViewClient extends WebViewClient {
    
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        String scheme = uri.getScheme();
        String url = uri.toString();
        
        // 拦截自定义scheme，阻止WebView加载
        if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
            Log.d("WebView", "拦截scheme: " + url);
            
            // 处理自定义scheme
            if (url.startsWith("simi://")) {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                view.getContext().startActivity(intent);
            }
            
            return true; // 阻止WebView加载，避免错误
        }
        
        return false; // 允许正常HTTP/HTTPS加载
    }
    
    @Override
    public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
        String url = request.getUrl().toString();
        
        // 忽略自定义scheme导致的错误
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            Log.d("WebView", "忽略scheme错误: " + url);
            return;
        }
        
        // 处理其他错误
        Log.e("WebView", "WebView错误: " + error.getDescription());
    }
}

// 使用方法：
// WebView webView = findViewById(R.id.webview);
// webView.setWebViewClient(new SimpleWebViewClient()); // 添加这一行
// webView.loadUrl("https://www.simitalk.top/h5/community/chainless?lang=zh&source=4");
