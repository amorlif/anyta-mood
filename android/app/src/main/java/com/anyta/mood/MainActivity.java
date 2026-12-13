package com.anyta.mood;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    SplashScreen.installSplashScreen(this);
    registerPlugin(MoodWidgetPlugin.class);
    super.onCreate(savedInstanceState);

    // Keep the native window gothic so a late/failed paint never flashes empty black.
    getWindow().setStatusBarColor(Color.parseColor("#0C0B0E"));
    getWindow().setNavigationBarColor(Color.parseColor("#0C0B0E"));
    View decor = getWindow().getDecorView();
    decor.setBackgroundColor(Color.parseColor("#0C0B0E"));

    WebView webView = getBridge() != null ? getBridge().getWebView() : null;
    if (webView != null) {
      webView.setBackgroundColor(Color.parseColor("#0C0B0E"));
      webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
    }
  }
}
