import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { Card, Title, Paragraph, List, Switch, Divider, Button, useTheme } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { APP_CONFIG } from '../constants';

export const SettingsScreen: React.FC = () => {
  const { user, logout } = useAuthStore();
  const theme = useTheme();
  
  // アニメーション用の値
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  // 設定状態
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      // アニメーション値をリセット
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.9);
      
      // 毎回画面フォーカス時のアニメーション
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]).start();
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
      logout();
    });
  };

  return (
    <View style={styles.container}>
      {/* ヘッダー */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }]
          }}>
            <Title style={styles.headerTitle}>設定</Title>
            <Paragraph style={styles.headerSubtitle}>
              アプリの設定とアカウント管理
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
            <Card style={styles.accountCard}>
              <Card.Content style={styles.accountContent}>
                <View style={styles.accountInfo}>
                  <Title style={styles.accountName}>{user?.display_name || 'スタッフ'}</Title>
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
            <Title style={styles.sectionTitle}>アプリ設定</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={styles.settingsCard}>
              <Card.Content style={styles.settingsContent}>
                <List.Item
                  title="プッシュ通知"
                  description="イベントの更新やアラートを受け取る"
                  left={(props) => <List.Icon {...props} icon="bell" />}
                  right={() => (
                    <Switch
                      value={notificationsEnabled}
                      onValueChange={setNotificationsEnabled}
                      color="#000"
                    />
                  )}
                />
                <Divider />
                <List.Item
                  title="ダークモード"
                  description="ダークテーマを使用する"
                  left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
                  right={() => (
                    <Switch
                      value={darkModeEnabled}
                      onValueChange={setDarkModeEnabled}
                      color="#000"
                    />
                  )}
                />
                <Divider />
                <List.Item
                  title="自動更新"
                  description="データを自動的に更新する"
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
            <Card style={styles.infoCard}>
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
                  description="KDIXfes開発チーム"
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
            <Card style={styles.logoutCard}>
              <Card.Content style={styles.logoutContent}>
                <List.Item
                  title="ログアウト"
                  description="アカウントからログアウトする"
                  left={(props) => <List.Icon {...props} icon="logout" color="#f44336" />}
                  onPress={handleLogout}
                  titleStyle={styles.logoutTitle}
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
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#000',
  },
  accountCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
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
    marginBottom: 8,
  },
  accountRole: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  accountId: {
    fontSize: 14,
    color: '#999',
  },
  settingsCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  settingsContent: {
    padding: 0,
  },
  infoCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
  },
  infoContent: {
    padding: 0,
  },
  logoutCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f44336',
    borderRadius: 16,
    backgroundColor: '#fff',
  },
  logoutContent: {
    padding: 0,
  },
  logoutTitle: {
    color: '#f44336',
  },
  bottomSpacing: {
    height: 20,
  },
}); 