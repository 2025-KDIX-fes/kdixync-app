import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { Card, Title, Paragraph, useTheme, ProgressBar } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { APP_CONFIG } from '../constants';

export const HomeScreen: React.FC = () => {
  const { user } = useAuthStore();
  const theme = useTheme();
  
  // アニメーション用の値
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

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

  // 会場の容量と現在の状況
  const venueCapacity = {
    total: 48,
    current: 24,
    percentage: 50,
  };

  // ウェイティング情報
  const waitingInfo = {
    totalGroups: 15,
    totalPeople: 92,
    currentWaitTime: '約18分',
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
            <Title style={styles.welcomeTitle}>
              ようこそ、{user?.display_name || 'スタッフ'}さん
            </Title>
            <Paragraph style={styles.subtitle}>
              {APP_CONFIG.APP_NAME} - 今日も頑張りましょう！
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
        {/* 会場情報 */}
        <View style={styles.section}>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Title style={styles.sectionTitle}>会場容量状況</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={styles.capacityCard}>
              <Card.Content style={styles.capacityContent}>
                <View style={styles.capacityHeader}>
                  <View style={styles.capacityInfo}>
                    <Title style={styles.capacityNumber}>{venueCapacity.current}</Title>
                    <Paragraph style={styles.capacityLabel}>現在の来場者数</Paragraph>
                  </View>
                  <View style={styles.capacityInfo}>
                    <Title style={styles.capacityNumber}>{venueCapacity.total}</Title>
                    <Paragraph style={styles.capacityLabel}>最大収容人数</Paragraph>
                  </View>
                  <View style={styles.capacityInfo}>
                    <Title style={styles.capacityPercentage}>{venueCapacity.percentage}%</Title>
                    <Paragraph style={styles.capacityLabel}>利用率</Paragraph>
                  </View>
                </View>
                <ProgressBar
                  progress={venueCapacity.percentage / 100}
                  color="#000"
                  style={styles.capacityProgress}
                />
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
            <Title style={styles.sectionTitle}>ウェイティング情報</Title>
          </Animated.View>
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Card style={styles.waitingCard}>
              <Card.Content style={styles.waitingContent}>
                <View style={styles.waitingHeader}>
                  <View style={styles.waitingInfo}>
                    <Title style={styles.waitingNumber}>{waitingInfo.totalGroups}</Title>
                    <Paragraph style={styles.waitingLabel}>待機グループ数</Paragraph>
                  </View>
                  <View style={styles.waitingInfo}>
                    <Title style={styles.waitingNumber}>{waitingInfo.totalPeople}</Title>
                    <Paragraph style={styles.waitingLabel}>待機人数</Paragraph>
                  </View>
                  <View style={styles.waitingInfo}>
                    <Title style={styles.waitingTime}>{waitingInfo.currentWaitTime}</Title>
                    <Paragraph style={styles.waitingLabel}>現在の待ち時間</Paragraph>
                  </View>
                </View>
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
  welcomeTitle: {
    fontSize: 35,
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
    color: '#000',
  },
  capacityCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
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
    color: '#000',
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
    color: '#000',
    marginBottom: 4,
  },
  capacityProgress: {
    height: 10,
    borderRadius: 5,
  },
  waitingCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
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
    color: '#000',
    marginBottom: 4,
  },
  waitingLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  waitingTime: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  bottomSpacing: {
    height: 20,
  },
}); 