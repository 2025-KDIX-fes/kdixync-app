import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Platform,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { Card, Title, Paragraph, TextInput, Button, useTheme, Banner, Chip } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { APP_CONFIG } from '../constants';
import NFCService, { NFCCardData } from '../services/nfc/NFCService';
import { ApiClient } from '../services/api/ApiClient';
import { VisitorGroup } from '../types/api';

const { width: screenWidth } = Dimensions.get('window');

// SearchResultはVisitorGroupをベースにして、表示用の追加情報を含む
interface SearchResult extends VisitorGroup {
  // 表示用の追加フィールド
  currentGame?: string;
  waitTime?: number;
  lastActivity: string;
}

export const SearchScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isNFCReading, setIsNFCReading] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [platformInfo, setPlatformInfo] = useState<{ platform: string; nfcSupported: boolean; version: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSearchType, setCurrentSearchType] = useState<'name' | 'nfc'>('name');
  const [currentSearchQuery, setCurrentSearchQuery] = useState('');
  
  // アニメーション用の値
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
  const theme = useTheme();

  const nfcService = NFCService.getInstance();

  useEffect(() => {
    // NFCサポート状況を確認
    checkNFCSupport();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      // アニメーション値をリセット（即座に実行）
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
      
      // アニメーションを開始（少し遅延を追加して確実にリセット後に実行）
      const animationTimeout = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      }, 50);
      
      // クリーンアップ
      return () => {
        clearTimeout(animationTimeout);
      };
    }, [])
  );

  const checkNFCSupport = async () => {
    const supported = nfcService.isNFCSupported();
    const info = nfcService.getPlatformInfo();
    
    setNfcSupported(supported);
    setPlatformInfo(info);
    
    if (!supported) {
      console.log('NFC is not supported on this device');
    }
  };

  const animateToResults = () => {
    // フェードアウト → スライド → フェードイン
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -screenWidth,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateToSearch = () => {
    // フェードアウト → スライド戻し → フェードイン
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleNFCCardRead = async () => {
    if (!nfcSupported) {
      Alert.alert('エラー', 'このデバイスではNFCがサポートされていません');
      return;
    }

    setIsNFCReading(true);
    
    try {
      const cardData = await nfcService.readNFCCard();
      
      if (cardData) {
        const formattedId = nfcService.formatCardId(cardData.id);
        // NFCカード読み取り後、検索を実行
        await performSearch(formattedId, 'nfc');
      } else {
        Alert.alert('エラー', 'NFCカードの読み取りに失敗しました');
      }
    } catch (error) {
      console.error('NFC read error:', error);
      Alert.alert('エラー', 'NFCカードの読み取り中にエラーが発生しました');
    } finally {
      setIsNFCReading(false);
    }
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      Alert.alert('エラー', 'グループ名を入力してください');
      return;
    }

    // グループ名での検索を実行
    performSearch(searchQuery.trim(), 'name');
  };

  const performSearch = async (query: string, type: 'name' | 'nfc') => {
    console.log('Starting search:', { query, type });
    setIsLoading(true);
    setCurrentSearchQuery(query);
    setCurrentSearchType(type);
    
    try {
      let searchResults: SearchResult[] = [];
      
      if (type === 'name') {
        console.log('Calling searchGroupsByName with query:', query);
        // グループ名で検索
        const response = await ApiClient.searchGroupsByName(query, { limit: 50 });
        
        console.log('Search response received:', {
          success: response.success,
          hasData: !!response.data,
          dataStructure: response.data ? Object.keys(response.data) : 'no data',
          dataDataType: response.data?.data ? typeof response.data.data : 'undefined',
          isArray: Array.isArray(response.data?.data),
          responseDataData: response.data?.data,
          fullResponse: response
        });
        
        if (response.success) {
          if (response.data) {
            // APIレスポンスの構造を確認して適切に処理
            let groupsArray: VisitorGroup[] = [];
            
            if (Array.isArray(response.data)) {
              // レスポンスが直接配列の場合
              console.log('Response is direct array, count:', response.data.length);
              groupsArray = response.data;
            } else if (response.data.data && Array.isArray(response.data.data)) {
              // レスポンスがネストした構造の場合
              console.log('Response is nested structure, count:', response.data.data.length);
              groupsArray = response.data.data;
            } else {
              console.warn('Unexpected response structure:', response.data);
              groupsArray = [];
            }
            
            console.log('Processing search results, count:', groupsArray.length);
            searchResults = groupsArray.map(group => ({
              ...group,
              lastActivity: formatLastActivity(group.updated_at),
              waitTime: calculateWaitTime(group.status, group.updated_at),
            }));
            console.log('Mapped search results:', searchResults);
          } else {
            console.warn('API succeeded but no data:', response);
            searchResults = [];
          }
        } else {
          console.error('API failed:', response.error);
          throw new Error(response.error?.message || 'API呼び出しに失敗しました');
        }
      } else if (type === 'nfc') {
        // NFCカードで検索
        const response = await ApiClient.getGroupByNFC(query);
        
        if (response.success && response.data) {
          searchResults = [{
            ...response.data,
            lastActivity: formatLastActivity(response.data.updated_at),
            waitTime: calculateWaitTime(response.data.status, response.data.updated_at),
          }];
        } else {
          throw new Error(response.error?.message || 'NFCカードに紐付けられたグループが見つかりませんでした');
        }
      }
      
      setSearchResults(searchResults);
      setIsSearching(true);
      animateToResults();
      
    } catch (error: any) {
      console.error('Search error caught:', {
        error,
        errorType: typeof error,
        errorMessage: error?.message,
        errorCode: error?.code,
        errorStack: error?.stack,
        query,
        type
      });
      
      let errorMessage = '検索中にエラーが発生しました';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }
      
      // ネットワークエラーの場合
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('network')) {
        errorMessage = 'ネットワーク接続を確認してください';
      }
      // 404エラーの場合
      else if (error.code === 'GROUP_NOT_FOUND' || error.message?.includes('not found')) {
        errorMessage = type === 'nfc' 
          ? 'NFCカードに紐付けられたグループが見つかりませんでした'
          : '該当するグループが見つかりませんでした';
      }
      
      console.log('Final error message to show user:', errorMessage);
      Alert.alert('検索エラー', errorMessage);
    } finally {
      console.log('Search completed, setting loading to false');
      setIsLoading(false);
    }
  };

  const handleBackToSearch = () => {
    animateToSearch();
    // アニメーション完了後に状態を変更
    setTimeout(() => {
      setIsSearching(false);
      setSearchResults([]);
      setSearchQuery('');
      setCurrentSearchQuery('');
      setCurrentSearchType('name');
    }, 500);
  };

  const handleNewSearch = () => {
    handleBackToSearch();
  };

  const handleRefresh = () => {
    if (currentSearchQuery && currentSearchType) {
      // 更新中のアニメーション
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
      
      performSearch(currentSearchQuery, currentSearchType);
    }
  };

  // 日時を時刻表示にフォーマット
  const formatDateTime = (dateTimeString: string): string => {
    try {
      const date = new Date(dateTimeString);
      const now = new Date();
      
      // 今日の日付かどうかチェック
      const isToday = date.toDateString() === now.toDateString();
      
      // 昨日かどうかチェック
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = date.toDateString() === yesterday.toDateString();
      
      if (isToday) {
        // 今日の場合は「今日 HH:MM」で表示
        return `今日 ${date.toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        })}`;
      } else if (isYesterday) {
        // 昨日の場合は「昨日 HH:MM」で表示
        return `昨日 ${date.toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        })}`;
      } else {
        // それ以外の場合は「M/D HH:MM」で表示
        return date.toLocaleString('ja-JP', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      }
    } catch (error) {
      console.error('Error formatting datetime:', error);
      return '不明';
    }
  };

  // 詳細な日時表示（秒まで含む）
  const formatDetailedDateTime = (dateTimeString: string): string => {
    try {
      const date = new Date(dateTimeString);
      return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    } catch (error) {
      console.error('Error formatting detailed datetime:', error);
      return '不明';
    }
  };

  // 最終活動時間をフォーマット（相対時間版も残す）
  const formatLastActivity = (updatedAt: string): string => {
    try {
      const updatedTime = new Date(updatedAt);
      const now = new Date();
      const diffMs = now.getTime() - updatedTime.getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMinutes / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMinutes < 1) {
        return 'たった今';
      } else if (diffMinutes < 60) {
        return `${diffMinutes}分前`;
      } else if (diffHours < 24) {
        return `${diffHours}時間前`;
      } else {
        return `${diffDays}日前`;
      }
    } catch (error) {
      console.error('Error formatting last activity:', error);
      return '不明';
    }
  };

  // 待機時間を計算
  const calculateWaitTime = (status: string, updatedAt: string): number | undefined => {
    if (status !== 'waiting') {
      return undefined;
    }
    
    try {
      const updatedTime = new Date(updatedAt);
      const now = new Date();
      const diffMs = now.getTime() - updatedTime.getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      
      // 待機時間は最低5分、最大120分として計算
      return Math.max(5, Math.min(120, diffMinutes + 10));
    } catch (error) {
      console.error('Error calculating wait time:', error);
      return undefined;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'registered':
        return '#9e9e9e';
      case 'waiting':
        return '#ff9800';
      case 'called':
        return '#ff5722';
      case 'entered':
        return '#4caf50';
      case 'completed':
        return '#2196f3';
      default:
        return '#999';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'registered':
        return '登録済み';
      case 'waiting':
        return '待機中';
      case 'called':
        return '呼び出し済み';
      case 'entered':
        return '入場済み';
      case 'completed':
        return '完了';
      default:
        return '不明';
    }
  };

  const handleGroupDetail = (groupId: string) => {
    // タップ時のアニメーション
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    
    // TODO: グループ詳細画面への遷移
    Alert.alert('詳細表示', `グループID: ${groupId} の詳細を表示します`);
  };

  // 検索結果表示モード
  if (isSearching) {
    return (
      <View style={styles.container}>
        {/* ヘッダー */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Title style={styles.headerTitle}>グループ検索</Title>
            <Paragraph style={styles.headerSubtitle}>
              グループ名またはNFCカードで検索
            </Paragraph>
          </View>
          <View style={styles.headerDecoration} />
        </View>

        {/* スクロール可能なコンテンツ */}
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* 検索条件表示 */}
          <View style={styles.section}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <Card style={styles.searchInfoCard}>
                <Card.Content style={styles.searchInfoContent}>
                  <View style={styles.searchInfoRow}>
                    <Title style={styles.searchInfoTitle}>検索条件</Title>
                  </View>
                  <Paragraph style={styles.searchQueryText}>
                    {currentSearchType === 'nfc' ? 'NFCカードID' : 'グループ名'}: {currentSearchQuery}
                  </Paragraph>
                  <View style={styles.searchActions}>
                    <Button 
                      mode="outlined" 
                      onPress={handleNewSearch}
                      style={styles.actionButton}
                      icon="arrow-left"
                    >
                      新しい検索
                    </Button>
                    <Button 
                      mode="outlined" 
                      onPress={handleRefresh}
                      style={styles.actionButton}
                      icon="refresh"
                      loading={isLoading}
                    >
                      更新
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            </Animated.View>
          </View>

          {/* 検索結果 */}
          <View style={styles.section}>
            <Title style={styles.sectionTitle}>
              検索結果 ({searchResults.length}件)
            </Title>
            
            {isLoading ? (
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Card style={styles.loadingCard}>
                  <Card.Content style={styles.loadingContent}>
                    <Paragraph style={styles.loadingText}>検索中...</Paragraph>
                  </Card.Content>
                </Card>
              </Animated.View>
            ) : searchResults.length === 0 ? (
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Card style={styles.noResultCard}>
                  <Card.Content style={styles.noResultContent}>
                    <Paragraph style={styles.noResultText}>
                      検索条件に一致するグループが見つかりませんでした
                    </Paragraph>
                    <Paragraph style={styles.noResultSubtext}>
                      検索条件を変更して再度お試しください
                    </Paragraph>
                  </Card.Content>
                </Card>
              </Animated.View>
            ) : (
              searchResults.map((result, index) => (
                <Animated.View
                  key={result.id}
                  style={{
                    transform: [{ scale: scaleAnim }],
                    opacity: fadeAnim,
                  }}
                >
                  <Card 
                    style={styles.resultCard}
                    onPress={() => handleGroupDetail(result.group_id)}
                  >
                    <Card.Content style={styles.resultContent}>
                      <View style={styles.resultHeader}>
                        <Title style={styles.groupName}>{result.group_name}</Title>
                        <Chip 
                          style={[
                            styles.statusChip,
                            { backgroundColor: getStatusColor(result.status) }
                          ]}
                          textStyle={styles.statusText}
                        >
                          {getStatusLabel(result.status)}
                        </Chip>
                      </View>
                      
                      <View style={styles.resultDetails}>
                        <View style={styles.detailRow}>
                          <Paragraph style={styles.detailLabel}>グループID:</Paragraph>
                          <Paragraph style={styles.detailValue}>{result.group_id.substring(0, 8)}...</Paragraph>
                        </View>
                        
                        <View style={styles.detailRow}>
                          <Paragraph style={styles.detailLabel}>メンバー数:</Paragraph>
                          <Paragraph style={styles.detailValue}>{result.member_count}人</Paragraph>
                        </View>
                        
                        <View style={styles.detailRow}>
                          <Paragraph style={styles.detailLabel}>待ち番号:</Paragraph>
                          <Paragraph style={styles.detailValue}>{result.queue_number}</Paragraph>
                        </View>
                        
                        {result.nfc_card_idm && (
                          <View style={styles.detailRow}>
                            <Paragraph style={styles.detailLabel}>NFCカード:</Paragraph>
                            <Paragraph style={styles.detailValue}>紐付け済み</Paragraph>
                          </View>
                        )}
                        
                        {result.status === 'waiting' && result.waitTime && (
                          <View style={styles.detailRow}>
                            <Paragraph style={styles.detailLabel}>推定待機時間:</Paragraph>
                            <Paragraph style={styles.detailValue}>約{result.waitTime}分</Paragraph>
                          </View>
                        )}
                        
                        {result.status === 'entered' && result.currentGame && (
                          <View style={styles.detailRow}>
                            <Paragraph style={styles.detailLabel}>現在のゲーム:</Paragraph>
                            <Paragraph style={styles.detailValue}>{result.currentGame}</Paragraph>
                          </View>
                        )}
                        
                        <View style={styles.detailRow}>
                          <Paragraph style={styles.detailLabel}>登録日時:</Paragraph>
                          <Paragraph style={styles.detailValue}>{formatDateTime(result.registered_at)}</Paragraph>
                        </View>
                        
                        <View style={styles.detailRow}>
                          <Paragraph style={styles.detailLabel}>最終更新:</Paragraph>
                          <Paragraph style={styles.detailValue}>{formatDateTime(result.updated_at)}</Paragraph>
                        </View>
                      </View>
                    </Card.Content>
                  </Card>
                </Animated.View>
              ))
            )}
          </View>

          {/* 下部の余白 */}
          <View style={styles.bottomSpacing} />
        </ScrollView>
      </View>
    );
  }

  // 検索フォーム表示モード
  return (
    <View style={styles.container}>
      {/* ヘッダー */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }]
          }}>
          <Title style={styles.headerTitle}>グループ検索</Title>
          <Paragraph style={styles.headerSubtitle}>
            グループ名またはNFCカードで検索
          </Paragraph>
          </Animated.View>
        </View>
        <View style={styles.headerDecoration} />
      </View>

      {/* スクロール可能なコンテンツ */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* iOS開発ビルドの説明 */}
        {Platform.OS === 'ios' && (
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Banner
              visible={true}
              actions={[]}
              style={styles.iosBanner}
            >
              📱 iOSでは開発ビルドが必要です。NFC機能を使用するには、Xcodeでビルドしてください。
            </Banner>
          </Animated.View>
        )}

        {/* 検索フォーム */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>検索条件</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={styles.searchCard}>
              <Card.Content style={styles.searchCardContent}>
                {/* グループ名入力ボックス */}
                <TextInput
                  label="グループ名"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  mode="outlined"
                  style={styles.searchInput}
                  left={<TextInput.Icon icon="account-group" />}
                  placeholder="グループ名を入力してください"
                  returnKeyType="search"
                  onSubmitEditing={handleSearch}
                />
                
                {/* 検索ボタン（グループ名検索用） */}
                <Button
                  mode="contained"
                  onPress={handleSearch}
                  disabled={!searchQuery.trim() || isNFCReading}
                  style={styles.searchButton}
                  buttonColor="#000"
                  textColor="#fff"
                >
                  グループ名で検索
                </Button>
                
                {/* NFC読み取りボタン（読み取り後直接検索） */}
                <Button
                  mode="outlined"
                  onPress={handleNFCCardRead}
                  loading={isNFCReading}
                  disabled={isNFCReading || !nfcSupported}
                  style={styles.nfcButton}
                  icon="nfc"
                >
                  {isNFCReading ? '読み取り中...' : 'NFCカードで検索'}
                </Button>

                {/* NFCサポート状況の表示 */}
                <View style={styles.nfcStatus}>
                  <Paragraph style={[
                    styles.nfcStatusText,
                    { color: nfcSupported ? '#4caf50' : '#f44336' }
                  ]}>
                    {nfcSupported ? '✅ NFC対応済み' : '❌ NFC非対応'}
                  </Paragraph>
                  {platformInfo && (
                    <Paragraph style={styles.platformInfo}>
                      プラットフォーム: {platformInfo.platform} {platformInfo.version}
                    </Paragraph>
                  )}
                  {!nfcSupported && Platform.OS === 'ios' && (
                    <Paragraph style={styles.nfcStatusSubtext}>
                      iOS 13以上が必要です。開発ビルドでNFC機能を使用できます。
                    </Paragraph>
                  )}
                  {!nfcSupported && Platform.OS === 'android' && (
                    <Paragraph style={styles.nfcStatusSubtext}>
                      このデバイスではNFCが使用できません
                    </Paragraph>
                  )}
                </View>
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* 検索の使い方説明 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>検索の使い方</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={styles.helpCard}>
              <Card.Content style={styles.helpCardContent}>
                <Paragraph style={styles.helpText}>
                  1. グループ名を入力して「グループ名で検索」ボタンを押す
                </Paragraph>
                <Paragraph style={styles.helpText}>
                  2. または「NFCカードで検索」ボタンを押してNFCカードを読み取る
                </Paragraph>
                <Paragraph style={styles.helpText}>
                  3. 検索結果が同じ画面内で表示されます
                </Paragraph>
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* 下部の余白 */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    backgroundColor: '#000',
    paddingTop: 50,
    paddingBottom: 40,
    position: 'relative',
  },
  headerContent: {
    paddingHorizontal: 20,
    zIndex: 2,
  },
  headerDecoration: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  headerTitle: {
    fontSize: 35,
    fontWeight: '700',
    paddingTop: 5,
    color: '#fff',
    textAlignVertical: 'center',
    lineHeight: 45,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#ccc',
    fontWeight: '400',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  iosBanner: {
    margin: 20,
    backgroundColor: '#fff3cd',
    borderColor: '#ffeaa7',
    borderWidth: 1,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#000',
  },
  searchCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  searchCardContent: {
    padding: 20,
  },
  searchInput: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
  },
  searchButton: {
    marginBottom: 16,
    borderRadius: 8,
    elevation: 0,
  },
  nfcButton: {
    marginBottom: 16,
    borderColor: '#000',
    borderWidth: 2,
  },
  nfcStatus: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    alignItems: 'center',
  },
  nfcStatusText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  platformInfo: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  nfcStatusSubtext: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  helpCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  helpCardContent: {
    padding: 20,
  },
  helpText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
    lineHeight: 24,
  },
  bottomSpacing: {
    height: 20,
  },
  searchInfoCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  searchInfoContent: {
    padding: 20,
  },
  searchInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  searchTypeChip: {
    backgroundColor: '#000',
  },
  searchQueryText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  searchActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
    borderColor: '#000',
    borderWidth: 2,
  },
  loadingCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  loadingContent: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#999',
  },
  noResultCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  noResultContent: {
    padding: 40,
    alignItems: 'center',
  },
  noResultText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 8,
  },
  noResultSubtext: {
    fontSize: 14,
    color: '#ccc',
    textAlign: 'center',
  },
  resultCard: {
    marginBottom: 16,
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  resultContent: {
    padding: 20,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  groupName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    flex: 1,
    marginRight: 12,
  },
  statusChip: {
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  resultDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#000',
    fontWeight: '600',
  },
}); 