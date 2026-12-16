import { Platform } from 'react-native';

// Android emulator reaches the host PC at 10.0.2.2.
const fallback = Platform.OS === 'android'
  ? 'http://10.0.2.2:4000'
  : 'http://localhost:4000';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? fallback;
