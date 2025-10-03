import { Platform } from 'react-native';

// Import the native module. On web, it will be resolved to NfcReaderModule.web.ts
// and on native platforms to NfcReaderModule.native.ts
let NfcReaderModule;

if (Platform.OS === 'web') {
  NfcReaderModule = require('./NfcReaderModule.web').default;
} else {
  NfcReaderModule = require('./NfcReaderModule.native').default;
}

export default NfcReaderModule;
