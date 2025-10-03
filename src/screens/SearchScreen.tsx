import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  ScrollView,
  Animated,
  Dimensions,
  PanResponder,
} from 'react-native';
import { Card, Title, Paragraph, TextInput, Button, useTheme, Chip, Icon, ActivityIndicator } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useThemeStore } from '../store/themeStore';
import { APP_CONFIG } from '../constants';
import NFCService, { NFCCardData } from '../services/nfc/NFCService';
import { ApiClient } from '../services/api/ApiClient';
import { VisitorGroup } from '../types/api';

const { width: screenWidth } = Dimensions.get('window');

// ゲーム名の日本語マッピング
const GAME_NAMES = {
  CodeHunter: 'Code Hunter',
  BugSweeper: 'Bug Sweeper',
  ClassroomFinder: '教室どこですか？',
  DataHunting: 'データハンティング',
  NazotokiRush: '謎解きラッシュ',
} as const;

// ゲームのアイコンマッピング
const GAME_ICONS = {
  CodeHunter: 'code-tags',
  BugSweeper: 'bug',
  ClassroomFinder: 'school',
  DataHunting: 'database-search',
  NazotokiRush: 'puzzle',
} as const;

// SearchResultはVisitorGroupをベースにして、表示用の追加情報を含む
interface SearchResult extends VisitorGroup {
  // 表示用の追加フィールド
  currentGame?: string;
  waitTime?: number;
  lastActivity: string;
}

