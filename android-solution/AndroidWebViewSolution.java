// Android WebView 解决方案 - 拦截自定义scheme
package com.simitalk.webview;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.webkit.*;
import androidx.appcompat.app.AppCompatActivity;

public class SimiTalkWebViewActivity extends AppCompatActivity {
    private WebView webView;
    
    // 你的自定义scheme
    private static final String SIMI_SCHEME_ANDROID = "simi://open";
    private static final String SIMI_SCHEME_IOS = "simi://community";
    
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_webview);
        
        initWebView();
        loadUrl();
    }
    
    @SuppressLint("SetJavaScriptEnabled")
    private void initWebView() {
        webView = findViewById(R.id.webview);
        
        // 配置WebView
        WebSettings webSettings = webView.getSettings();
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);
        webSettings.setAllowFileAccess(true);
        webSettings.setAllowContentAccess(true);
        webSettings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        
        // 关键：设置自定义WebViewClient来拦截scheme
        webView.setWebViewClient(new SimiTalkWebViewClient());
        
        // 设置WebChromeClient处理控制台日志
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                Log.d("WebView", consoleMessage.message());
                return true;
            }
        });
    }
    
    private void loadUrl() {
        String url = "https://www.simitalk.top/h5/community/chainless?lang=zh&source=4";
        webView.loadUrl(url);
    }
    
    // 自定义WebViewClient - 核心解决方案
    private class SimiTalkWebViewClient extends WebViewClient {
        
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme();
            String url = uri.toString();
            
            Log.d("WebView", "尝试加载URL: " + url);
            
            // 关键：拦截非HTTP/HTTPS的URL（包括自定义scheme）
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                Log.d("WebView", "拦截自定义scheme: " + url);
                handleCustomScheme(url);
                return true; // 阻止WebView加载，避免错误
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
            super.onReceivedError(view, request, error);
        }
    }
    
    // 处理自定义scheme
    private void handleCustomScheme(String url) {
        try {
            Log.d("WebView", "处理自定义scheme: " + url);
            
            if (url.startsWith(SIMI_SCHEME_ANDROID) || url.startsWith(SIMI_SCHEME_IOS)) {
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
            } else {
                // 其他自定义scheme
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
            }
        } catch (Exception e) {
            Log.e("WebView", "处理自定义scheme失败", e);
            showDownloadOption();
        }
    }
    
    // 显示下载选项
    private void showDownloadOption() {
        // 跳转到Google Play或应用商店
        String playStoreUrl = "https://play.google.com/store/apps/details?id=com.simitalk";
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(playStoreUrl));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(intent);
    }
    
    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
