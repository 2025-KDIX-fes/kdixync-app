export interface NfcReaderModuleInterface {
  scan(): Promise<string>;
}
