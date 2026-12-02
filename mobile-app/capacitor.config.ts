import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gymflow.app',
  appName: 'GymFlow',
  webDir: '../Presentation/dist/gymflow/browser',
  server: {
    cleartext: true
  }
};
export default config;