export const SearchScreen: React.FC = () => {
  const { headerBackgroundColor, isDark } = useThemeStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isNFCReading, setIsNFCReading] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSearchType, setCurrentSearchType] = useState<'name' | 'nfc'>('name');
  const [currentSearchQuery, setCurrentSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  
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
    const supported = await nfcService.isNFCSupported();
    setNfcSupported(supported);
    
    if (!supported) {
      console.log('NFC is not supported on this device');
    }
  };

  const animateToResults = () => {
    // より速いアニメーションで結果表示に遷移
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateToSearch = () => {
    // より速いアニメーションで検索画面に戻る
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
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
        // キャンセル時（null）は何もしない
        console.log('NFC read canceled by user – no alert shown');
      }
    } catch (error: any) {
      console.error('NFC read error:', error);
      // iOSキャンセル時のメッセージを抑止
      const msg = String(error?.message || '');
      if (msg.includes('invalidated by user') || msg.includes('User canceled') || msg.includes('User canceled')) {
        console.log('NFC read canceled (caught) – suppressing alert');
        return;
      }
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
    
    // 即座に検索画面に遷移
    setIsSearching(true);
    animateToResults();
    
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
      setExpandedGroups(new Set());
    }, 250);
  };

  // iOS風スワイプ戻りジェスチャー用のPanResponder
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // 左端からのスワイプのみを検出（iOS風）
        const isLeftEdge = evt.nativeEvent.pageX < 20;
        const isHorizontalSwipe = Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
        const isRightwardSwipe = gestureState.dx > 0;
        const hasMinimumDistance = Math.abs(gestureState.dx) > 10;
        
        return isLeftEdge && isHorizontalSwipe && isRightwardSwipe && hasMinimumDistance;
      },
      onPanResponderGrant: () => {
        // スワイプ開始時の処理
      },
      onPanResponderMove: (evt, gestureState) => {
        // iOS風のスワイプ中は画面を少し右に移動（追従）
        const progress = Math.min(gestureState.dx / screenWidth, 1);
        const limitedMovement = Math.min(gestureState.dx * 0.3, screenWidth * 0.1); // 最大10%まで移動
        slideAnim.setValue(limitedMovement);
        fadeAnim.setValue(1 - progress * 0.2); // 少しフェードアウト
      },
      onPanResponderRelease: (evt, gestureState) => {
        // iOS風のスワイプ終了処理
        const velocity = gestureState.vx;
        const distance = gestureState.dx;
        const progress = distance / screenWidth;
        
        // iOS風の判定ロジック
        const shouldGoBack = 
          progress > 0.3 || // 30%以上スワイプ
          (velocity > 0.5 && distance > 50); // 高速スワイプ
        
        if (shouldGoBack) {
          // 戻るアニメーション
          Animated.parallel([
            Animated.timing(slideAnim, {
              toValue: screenWidth,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            handleBackToSearch();
          });
        } else {
          // 元の位置に戻すアニメーション
          Animated.parallel([
            Animated.spring(slideAnim, {
              toValue: 0,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(fadeAnim, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
    })
  ).current;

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

  // ゲームプレイ状況を取得するヘルパー関数
  const getGamePlayStatus = (group: VisitorGroup) => {
    return {
      CodeHunter: group.codehunter_played,
      BugSweeper: group.bugsweeper_played,
      ClassroomFinder: group.classroomfinder_played,
      DataHunting: group.datahunting_played,
      NazotokiRush: group.nazotokirush_played,
    };
  };

  // プレイ済みゲーム数を取得
  const getPlayedGamesCount = (group: VisitorGroup): number => {
    const status = getGamePlayStatus(group);
    return Object.values(status).filter(played => played).length;
  };

  // 総ゲーム数を取得
  const getTotalGamesCount = (): number => {
    return Object.keys(GAME_NAMES).length;
  };

  // グループの展開/折りたたみを制御
  const toggleGroupExpansion = (groupId: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  };

  // グループが展開されているかチェック
  const isGroupExpanded = (groupId: string): boolean => {
    return expandedGroups.has(groupId);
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
    
    // グループの展開/折りたたみを切り替え
    toggleGroupExpansion(groupId);
  };

  // コンパクト表示用のグループカードコンポーネント
  const CompactGroupCard: React.FC<{ result: SearchResult }> = ({ result }) => {
    const isExpanded = isGroupExpanded(result.group_id);
    
    return (
      <Card 
        style={styles.compactResultCard}
        onPress={() => handleGroupDetail(result.group_id)}
      >
        <Card.Content style={styles.compactResultContent}>
          <View style={styles.compactHeader}>
            <View style={styles.compactMainInfo}>
              <View style={styles.compactTitleRow}>
                <Title style={styles.compactGroupName}>{result.group_name}</Title>
                <Chip 
                  style={[
                    styles.compactStatusChip,
                    { backgroundColor: getStatusColor(result.status) }
                  ]}
                  textStyle={styles.compactStatusText}
                >
                  {getStatusLabel(result.status)}
                </Chip>
              </View>
              <Paragraph style={styles.compactMemberCount}>
                {result.member_count}名
              </Paragraph>
              <Paragraph style={styles.compactGroupId}>
                ID: {result.group_id}
              </Paragraph>
            </View>
            <View style={styles.compactRightInfo}>
              <Icon 
                source={isExpanded ? 'chevron-up' : 'chevron-down'} 
                size={20} 
                color="#666" 
              />
            </View>
          </View>
        </Card.Content>
      </Card>
    );
  };

  // 詳細表示用のコンポーネント
  const DetailedGroupInfo: React.FC<{ result: SearchResult }> = ({ result }) => {
    return (
      <Animated.View style={styles.detailedInfoContainer}>
        <View style={styles.detailedInfoContent}>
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
          
          {/* ゲームプレイ状況表示 */}
          <GameStatusDisplay group={result} />
        </View>
      </Animated.View>
    );
  };

  // ゲームプレイ状況表示コンポーネント
  const GameStatusDisplay: React.FC<{ group: VisitorGroup }> = ({ group }) => {
    const gameStatus = getGamePlayStatus(group);
    const playedCount = getPlayedGamesCount(group);
    const totalCount = getTotalGamesCount();
    const completionRate = Math.round((playedCount / totalCount) * 100);

    return (
      <View style={styles.gameStatusContainer}>
        <View style={styles.gameStatusHeader}>
          <Paragraph style={styles.gameStatusTitle}>ゲームプレイ状況</Paragraph>
          <Chip 
            style={styles.completionChip}
            textStyle={styles.completionText}
          >
            {playedCount}/{totalCount} ({completionRate}%)
          </Chip>
        </View>
        
        <View style={styles.gameStatusRow}>
          {Object.entries(GAME_NAMES).map(([gameKey, gameName]) => {
            const isPlayed = gameStatus[gameKey as keyof typeof gameStatus];
            const iconName = GAME_ICONS[gameKey as keyof typeof GAME_ICONS];
            
            return (
              <View key={gameKey} style={[
                styles.gameStatusItem,
                { 
                  borderColor: isPlayed ? '#000' : '#e0e0e0',
                  backgroundColor: isPlayed ? '#f8f9fa' : '#fff'
                }
              ]}>
                <View style={[
                  styles.gameStatusIcon,
                  { backgroundColor: isPlayed ? '#4caf50' : '#e0e0e0' }
                ]}>
                  <Icon 
                    source={iconName} 
                    size={14} 
                    color={isPlayed ? '#fff' : '#666'} 
                  />
                </View>
                <Paragraph style={[
                  styles.gameStatusText,
                  { color: isPlayed ? '#000' : '#666' }
                ]}>
                  {gameName}
                </Paragraph>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  // 検索結果表示モード
  if (isSearching) {
    return (
      <Animated.View 
        style={[
          styles.container,
          {
            transform: [{ translateX: slideAnim }],
            opacity: fadeAnim,
          }
        ]}
        {...panResponder.panHandlers}
      >
          {/* ヘッダー */}
          <View style={[styles.header, { backgroundColor: headerBackgroundColor }]}>
            <View style={styles.headerContent}>
              <Title style={[styles.headerTitle, { color: '#ffffff' }]}>グループ検索</Title>
              <Paragraph style={[styles.headerSubtitle, { color: '#cccccc' }]}>
                グループ名またはNFCカードで検索
              </Paragraph>
            </View>
            <View style={[styles.headerDecoration, { backgroundColor: theme.colors.background }]} />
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
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#000" />
                <Paragraph style={styles.loadingText}>検索中...</Paragraph>
              </View>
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
                  key={result.group_id}
                  style={{
                    transform: [{ scale: scaleAnim }],
                    opacity: fadeAnim,
                  }}
                >
                  <View style={styles.groupItemContainer}>
                    {/* コンパクト表示 */}
                    <CompactGroupCard result={result} />
                    
                    {/* 詳細表示（展開時のみ） */}
                    {isGroupExpanded(result.group_id) && (
                      <DetailedGroupInfo result={result} />
                    )}
                  </View>
                </Animated.View>
              ))
            )}
          </View>

          {/* 下部の余白 */}
          <View style={styles.bottomSpacing} />
          </ScrollView>
        </Animated.View>
    );
  }

  // 検索フォーム表示モード
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* ステータスバー */}
      <StatusBar style={isDark ? 'dark' : 'light'} />
      
      {/* ヘッダー */}
      <View style={[styles.header, { backgroundColor: headerBackgroundColor }]}>
        <View style={styles.headerContent}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }]
          }}>
          <Title style={[styles.headerTitle, { color: '#ffffff' }]}>グループ検索</Title>
          <Paragraph style={[styles.headerSubtitle, { color: '#cccccc' }]}>
            グループ名またはNFCカードで検索
          </Paragraph>
          </Animated.View>
        </View>
        <View style={[styles.headerDecoration, { backgroundColor: theme.colors.background }]} />
      </View>

      {/* スクロール可能なコンテンツ */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
        scrollEnabled={false}
      >
        

        {/* 検索フォーム */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>検索条件</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.searchCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.searchCardContent}>
                {/* グループ名入力ボックス */}
                <TextInput
                  label="グループ名"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  mode="outlined"
                  style={[styles.searchInput, { backgroundColor: theme.colors.surface }]}
                  left={<TextInput.Icon icon="account-group" />}
                  placeholder="グループ名を入力してください"
                  returnKeyType="search"
                  onSubmitEditing={handleSearch}
                  onEndEditing={handleSearch}
                  blurOnSubmit={true}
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

                {/* NFCサポート状況の表示は非表示に変更 */}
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
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>検索の使い方</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.helpCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.helpCardContent}>
                <Paragraph style={[styles.helpText, { color: theme.dark ? '#ffffff' : '#333' }]}>
                  1. グループ名を入力して「グループ名で検索」ボタンを押す
                </Paragraph>
                <Paragraph style={[styles.helpText, { color: theme.dark ? '#ffffff' : '#333' }]}>
                  2. または「NFCカードで検索」ボタンを押してNFCカードを読み取る
                </Paragraph>
                <Paragraph style={[styles.helpText, { color: theme.dark ? '#ffffff' : '#333' }]}>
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  headerTitle: {
    fontSize: 35,
    fontWeight: '700',
    paddingTop: 5,
    textAlignVertical: 'center',
    lineHeight: 45,
  },
  headerSubtitle: {
    fontSize: 15,
    fontWeight: '400',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  searchCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  searchCardContent: {
    padding: 20,
  },
  searchInput: {
    marginBottom: 16,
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
  
  helpCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    fontWeight: '500',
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
  // ゲームプレイ状況表示用スタイル
  gameStatusContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  gameStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gameStatusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  completionChip: {
    backgroundColor: '#e3f2fd',
  },
  completionText: {
    color: '#1976d2',
    fontSize: 12,
    fontWeight: '600',
  },
  gameStatusRow: {
    flexDirection: 'column',
    gap: 6,
  },
  gameStatusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
  },
  gameStatusIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  gameStatusText: {
    fontSize: 11,
    fontWeight: '500',
    marginRight: 4,
  },
  // アコーディオン形式用のスタイル
  groupItemContainer: {
    marginBottom: 12,
  },
  compactResultCard: {
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  compactResultContent: {
    padding: 16,
  },
  compactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compactMainInfo: {
    flex: 1,
    marginRight: 12,
  },
  compactTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  compactGroupName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    flex: 1,
    marginRight: 8,
  },
  compactStatusChip: {
    borderRadius: 16,
  },
  compactStatusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  compactMemberCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  compactRightInfo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactGroupId: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace',
    lineHeight: 12,
  },
  detailedInfoContainer: {
    backgroundColor: '#f8f9fa',
    borderLeftWidth: 3,
    borderLeftColor: '#000000',
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  detailedInfoContent: {
    padding: 16,
    gap: 8,
  },
}); 