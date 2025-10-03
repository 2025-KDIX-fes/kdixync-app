import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { Card, Title, Paragraph, useTheme, ProgressBar, ActivityIndicator, Snackbar, Button } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { APP_CONFIG } from '../constants';
import { ApiClient } from '../services/api/ApiClient';
import { VenueService } from '../services/venue';
import { VenueInfo } from '../types/api';

export const HomeScreen: React.FC = () => {
  const { user } = useAuthStore();
  const { headerBackgroundColor, isDark } = useThemeStore();
  const theme = useTheme();
  
  // ステート管理
  const [waitingInfo, setWaitingInfo] = useState({
    totalGroups: 0,
    totalPeople: 0,
    currentWaitTime: '取得中...',
  });
  const [venueInfo, setVenueInfo] = useState<VenueInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVenueLoading, setIsVenueLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [venueError, setVenueError] = useState<string | null>(null);
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false);
  const [apiStatus, setApiStatus] = useState<'unknown' | 'healthy' | 'unhealthy'>('unknown');
  
  // アニメーション用の値
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  // APIヘルスチェック
  const checkApiHealth = async () => {
    try {
      const response = await ApiClient.healthCheck();
      if (response.success) {
        setApiStatus('healthy');
      } else {
        setApiStatus('unhealthy');
      }
    } catch (error) {
      setApiStatus('unhealthy');
    }
  };

  // ウェイチング情報を取得する関数
  const fetchWaitingInfo = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // まずAPIの健康状態をチェック
      await checkApiHealth();
      
      const response = await ApiClient.getWaitingStats();
      
      if (response.success && response.data) {
        setWaitingInfo(response.data);
      } else {
        const errorMessage = response.error?.message || 'ウェイチング情報の取得に失敗しました';
        setError(errorMessage);
        setShowErrorSnackbar(true);
      }
    } catch (err) {
      const errorMessage = 'ネットワークエラーが発生しました';
      setError(errorMessage);
      setShowErrorSnackbar(true);
      setApiStatus('unhealthy');
    } finally {
      setIsLoading(false);
    }
  };

  // 会場情報を取得する関数
  const fetchVenueInfo = async () => {
    try {
      setIsVenueLoading(true);
      setVenueError(null);
      
      const response = await VenueService.getVenueInfo();
      
      if (response.success && response.data) {
        setVenueInfo(response.data);
      } else {
        const errorMessage = response.error?.message || '会場情報の取得に失敗しました';
        setVenueError(errorMessage);
        // 会場情報エラーは個別に表示（スナックバーには出さない）
      }
    } catch (err) {
      const errorMessage = '会場情報の取得でネットワークエラーが発生しました';
      setVenueError(errorMessage);
    } finally {
      setIsVenueLoading(false);
    }
  };

  // 全データを取得する関数
  const fetchAllData = async () => {
    // 並行してデータを取得
    await Promise.all([
      fetchWaitingInfo(),
      fetchVenueInfo(),
    ]);
  };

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
      
      // 全データを取得
      fetchAllData();
      
      // クリーンアップ
      return () => {
        clearTimeout(animationTimeout);
      };
    }, [])
  );

  // 定期的にデータを更新
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllData();
    }, 30000); // 30秒ごとに更新

    return () => clearInterval(interval);
  }, []);

  // 会場の容量と現在の状況（実際のAPIデータから取得）
  const getVenueCapacityData = () => {
    if (!venueInfo) {
      return {
        total: 0,
        current: 0,
        percentage: 0,
        statusText: '取得中...',
        occupancyLevel: 'low' as const,
        occupancyColor: '#757575',
      };
    }

    const { occupancy } = venueInfo;
    const percentage = VenueService.calculateOccupancyPercentage(
      occupancy.current_occupancy,
      occupancy.max_capacity
    );
    const occupancyLevel = VenueService.getOccupancyLevel(
      occupancy.current_occupancy,
      occupancy.max_capacity
    );
    const occupancyColor = VenueService.getOccupancyColor(occupancyLevel);
    const statusText = VenueService.generateVenueStatusText(venueInfo);

    return {
      total: occupancy.max_capacity,
      current: occupancy.current_occupancy,
      percentage,
      statusText,
      occupancyLevel,
      occupancyColor,
    };
  };

  const venueCapacity = getVenueCapacityData();

  // 初期ローディング表示
  if (isLoading && !venueInfo && !waitingInfo.totalGroups) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { backgroundColor: headerBackgroundColor }]}>
          <View style={styles.headerContent}>
            <Title style={styles.welcomeTitle}>
              ようこそ、{user?.display_name || 'スタッフ'}さん
            </Title>
            <Paragraph style={styles.subtitle}>
              {APP_CONFIG.APP_NAME} - 今日も頑張りましょう！
            </Paragraph>
          </View>
          <View style={[styles.headerDecoration, { backgroundColor: theme.colors.background }]} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Paragraph style={styles.loadingText}>データを読み込み中...</Paragraph>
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
            <Title style={styles.welcomeTitle}>
              ようこそ、{user?.display_name || 'スタッフ'}さん
            </Title>
            <Paragraph style={styles.subtitle}>
              {APP_CONFIG.APP_NAME} - 今日も頑張りましょう！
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
        bounces={false}
        scrollEnabled={false}
      >
        {/* 会場情報 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>会場容量状況</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.capacityCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.capacityContent}>
                {isVenueLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Paragraph style={styles.loadingText}>会場情報を取得中...</Paragraph>
                  </View>
                ) : venueError ? (
                  <View style={styles.errorContainer}>
                    <Paragraph style={styles.errorText}>会場データを取得できませんでした</Paragraph>
                    <Paragraph style={styles.errorSubText}>{venueError}</Paragraph>
                    <Button 
                      mode="outlined" 
                      onPress={fetchVenueInfo}
                      style={styles.retryButton}
                    >
                      再試行
                    </Button>
                  </View>
                ) : (
                  <>
                    <View style={styles.capacityHeader}>
                      <View style={styles.capacityInfo}>
                        <Title style={[styles.capacityNumber, { color: theme.colors.onSurface }]}>
                          {venueCapacity.current}
                        </Title>
                        <Paragraph style={styles.capacityLabel}>現在の来場者数</Paragraph>
                      </View>
                      <View style={styles.capacityInfo}>
                        <Title style={styles.capacityNumber}>{venueCapacity.total}</Title>
                        <Paragraph style={styles.capacityLabel}>最大収容人数</Paragraph>
                      </View>
                      <View style={styles.capacityInfo}>
                        <Title style={[styles.capacityPercentage, { color: theme.colors.onSurface }]}>
                          {venueCapacity.percentage}%
                        </Title>
                        <Paragraph style={styles.capacityLabel}>利用率</Paragraph>
                      </View>
                    </View>
                    <ProgressBar
                      progress={venueCapacity.percentage / 100}
                      color={venueCapacity.occupancyColor}
                      style={styles.capacityProgress}
                    />
                    <Paragraph style={styles.venueStatusText}>
                      {venueCapacity.statusText}
                    </Paragraph>
                  </>
                )}
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* ウェイティング情報 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>ウェイティング情報</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.waitingCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.waitingContent}>
                {isLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Paragraph style={styles.loadingText}>ウェイチング情報を取得中...</Paragraph>
                  </View>
                ) : error ? (
                  <View style={styles.errorContainer}>
                    <Paragraph style={styles.errorText}>データを取得できませんでした</Paragraph>
                    <Paragraph style={styles.errorSubText}>{error}</Paragraph>
                    <Button 
                      mode="outlined" 
                      onPress={fetchWaitingInfo}
                      style={styles.retryButton}
                    >
                      再試行
                    </Button>
                  </View>
                ) : (
                  <View style={styles.waitingHeader}>
                    <View style={styles.waitingInfo}>
                      <Title style={[styles.waitingNumber, { color: theme.colors.onSurface }]}>{waitingInfo.totalGroups}</Title>
                      <Paragraph style={styles.waitingLabel}>待機グループ数</Paragraph>
                    </View>
                    <View style={styles.waitingInfo}>
                      <Title style={[styles.waitingNumber, { color: theme.colors.onSurface }]}>{waitingInfo.totalPeople}</Title>
                      <Paragraph style={styles.waitingLabel}>待機人数</Paragraph>
                    </View>
                    <View style={styles.waitingInfo}>
                      <Title style={styles.waitingTime}>{waitingInfo.currentWaitTime}</Title>
                      <Paragraph style={styles.waitingLabel}>現在の待ち時間</Paragraph>
                    </View>
                  </View>
                )}
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* 下部の余白 */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
      
      {/* APIステータス表示（画面右下固定） */}
      <View style={styles.apiStatusFixedContainer}>
        <View style={[styles.apiStatusIndicator, {
          backgroundColor: apiStatus === 'healthy' ? '#4CAF50' : 
                          apiStatus === 'unhealthy' ? '#F44336' : '#FFC107'
        }]}>
          <Paragraph style={styles.apiStatusText}>
            {apiStatus === 'healthy' ? 'API接続中' : 
             apiStatus === 'unhealthy' ? 'API切断' : 'API確認中'}
          </Paragraph>
        </View>
      </View>

      {/* エラー表示用Snackbar */}
      <Snackbar
        visible={showErrorSnackbar}
        onDismiss={() => setShowErrorSnackbar(false)}
        duration={4000}
        action={{
          label: '再試行',
          onPress: fetchAllData,
        }}
      >
        {error}
      </Snackbar>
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
  welcomeTitle: {
    fontSize: 30,
    fontWeight: '700',
    paddingTop: 5,
    color: '#fff',
    textAlignVertical: 'center',
    lineHeight: 45,
  },
  subtitle: {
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
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  apiStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  apiStatusFixedContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 1000,
  },
  apiStatusIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  apiStatusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  capacityCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  capacityContent: {
    padding: 24,
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  capacityInfo: {
    alignItems: 'center',
  },
  capacityNumber: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  capacityLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  capacityPercentage: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  capacityProgress: {
    height: 10,
    borderRadius: 5,
  },
  venueStatusText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '500',
  },
  waitingCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  waitingContent: {
    padding: 24,
  },
  waitingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  waitingInfo: {
    alignItems: 'center',
  },
  waitingNumber: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  waitingLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  waitingTime: {
    fontSize: 20,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F44336',
    marginBottom: 5,
  },
  errorSubText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  retryButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F44336',
  },
  bottomSpacing: {
    height: 20,
  },
});