import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, View, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useThemeStore } from '../store/themeStore';
import { HomeScreen } from '../screens/HomeScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { StatusScreen } from '../screens/StatusScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { BottomTabParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<BottomTabParamList>();

const TabIcon: React.FC<{ name: string; focused: boolean; theme: any }> = ({ name, focused, theme }) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Home':
        return 'home-outline';
      case 'Search':
        return 'magnify';
      case 'Status':
        return 'chart-box-outline';
      case 'Settings':
        return 'cog-outline';
      default:
        return 'circle-outline';
    }
  };

  const getFocusedIcon = (iconName: string) => {
    switch (iconName) {
      case 'Home':
        return 'home';
      case 'Search':
        return 'magnify';
      case 'Status':
        return 'chart-box';
      case 'Settings':
        return 'cog';
      default:
        return 'circle';
    }
  };

  const getLabel = (iconName: string) => {
    switch (iconName) {
      case 'Home':
        return 'ホーム';
      case 'Search':
        return '検索';
      case 'Status':
        return '状況';
      case 'Settings':
        return '設定';
      default:
        return 'その他';
    }
  };

  const isFocused = focused;
  const iconName = isFocused ? getFocusedIcon(name) : getIcon(name);

  return (
    <View style={{ alignItems: 'center' }}>
      <Icon 
        name={iconName}
        size={30}
        color={focused ? theme.colors.primary : theme.colors.onSurfaceVariant}
        style={{
          marginTop: 5,
          marginBottom: 1,
          opacity: focused ? 1 : 0.7
        }}
      />
      <Text style={{
        fontSize: 10,
        color: focused ? theme.colors.primary : theme.colors.onSurfaceVariant,
        fontWeight: focused ? '600' : '400',
        opacity: focused ? 1 : 0.7
      }}>
        {getLabel(name)}
      </Text>
    </View>
  );
};

export const BottomTabNavigator: React.FC = () => {
  const { theme } = useThemeStore();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} theme={theme} />,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopWidth: 0,
          paddingBottom: Platform.OS === 'ios' ? 34 : 20,
          height: Platform.OS === 'ios' ? 88 : 60,
          shadowColor: theme.colors.shadow,
          shadowOffset: {
            width: 0,
            height: -4,
          },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 12,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarShowLabel: false,
        headerShown: false,
        // タブ切り替え時のアニメーション最適化
        animationEnabled: true,
        lazy: true, // タブの遅延読み込みを有効化
        unmountOnBlur: false, // タブが非アクティブ時もコンポーネントを保持
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Status" component={StatusScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};