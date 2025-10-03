import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  Text,
  RefreshControl,
  Alert,
} from 'react-native';
import { Card, Title, Paragraph, useTheme, ActivityIndicator } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useThemeStore } from '../store/themeStore';
import { APP_CONFIG } from '../constants';
import { ApiClient } from '../services/api/ApiClient';
import { RealtimeAnalytics, GameSystemsHealth, OccupancyStatus } from '../types/api';
import { Logger } from '../utils/logger';

export const StatusScreen: React.FC = () => {
  const { headerBackgroundColor, isDark } = useThemeStore();
  const theme = useTheme();
  
  // アニメーション用の値
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  // 状態管理
  const [realtimeData, setRealtimeData] = useState<RealtimeAnalytics | null>(null);
  const [gameHealth, setGameHealth] = useState<GameSystemsHealth | null>(null);
  const [occupancy, setOccupancy] = useState<OccupancyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // データ取得関数
  const fetchStatusData = async (isRefresh = false) => {
    let timeoutId: NodeJS.Timeout | null = null;
    
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      // タイムアウト処理（15秒）
      timeoutId = setTimeout(() => {
        if (isRefresh) {
          Logger.warn('STATUS_SCREEN', 'Data fetch timeout, resetting refreshing state');
          setRefreshing(false);
        } else {
          Logger.warn('STATUS_SCREEN', 'Data fetch timeout, resetting loading state');
          setLoading(false);
        }
      }, 15000);

      Logger.info('STATUS_SCREEN', 'Fetching status data', { isRefresh });

      // まず基本的なヘルスチェックを試す
      Logger.info('STATUS_SCREEN', 'Testing basic health check first');
      const basicHealthResponse = await ApiClient.healthCheck();
      Logger.info('STATUS_SCREEN', 'Basic health check result', {
        success: basicHealthResponse.success,
        data: basicHealthResponse.data,
        error: basicHealthResponse.error,
      });

      // 並行してAPIを呼び出し
      const [analyticsResponse, healthResponse, occupancyResponse] = await Promise.all([
        ApiClient.getRealtimeAnalytics(),
        ApiClient.getGameSystemsHealth(),
        ApiClient.getVenueOccupancy(),
      ]);

      Logger.info('STATUS_SCREEN', 'API responses received', {
        analyticsSuccess: analyticsResponse.success,
        healthSuccess: healthResponse.success,
        occupancySuccess: occupancyResponse.success,
        analyticsData: analyticsResponse.data,
        healthData: healthResponse.data,
        occupancyData: occupancyResponse.data,
        analyticsError: analyticsResponse.error,
        healthError: healthResponse.error,
        occupancyError: occupancyResponse.error,
      });

      // データを設定
      if (analyticsResponse.success && analyticsResponse.data) {
        setRealtimeData(analyticsResponse.data);
        Logger.info('STATUS_SCREEN', 'Realtime data set successfully');
      } else {
        Logger.warn('STATUS_SCREEN', 'Realtime data not available, using fallback');
        // フォールバックデータを設定
        setRealtimeData({
          timestamp: new Date().toISOString(),
          active_groups: 0,
          total_groups: 0,
          games_in_progress: 0,
          games_completed: 0,
          venue_occupancy: {
            current: 0,
            max: 50,
            percentage: 0,
          },
          game_statistics: [],
          recent_actions: [],
        });
      }

      if (healthResponse.success && healthResponse.data) {
        setGameHealth(healthResponse.data);
        Logger.info('STATUS_SCREEN', 'Game health data set successfully');
      } else {
        Logger.warn('STATUS_SCREEN', 'Game health data not available, using fallback');
        // フォールバックデータを設定
        setGameHealth({
          overall_status: 'unhealthy',
          timestamp: new Date().toISOString(),
          response_time_ms: 0,
          database: {
            status: 'unhealthy',
            latency_ms: 0,
          },
          games: {},
          requestId: 'fallback',
        });
      }

      if (occupancyResponse.success && occupancyResponse.data) {
        setOccupancy(occupancyResponse.data);
        Logger.info('STATUS_SCREEN', 'Occupancy data set successfully');
      } else {
        Logger.warn('STATUS_SCREEN', 'Occupancy data not available, using fallback');
        // フォールバックデータを設定
        setOccupancy({
          max_capacity: 50,
          current_occupancy: 0,
          occupancy_percentage: 0,
          updated_at: new Date().toISOString(),
        });
      }

      // エラーチェック
      const errors = [];
      if (!analyticsResponse.success) {
        errors.push('リアルタイム統計');
        Logger.error('STATUS_SCREEN', 'Analytics API failed', analyticsResponse.error);
      }
      if (!healthResponse.success) {
        errors.push('ゲームシステム状況');
        Logger.error('STATUS_SCREEN', 'Health API failed', healthResponse.error);
      }
      if (!occupancyResponse.success) {
        errors.push('会場状況');
        Logger.error('STATUS_SCREEN', 'Occupancy API failed', occupancyResponse.error);
      }

      if (errors.length > 0) {
        const errorMessage = `${errors.join('、')}の取得に失敗しました。フォールバックデータを表示しています。`;
        Logger.error('STATUS_SCREEN', 'API errors detected', { errors, errorMessage });
        setError(errorMessage);
      } else {
        Logger.info('STATUS_SCREEN', 'All APIs succeeded');
        setError(null); // エラーをクリア
      }

    } catch (err) {
      Logger.error('STATUS_SCREEN', 'Error fetching status data', err);
      setError('データの取得中にエラーが発生しました');
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      // リフレッシュ状態をリセット（ページフォーカス時）
      setRefreshing(false);
      
      // アニメーション値をリセット（即座に実行）
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
      
      // アニメーションを開始（少し遅延を追加して確実にリセット後に実行）
      const animationTimeout = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]).start();
      }, 50);

      // データを取得
      fetchStatusData();
      
      // クリーンアップ
      return () => {
        clearTimeout(animationTimeout);
        // ページを離れる時もリフレッシュ状態をリセット
        setRefreshing(false);
      };
    }, [])
  );

  // リフレッシュ処理
  const onRefresh = () => {
    // 既にリフレッシュ中の場合は何もしない
    if (refreshing) {
      return;
    }
    
    // タイムアウト処理を追加（10秒でタイムアウト）
    const refreshTimeout = setTimeout(() => {
      if (refreshing) {
        Logger.warn('STATUS_SCREEN', 'Refresh timeout, resetting refreshing state');
        setRefreshing(false);
      }
    }, 10000);
    
    fetchStatusData(true).finally(() => {
      clearTimeout(refreshTimeout);
    });
  };

  // リアルタイム更新（30秒間隔）
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading && !refreshing) {
        Logger.info('STATUS_SCREEN', 'Auto-refreshing status data');
        fetchStatusData(true);
      }
    }, 30000); // 30秒間隔

    return () => clearInterval(interval);
  }, [loading, refreshing]);

  // データの計算
  const todaySummary = realtimeData ? {
    totalGroups: realtimeData.total_groups,
    totalPeople: realtimeData.venue_occupancy.current,
    completedGames: realtimeData.games_completed,
    averageWaitTime: Math.round(realtimeData.venue_occupancy.percentage),
  } : {
    totalGroups: 0,
    totalPeople: 0,
    completedGames: 0,
    averageWaitTime: 0,
  };

  // ゲーム稼働状況の計算
  const gameStatus = gameHealth && gameHealth.games && Object.keys(gameHealth.games).length > 0 
    ? Object.entries(gameHealth.games).map(([gameName, gameData]) => {
    const gameDisplayNames: Record<string, { name: string; description: string }> = {
      'CodeHunter': { name: 'コードハンター', description: 'プログラミングの謎を解いて進むゲーム' },
      'BugSweeper': { name: 'バグスイーパー', description: 'バグを見つけて修正するゲーム' },
      'ClassroomFinder': { name: '講義室、どこですか？', description: '隠された教室を探す謎解きゲーム' },
      'DataHunting': { name: 'データハンティング', description: 'データを収集・分析するゲーム' },
      'NazotokiRush': { name: '謎解きラッシュ', description: '制限時間内に謎を解くゲーム' },
    };

    const displayInfo = gameDisplayNames[gameName] || { name: gameName, description: 'ゲーム' };
    
    const getStatusText = (status: string, recentActivity: boolean) => {
      if (status === 'healthy' && recentActivity) return '稼働中';
      if (status === 'healthy' && !recentActivity) return '待機中';
      if (status === 'unhealthy') return 'エラー';
      return '不明';
    };

    const getLastUpdateText = (lastActivity?: string) => {
      if (!lastActivity) return 'データなし';
      const now = new Date();
      const lastUpdate = new Date(lastActivity);
      const diffMinutes = Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60));
      if (diffMinutes < 1) return '1分前';
      if (diffMinutes < 60) return `${diffMinutes}分前`;
      const diffHours = Math.floor(diffMinutes / 60);
      return `${diffHours}時間前`;
    };

    return {
      name: displayInfo.name,
      description: displayInfo.description,
      machine1: {
        status: getStatusText(gameData.status, gameData.recent_activity),
        lastUpdate: getLastUpdateText(gameData.last_activity),
      },
      machine2: {
        status: getStatusText(gameData.status, gameData.recent_activity),
        lastUpdate: getLastUpdateText(gameData.last_activity),
      },
    };
  }) : [
    // フォールバック用のデフォルトゲーム状況
    {
      name: 'システム状況',
      description: 'APIからデータを取得中です',
      machine1: {
        status: 'データ取得中',
        lastUpdate: '確認中',
      },
      machine2: {
        status: 'データ取得中',
        lastUpdate: '確認中',
      },
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case '稼働中':
        return '#4caf50';
      case '待機中':
        return '#2196f3';
      case '準備中':
        return '#ff9800';
      case 'メンテナンス':
        return '#ff9800';
      case 'エラー':
        return '#f44336';
      case 'データ取得中':
        return '#9c27b0';
      case '不明':
        return '#607d8b';
      default:
        return '#999';
    }
  };

  // ローディング表示
  if (loading && !realtimeData && !gameHealth && !occupancy) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: headerBackgroundColor }]}>
          <View style={styles.headerContent}>
            <Title style={[styles.headerTitle, { color: '#ffffff' }]}>会場状況</Title>
            <Paragraph style={[styles.headerSubtitle, { color: '#cccccc' }]}>
              リアルタイムでの会場とゲームの状況
            </Paragraph>
          </View>
          <View style={[styles.headerDecoration, { backgroundColor: theme.colors.background }]} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>データを読み込み中...</Text>
        </View>
      </View>
    );
  }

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
            <Title style={[styles.headerTitle, { color: '#ffffff' }]}>会場状況</Title>
            <Paragraph style={[styles.headerSubtitle, { color: '#cccccc' }]}>
              リアルタイムでの会場とゲームの状況
            </Paragraph>
          </Animated.View>
        </View>
        <View style={[styles.headerDecoration, { backgroundColor: theme.colors.background }]} />
      </View>

      {/* エラー表示 */}
      {error && (
        <View style={[styles.errorContainer, { backgroundColor: theme.colors.errorContainer, borderLeftColor: theme.colors.error }]}>
          <Text style={[styles.errorText, { color: theme.colors.onErrorContainer }]}>{error}</Text>
        </View>
      )}

      {/* スクロール可能なコンテンツ */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* 今日のサマリー */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>今日の統計情報</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.summaryCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.summaryContent}>
                <View style={styles.summaryGrid}>
                  <View style={styles.summaryItem}>
                    <Title style={[styles.summaryNumber, { color: theme.colors.onSurface }]}>{todaySummary.totalGroups}</Title>
                    <Paragraph style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>総グループ数</Paragraph>
                  </View>
                  <View style={styles.summaryItem}>
                    <Title style={[styles.summaryNumber, { color: theme.colors.onSurface }]}>{todaySummary.totalPeople}</Title>
                    <Paragraph style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>総来場者数</Paragraph>
                  </View>
                  <View style={styles.summaryItem}>
                    <Title style={[styles.summaryNumber, { color: theme.colors.onSurface }]}>{todaySummary.averageWaitTime}</Title>
                    <Paragraph style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>平均待機時間（分）</Paragraph>
                  </View>
                </View>
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* ゲーム稼働状況 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>ゲーム稼働状況</Title>
          </Animated.View>
          {gameStatus.map((game, index) => (
            <Animated.View
              key={game.name}
              style={{
                opacity: fadeAnim,
                transform: [{ 
                  translateY: slideAnim
                }, { 
                  scale: scaleAnim 
                }],
              }}
            >
              <Card style={[styles.gameStatusCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
                <Card.Content style={styles.gameStatusContent}>
                  {/* ゲーム名と説明 */}
                  <View style={styles.gameHeader}>
                    <Title style={[styles.gameName, { color: theme.colors.onSurface }]}>{game.name}</Title>
                    <Paragraph style={[styles.gameDescription, { color: theme.colors.onSurfaceVariant }]}>{game.description}</Paragraph>
                  </View>
                  
                  {/* マシン情報 */}
                  <View style={styles.machinesContainer}>
                    {/* マシン1 */}
                    <View style={[styles.machineCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
                      <View style={styles.machineHeader}>
                        <Paragraph style={[styles.machineLabel, { color: theme.colors.onSurface }]}>マシン1</Paragraph>
                      </View>
                      <View style={styles.machineStatus}>
                        <View style={[
                          styles.statusBadge,
                          { backgroundColor: getStatusColor(game.machine1.status) }
                        ]}>
                          <Paragraph style={styles.statusText}>
                            {game.machine1.status}
                          </Paragraph>
                        </View>
                      </View>
                    </View>
                    
                    {/* マシン2 */}
                    <View style={[styles.machineCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
                      <View style={styles.machineHeader}>
                        <Paragraph style={[styles.machineLabel, { color: theme.colors.onSurface }]}>マシン2</Paragraph>
                      </View>
                      <View style={styles.machineStatus}>
                        <View style={[
                          styles.statusBadge,
                          { backgroundColor: getStatusColor(game.machine2.status) }
                        ]}>
                          <Paragraph style={styles.statusText}>
                            {game.machine2.status}
                          </Paragraph>
                        </View>
                      </View>
                    </View>
                  </View>
                  
                  {/* 最終更新 */}
                  <View style={styles.gameFooter}>
                    <Text style={[styles.lastUpdateLabel, { color: theme.colors.onSurfaceVariant }]}>最終更新: {game.machine1.lastUpdate}</Text>
                  </View>
                </Card.Content>
              </Card>
            </Animated.View>
          ))}
        </View>

        {/* デバッグ情報（開発時のみ） */}
        {__DEV__ && (
          <View style={styles.section}>
            <Animated.View style={{ 
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }}>
              <Title style={styles.sectionTitle}>デバッグ情報</Title>
              <Card style={[styles.debugCard, { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline }]}>
                <Card.Content>
                  <Text style={[styles.debugText, { color: theme.colors.onSurfaceVariant }]}>
                    リアルタイムデータ: {realtimeData ? 'あり' : 'なし'}
                  </Text>
                  <Text style={[styles.debugText, { color: theme.colors.onSurfaceVariant }]}>
                    ゲームヘルス: {gameHealth ? 'あり' : 'なし'}
                  </Text>
                  <Text style={[styles.debugText, { color: theme.colors.onSurfaceVariant }]}>
                    会場状況: {occupancy ? 'あり' : 'なし'}
                  </Text>
                  <Text style={[styles.debugText, { color: theme.colors.onSurfaceVariant }]}>
                    エラー: {error || 'なし'}
                  </Text>
                </Card.Content>
              </Card>
            </Animated.View>
          </View>
        )}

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
  summaryCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  summaryContent: {
    padding: 24,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  summaryItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryNumber: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  gameStatusCard: {
    marginBottom: 16,
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  gameStatusContent: {
    padding: 20,
  },
  gameHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  gameName: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  gameDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  machinesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  machineCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  machineHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  machineLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  machineStatus: {
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 90,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  gameFooter: {
    marginTop: 20,
    alignSelf: 'flex-start',
  },
  lastUpdateLabel: {
    fontSize: 12,
    fontWeight: '400',
  },
  bottomSpacing: {
    height: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  errorContainer: {
    padding: 16,
    margin: 20,
    borderRadius: 8,
    borderLeftWidth: 4,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  debugCard: {
    marginBottom: 16,
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  debugText: {
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
}); 