import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { APP_CONFIG } from '../../constants';

const { width, height } = Dimensions.get('window');

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ 
  message = '読み込み中...' 
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* ロゴ部分 */}
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>KDIX</Text>
          <Text style={styles.logoSubtext}>fes</Text>
        </View>
        
        <Text style={styles.appName}>{APP_CONFIG.APP_NAME}</Text>
        
        {/* ローディングインジケーター */}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#000" />
          <Text style={styles.loadingText}>{message}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    padding: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#000',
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
    marginBottom: 40,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    fontWeight: '400',
  },
}); 