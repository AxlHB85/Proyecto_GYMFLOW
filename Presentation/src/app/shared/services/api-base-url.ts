import { Capacitor } from '@capacitor/core';

export const API_BASE_URL = Capacitor.isNativePlatform()
  ? 'http://10.0.2.2:4200/api'
  : '/api';
