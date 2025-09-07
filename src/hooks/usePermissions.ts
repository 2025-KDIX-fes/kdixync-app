import { useAuthStore } from '../store/authStore';
import {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  canManageGroups,
  canRecordScores,
  canManageQueue,
  canManageVenue,
  canViewAnalytics,
  isAdmin,
  isManagerOrAdmin,
  getUserPermissions,
  Permission,
} from '../utils/permissions';

/**
 * 権限チェック用のカスタムフック
 */
export const usePermissions = () => {
  const { user } = useAuthStore();

  return {
    // 基本的な権限チェック
    hasPermission: (permission: Permission) => hasPermission(user, permission),
    hasAnyPermission: (permissions: Permission[]) => hasAnyPermission(user, permissions),
    hasAllPermissions: (permissions: Permission[]) => hasAllPermissions(user, permissions),
    
    // 機能別権限チェック
    canManageGroups: () => canManageGroups(user),
    canRecordScores: () => canRecordScores(user),
    canManageQueue: () => canManageQueue(user),
    canManageVenue: () => canManageVenue(user),
    canViewAnalytics: () => canViewAnalytics(user),
    
    // ロールチェック
    isAdmin: () => isAdmin(user),
    isManagerOrAdmin: () => isManagerOrAdmin(user),
    
    // ユーザー情報
    user,
    userPermissions: getUserPermissions(user),
    
    // 権限の説明を取得
    getPermissionDescription: (permission: Permission) => {
      const descriptions: Record<Permission, string> = {
        'groups:create': 'グループ登録',
        'groups:read': 'グループ情報閲覧',
        'groups:update': 'グループ情報更新',
        'groups:assign_card': 'NFCカード紐付け',
        'scores:create': 'スコア記録',
        'scores:read': 'スコア閲覧',
        'queue:read': '待ち状況閲覧',
        'queue:all': '待ち行列管理',
        'venue:read': '会場状況閲覧',
        'venue:all': '会場管理',
        'analytics:read': '分析データ閲覧',
        '*': '全権限',
      };
      return descriptions[permission] || '不明な権限';
    },
  };
}; 