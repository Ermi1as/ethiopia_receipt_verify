import type { CapacitorConfig } from '@capacitor/cli';

// The Android app loads your deployed server: APP_URL=https://your-domain npm run cap:sync
const config: CapacitorConfig = {
  appId: 'et.receiptverifier.app',
  appName: 'Receipt Verifier',
  webDir: 'public',
  server: {
    androidScheme: 'https',
    ...(process.env.APP_URL ? { url: process.env.APP_URL } : {})
  }
};

export default config;
