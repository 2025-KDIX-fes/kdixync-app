import ExpoModulesCore
import CoreNFC

public class NfcReaderModule: Module {
  var session: NfcSession?
  
  public func definition() -> ModuleDefinition {
    Name("NfcReaderModule")

    AsyncFunction("scan") { (promise: Promise) in
        // NFCが利用可能かチェック
        guard NFCTagReaderSession.readingAvailable else {
            promise.reject("NFC_UNAVAILABLE", "NFC reading is not available on this device")
            return
        }
        
        // 既存のセッションがあれば無効化
        if let existingSession = self.session?.session {
            existingSession.invalidate()
        }
        
        // 新しいセッションを作成
        self.session = NfcSession(promise: promise)
        self.session?.startSession()
    }
      
    OnCreate {
        // 初期化処理は不要
    }
  }
}

class NfcSession: NSObject, NFCTagReaderSessionDelegate {
    var session: NFCTagReaderSession?
    var message: String?
    var promise: Promise?

    init(promise: Promise) {
        self.promise = promise
        super.init()
    }
    
    func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {
        print("tagReaderSessionDidBecomeActive")
    }
    
    func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
        print("tagReaderSession didInvalidateWithError: \(error)")
    if let promise = self.promise {
      if let readerError = error as? NFCReaderError, readerError.code == .readerSessionInvalidationErrorUserCanceled {
        // ユーザーがバツでキャンセルした場合は成功扱い（エラーを出さない）
        promise.resolve(nil)
        self.promise = nil
        self.session = nil
        return
      }
      if self.message == nil {
        promise.reject("NFC_ERROR", "NFCタグが読み取れませんでした: \(error.localizedDescription)")
      }
    }
    }
    
    func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
        print("tagReaderSession didDetect tags: \(tags)")
        
        guard let firstTag = tags.first else {
            promise?.reject("NFC_ERROR", "タグが検出されませんでした")
            session.invalidate()
            return
        }
        
        session.connect(to: firstTag) { [weak self] error in
            if let error = error {
                self?.promise?.reject("NFC_CONNECTION_ERROR", "タグへの接続に失敗しました: \(error.localizedDescription)")
                session.invalidate()
                return
            }
            
            switch firstTag {
            case .miFare(let miFareTag):
                let identifier = miFareTag.identifier
                let identifierString = identifier.map { String(format: "%02x", $0) }.joined().uppercased()
                print("MiFare Identifier: \(identifierString)")
                self?.message = identifierString
                self?.promise?.resolve(identifierString)
                session.invalidate()

            @unknown default:
                self?.promise?.reject("NFC_UNSUPPORTED_TAG", "サポートされていないタグタイプです")
                session.invalidate()
            }
        }
    }
    
    func startSession() {
        session = NFCTagReaderSession(pollingOption: .iso14443, delegate: self, queue: nil)
        session?.alertMessage = "来場者のカードをiPhoneに近づけてください"
        session?.begin()
    }
}
