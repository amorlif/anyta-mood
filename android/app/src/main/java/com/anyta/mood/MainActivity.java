package com.anyta.mood;

import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Android 12+ keeps a blank/black window unless SplashScreen is installed
        // before super.onCreate while the activity still uses the splash theme.
        SplashScreen.installSplashScreen(this);
        registerPlugin(MoodWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
