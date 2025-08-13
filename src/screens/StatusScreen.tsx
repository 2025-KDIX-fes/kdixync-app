import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  Text, // Added Text import
} from 'react-native';
import { Card, Title, Paragraph, useTheme } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { APP_CONFIG } from '../constants';

export const StatusScreen: React.FC = () => {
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

  // 仮データ（後でAPIから取得）
  const todaySummary = {
    totalGroups: 45,
    totalPeople: 180,
    completedGames: 120,
    averageWaitTime: 12,
  };

  const gameStatus = [
    { 
      name: 'コードハンター', 
      description: 'プログラミングの謎を解いて進むゲーム',
      machine1: { 
        status: '稼働中', 
        lastUpdate: '2分前'
      }, 
      machine2: { 
        status: '稼働中', 
        lastUpdate: '1分前'
      } 
    },
    { 
      name: 'バグスイーパー', 
      description: 'バグを見つけて修正するゲーム',
      machine1: { 
        status: '稼働中', 
        lastUpdate: '3分前'
      }, 
      machine2: { 
        status: 'メンテナンス', 
        lastUpdate: '10分前'
      } 
    },
    { 
      name: '講義室、どこですか？', 
      description: '隠された教室を探す謎解きゲーム',
      machine1: { 
        status: 'エラー', 
        lastUpdate: '5分前'
      }, 
      machine2: { 
        status: '稼働中', 
        lastUpdate: '2分前'
      } 
    },
    { 
      name: 'データハンティング', 
      description: 'データを収集・分析するゲーム',
      machine1: { 
        status: '稼働中', 
        lastUpdate: '1分前'
      }, 
      machine2: { 
        status: '稼働中', 
        lastUpdate: '1分前'
      } 
    },
    { 
      name: '謎解きラッシュ', 
      description: '制限時間内に謎を解くゲーム',
      machine1: { 
        status: '準備中', 
        lastUpdate: '15分前'
      }, 
      machine2: { 
        status: '準備中', 
        lastUpdate: '20分前'
      } 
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
      default:
        return '#999';
    }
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
            <Title style={styles.headerTitle}>会場状況</Title>
            <Paragraph style={styles.headerSubtitle}>
              リアルタイムでの会場とゲームの状況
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
            <Card style={styles.summaryCard}>
              <Card.Content style={styles.summaryContent}>
                <View style={styles.summaryGrid}>
                  <View style={styles.summaryItem}>
                    <Title style={styles.summaryNumber}>{todaySummary.totalGroups}</Title>
                    <Paragraph style={styles.summaryLabel}>総グループ数</Paragraph>
                  </View>
                  <View style={styles.summaryItem}>
                    <Title style={styles.summaryNumber}>{todaySummary.totalPeople}</Title>
                    <Paragraph style={styles.summaryLabel}>総来場者数</Paragraph>
                  </View>
                  <View style={styles.summaryItem}>
                    <Title style={styles.summaryNumber}>{todaySummary.averageWaitTime}</Title>
                    <Paragraph style={styles.summaryLabel}>平均待機時間（分）</Paragraph>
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
            <Title style={styles.sectionTitle}>ゲーム稼働状況</Title>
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
              <Card style={styles.gameStatusCard}>
                <Card.Content style={styles.gameStatusContent}>
                  {/* ゲーム名と説明 */}
                  <View style={styles.gameHeader}>
                    <Title style={styles.gameName}>{game.name}</Title>
                    <Paragraph style={styles.gameDescription}>{game.description}</Paragraph>
                  </View>
                  
                  {/* マシン情報 */}
                  <View style={styles.machinesContainer}>
                    {/* マシン1 */}
                    <View style={styles.machineCard}>
                      <View style={styles.machineHeader}>
                        <Paragraph style={styles.machineLabel}>マシン1</Paragraph>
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
                    <View style={styles.machineCard}>
                      <View style={styles.machineHeader}>
                        <Paragraph style={styles.machineLabel}>マシン2</Paragraph>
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
                    <Text style={styles.lastUpdateLabel}>最終更新: {game.machine1.lastUpdate}</Text>
                  </View>
                </Card.Content>
              </Card>
            </Animated.View>
          ))}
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
  summaryCard: {
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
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
    color: '#000',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  gameStatusCard: {
    marginBottom: 16,
    elevation: 0,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 16,
    backgroundColor: '#fafafa',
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
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  gameDescription: {
    fontSize: 14,
    color: '#666',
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
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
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
    color: '#333',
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
    color: '#666',
    fontWeight: '400',
  },
  bottomSpacing: {
    height: 20,
  },
}); 