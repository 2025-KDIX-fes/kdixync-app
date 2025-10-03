import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import { TextInput, Button, Card, Title, useTheme } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { APP_CONFIG } from '../../constants';

const { width } = Dimensions.get('window');

export const LoginScreen: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, setLoading } = useAuthStore();
  const { isDark } = useThemeStore();
  const theme = useTheme();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('エラー', 'メールアドレスとパスワードを入力してください');
      return;
    }

    setIsLoading(true);
    setLoading(true);

    try {
      const result = await login({ email, password });
      
      if (!result.success) {
        Alert.alert('ログインエラー', result.error || 'ログインに失敗しました');
      }
      // 成功時は認証ストアで自動的に状態が更新される
      
    } catch (error) {
      Alert.alert('エラー', 'ログインに失敗しました');
    } finally {
      setIsLoading(false);
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* ステータスバー */}
      <StatusBar style={isDark ? 'dark' : 'light'} />
      <View style={styles.content}>
        {/* ヘッダー部分 */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={[styles.logoText, { color: theme.colors.onBackground }]}>KDIX</Text>
            <Text style={styles.logoSubtext}>fes</Text>
          </View>
          <Text style={styles.appName}>{APP_CONFIG.APP_NAME}</Text>
        </View>

        {/* ログインフォーム */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
          <Card.Content style={styles.cardContent}>
            <Title style={styles.title}>スタッフログイン</Title>
            <Text style={styles.subtitle}>イベント管理システムにアクセス</Text>
            
            <TextInput
              label="メールアドレス"
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              left={<TextInput.Icon icon="email" />}
              outlineColor="#e0e0e0"
              activeOutlineColor="#000"
            />
            
            <TextInput
              label="パスワード"
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              style={[styles.input, { backgroundColor: theme.colors.surface }]}
              secureTextEntry
              autoComplete="password"
              left={<TextInput.Icon icon="lock" />}
              outlineColor="#e0e0e0"
              activeOutlineColor="#000"
            />
            
            <Button
              mode="contained"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonLabel}
              buttonColor="#000"
              textColor="#fff"
            >
              {isLoading ? 'ログイン中...' : 'ログイン'}
            </Button>

            <Text style={styles.helpText}>
              メールアドレスとパスワードをスタッフにお問い合わせください
            </Text>
          </Card.Content>
        </Card>

        {/* フッター */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2024 KDIXync</Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 40,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 2,
  },
  logoSubtext: {
    fontSize: 24,
    fontWeight: '300',
    color: '#666',
    marginLeft: 4,
  },
  appName: {
    fontSize: 18,
    color: '#666',
    fontWeight: '400',
  },
  card: {
    elevation: 0,
    borderRadius: 16,
    borderWidth: 1,
  },
  cardContent: {
    padding: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    color: '#000',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
    color: '#666',
    fontWeight: '400',
  },
  input: {
    marginBottom: 20,
    borderRadius: 8,
  },
  button: {
    marginTop: 8,
    borderRadius: 8,
    elevation: 0,
  },
  buttonContent: {
    paddingVertical: 12,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  helpText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
    color: '#999',
    lineHeight: 18,
  },
  footer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
  },
}); 