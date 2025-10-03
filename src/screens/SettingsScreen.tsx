import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { Card, Title, Paragraph, List, Switch, Divider, Button, useTheme, ActivityIndicator } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { APP_CONFIG } from '../constants';
import { ApiClient } from '../services/api/ApiClient';
import { getConfig } from '../constants/config';

export const SettingsScreen: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { isDark, toggleTheme, headerBackgroundColor } = useThemeStore();
  const theme = useTheme();
  
  // アニメーション用の値
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  // 設定状態
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  
  // API接続状況
  const [apiStatus, setApiStatus] = useState<'unknown' | 'healthy' | 'unhealthy' | 'checking'>('unknown');
  const [apiResponseTime, setApiResponseTime] = useState<number | null>(null);

  // API接続テスト
  const testApiConnection = async () => {
    setApiStatus('checking');
    const startTime = Date.now();
    
    try {
      const response = await ApiClient.healthCheck();
      const responseTime = Date.now() - startTime;
      
      if (response.success) {
        setApiStatus('healthy');
        setApiResponseTime(responseTime);
      } else {
        setApiStatus('unhealthy');
        setApiResponseTime(null);
      }
    } catch (error) {
      setApiStatus('unhealthy');
      setApiResponseTime(null);
    }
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
      
      // クリーンアップ
      return () => {
        clearTimeout(animationTimeout);
      };
    }, [])
  );

  const handleLogout = () => {
    // ログアウト時のアニメーション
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
    ]).start(() => {
      // アニメーション完了後にログアウト処理
      // ログアウト処理は非同期で実行されるため、
      // ユーザーエクスペリエンスを向上させる
      logout().catch(error => {
        console.error('ログアウト処理エラー:', error);
      });
    });
  };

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
            <Title style={[styles.headerTitle, { color: '#ffffff' }]}>設定</Title>
            <Paragraph style={[styles.headerSubtitle, { color: '#cccccc' }]}>
              アプリの設定とアカウント管理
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
      >
        {/* アカウント情報 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>アカウント情報</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.accountCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.accountContent}>
                <View style={styles.accountInfo}>
                  <Title style={[styles.accountName, { color: theme.colors.onSurface }]}>{user?.display_name || 'スタッフ'}</Title>
                  <Paragraph style={styles.accountRole}>{user?.role || 'スタッフ'}</Paragraph>
                  <Paragraph style={styles.accountId}>ID: {user?.staff_id || 'N/A'}</Paragraph>
                </View>
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* アプリ設定 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>アプリ設定</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.settingsCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.settingsContent}>
                <List.Item
                  title="ダークモード"
                  description="アプリの外観をダークテーマに変更"
                  left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
                  right={() => (
                    <Switch
                      value={isDark}
                      onValueChange={toggleTheme}
                      color={theme.colors.primary}
                    />
                  )}
                />
                <Divider />
                <List.Item
                  title="自動更新"
                  description="データを定期的に自動更新"
                  left={(props) => <List.Icon {...props} icon="refresh" />}
                  right={() => (
                    <Switch
                      value={autoRefreshEnabled}
                      onValueChange={setAutoRefreshEnabled}
                      color="#000"
                    />
                  )}
                />
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* API接続状況 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>API接続状況</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.settingsCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.settingsContent}>
                <List.Item
                  title="API接続状況"
                  description={`サーバー: ${getConfig().API_BASE_URL}`}
                  left={(props) => <List.Icon {...props} icon="api" />}
                  right={() => (
                    <View style={styles.apiStatusContainer}>
                      <View style={[styles.apiStatusDot, {
                        backgroundColor: 
                          apiStatus === 'healthy' ? '#4CAF50' :
                          apiStatus === 'unhealthy' ? '#F44336' :
                          apiStatus === 'checking' ? '#FFC107' : '#999'
                      }]} />
                      <Paragraph style={styles.apiStatusLabel}>
                        {apiStatus === 'healthy' ? '接続中' :
                         apiStatus === 'unhealthy' ? '切断' :
                         apiStatus === 'checking' ? '確認中' : '未確認'}
                      </Paragraph>
                    </View>
                  )}
                />
                {apiResponseTime && (
                  <>
                    <Divider />
                    <List.Item
                      title="レスポンス時間"
                      description={`${apiResponseTime}ms`}
                      left={(props) => <List.Icon {...props} icon="speedometer" />}
                    />
                  </>
                )}
                <Divider />
                <List.Item
                  title="接続テスト"
                  description="APIサーバーとの接続を確認"
                  left={(props) => <List.Icon {...props} icon="connection" />}
                  right={() => (
                    apiStatus === 'checking' ? (
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    ) : (
                      <Button 
                        mode="outlined" 
                        compact 
                        onPress={testApiConnection}
                        style={styles.testButton}
                      >
                        テスト
                      </Button>
                    )
                  )}
                />
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* アプリ情報 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>アプリ情報</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[styles.infoCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
              <Card.Content style={styles.infoContent}>
                <List.Item
                  title="アプリ名"
                  description={APP_CONFIG.APP_NAME}
                  left={(props) => <List.Icon {...props} icon="information" />}
                />
                <Divider />
                <List.Item
                  title="バージョン"
                  description="1.0.0"
                  left={(props) => <List.Icon {...props} icon="tag" />}
                />
                <Divider />
                <List.Item
                  title="開発者"
                  description="けけけ"
                  left={(props) => <List.Icon {...props} icon="account-group" />}
                />
              </Card.Content>
            </Card>
          </Animated.View>
        </View>

        {/* ログアウト */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={[
              styles.logoutCard,
              { backgroundColor: theme.dark ? '#2b0000' : '#ffebee', borderColor: theme.dark ? '#5a1a1a' : '#ffebee' }
            ]}>
              <Card.Content style={styles.logoutContent}>
                <List.Item
                  title="ログアウト"
                  description="アカウントからログアウトする"
                  left={(props) => <List.Icon {...props} icon="logout" color="#f44336" />}
                  onPress={handleLogout}
                  titleStyle={{ color: '#f44336' }}
                />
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
  accountCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  accountContent: {
    padding: 24,
  },
  accountInfo: {
    alignItems: 'center',
  },
  accountName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  accountRole: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  accountId: {
    fontSize: 12,
    color: '#999',
  },
  settingsCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  settingsContent: {
    padding: 0,
  },
  infoCard: {
    elevation: 0,
    borderWidth: 1,
    borderRadius: 16,
  },
  infoContent: {
    padding: 0,
  },
  apiStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  apiStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  apiStatusLabel: {
    fontSize: 12,
    color: '#666',
  },
  testButton: {
    borderColor: '#ddd',
  },
  logoutCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#ffebee',
    borderRadius: 16,
    backgroundColor: '#ffebee',
  },
  logoutContent: {
    padding: 24,
    alignItems: 'center',
  },
  logoutButton: {
    backgroundColor: '#f44336',
    borderRadius: 8,
    paddingVertical: 4,
  },
  bottomSpacing: {
    height: 20,
  },
}); 