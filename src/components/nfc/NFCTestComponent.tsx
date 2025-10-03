import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NFCService, NFCCardData } from '../../services/nfc';

export const NFCTestComponent: React.FC = () => {
  const [isReading, setIsReading] = useState(false);
  const [cardData, setCardData] = useState<NFCCardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nfcSupported, setNfcSupported] = useState<boolean | null>(null);

  const nfcService = NFCService.getInstance();

  // NFC サポート状況を確認
  React.useEffect(() => {
    const checkSupport = async () => {
      try {
        const supported = await nfcService.isNFCSupported();
        setNfcSupported(supported);
      } catch (error) {
        console.error('NFC support check error:', error);
        setNfcSupported(false);
      }
    };
    checkSupport();
  }, [nfcService]);

  const handleReadNFC = useCallback(async () => {
    try {
      const isSupported = await nfcService.isNFCSupported();
      if (!isSupported) {
        Alert.alert('エラー', 'このデバイスはNFCをサポートしていません');
        return;
      }

      if (nfcService.isNFCReading()) {
        Alert.alert('警告', 'NFC読み取りは既に実行中です');
        return;
      }

      setIsReading(true);
      setError(null);
      setCardData(null);

      const data = await nfcService.readNFCCard(30000); // 30秒タイムアウト
      setCardData(data);
      
      if (data) {
        Alert.alert(
          'NFC読み取り成功',
          `カードID: ${data.id}\nタイプ: ${data.type}`,
          [{ text: 'OK' }]
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      Alert.alert('NFC読み取りエラー', errorMessage);
    } finally {
      setIsReading(false);
    }
  }, [nfcService]);

  const handleCancelRead = useCallback(async () => {
    try {
      await nfcService.finishSession();
      setIsReading(false);
      Alert.alert('キャンセル', 'NFC読み取りをキャンセルしました');
    } catch (err) {
      console.error('Cancel error:', err);
    }
  }, [nfcService]);

  const renderCardData = () => {
    if (!cardData) return null;

    return (
      <View style={styles.cardDataContainer}>
        <Text style={styles.cardDataTitle}>読み取り結果:</Text>
        <Text style={styles.cardDataText}>ID: {cardData.id}</Text>
        <Text style={styles.cardDataText}>タイプ: {cardData.type}</Text>
        <Text style={styles.cardDataText}>読み取り可能: {cardData.readable ? 'はい' : 'いいえ'}</Text>
        
        {cardData.records && cardData.records.length > 0 && (
          <>
            <Text style={styles.recordsTitle}>レコード:</Text>
            {cardData.records.map((record, index) => (
              <View key={index} style={styles.recordContainer}>
                <Text style={styles.recordText}>タイプ: {record.type}</Text>
                <Text style={styles.recordText}>値: {record.value}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    );
  };

  const renderError = () => {
    if (!error) return null;

    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>エラー: {error}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>NFC読み取りテスト</Text>
      
      <Text style={styles.supportText}>
        NFCサポート: {nfcSupported === null ? '確認中...' : nfcSupported ? 'はい' : 'いいえ'}
      </Text>

      {nfcService.requiresDevelopmentBuild() && (
        <Text style={styles.warningText}>
          ⚠️ iOS では開発ビルドが必要です
        </Text>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, isReading && styles.buttonDisabled]}
          onPress={handleReadNFC}
          disabled={isReading}
        >
          {isReading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.buttonText}>読み取り中...</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>NFCを読み取る</Text>
          )}
        </TouchableOpacity>

        {isReading && (
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={handleCancelRead}
          >
            <Text style={styles.buttonText}>キャンセル</Text>
          </TouchableOpacity>
        )}
      </View>

      {renderError()}
      {renderCardData()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  supportText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    color: '#666',
  },
  warningText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    color: '#ff6b35',
    backgroundColor: '#fff3e0',
    padding: 10,
    borderRadius: 8,
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  cancelButton: {
    backgroundColor: '#ff3b30',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 14,
    textAlign: 'center',
  },
  cardDataContainer: {
    backgroundColor: '#e8f5e8',
    padding: 15,
    borderRadius: 10,
  },
  cardDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#2e7d32',
  },
  cardDataText: {
    fontSize: 14,
    marginBottom: 5,
    color: '#333',
  },
  recordsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 5,
    color: '#2e7d32',
  },
  recordContainer: {
    backgroundColor: '#f1f8e9',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  recordText: {
    fontSize: 12,
    color: '#333',
  },
});

export default NFCTestComponent;
