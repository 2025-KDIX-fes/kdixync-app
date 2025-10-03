import { Platform } from 'react-native';

// Web implementation - NFC is not supported on web
export default {
  scan: async (): Promise<string> => {
    throw new Error('NFC is not supported on web platform');
  },
};
