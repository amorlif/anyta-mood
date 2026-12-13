import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.anyta.mood',
  appName: 'anyta<3',
  webDir: 'dist',
  backgroundColor: '#0c0b0e',
  server: {
    androidScheme: 'https',
    // Relative asset URLs + https localhost; keep hostname stable for WebView.
    hostname: 'localhost',
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0c0b0e',
  },
}

export default config
