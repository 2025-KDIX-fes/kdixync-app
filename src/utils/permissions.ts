import { StaffProfile } from '../types/models';

// 権限の定義
export type Permission = 
  | 'groups:create'
  | 'groups:read'
  | 'groups:update'
  | 'groups:assign_card'
  | 'scores:create'
  | 'scores:read'
  | 'queue:read'
  | 'queue:all'
  | 'venue:read'
  | 'venue:all'
  | 'analytics:read'
  | '*';

// ロール別権限マッピング
const ROLE_PERMISSIONS: Record<StaffProfile['role'], Permission[]> = {
  staff: [
    'groups:read',
    'groups:update',
    'scores:read',
    'queue:read',
    'venue:read',
  ],
  manager: [
    'groups:create',
    'groups:read',
    'groups:update',
    'groups:assign_card',
    'scores:read',
    'queue:read',
    'queue:all',
    'venue:read',
    'venue:all',
    'analytics:read',
  ],
  admin: ['*'], // 全権限
};

/**
 * ユーザーが指定された権限を持っているかチェック
 */
export function hasPermission(user: StaffProfile | null, permission: Permission): boolean {
  if (!user || !user.active) {
    return false;
  }

  // 管理者は全権限
  if (user.role === 'admin') {
    return true;
  }

  // ロール別権限をチェック
  const userPermissions = ROLE_PERMISSIONS[user.role] || [];
  
  // ワイルドカード権限があるかチェック
  if (userPermissions.includes('*')) {
    return true;
  }

  // 特定の権限があるかチェック
  return userPermissions.includes(permission);
}

/**
 * 複数の権限のいずれかを持っているかチェック
 */
export function hasAnyPermission(user: StaffProfile | null, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(user, permission));
}

/**
 * 複数の権限をすべて持っているかチェック
 */
export function hasAllPermissions(user: StaffProfile | null, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(user, permission));
}

/**
 * グループ管理権限があるかチェック
 */
export function canManageGroups(user: StaffProfile | null): boolean {
  return hasAnyPermission(user, ['groups:create', 'groups:update', 'groups:assign_card']);
}

/**
 * スコア記録権限があるかチェック
 */
export function canRecordScores(user: StaffProfile | null): boolean {
  return hasPermission(user, 'scores:create');
}

/**
 * 待ち行列管理権限があるかチェック
 */
export function canManageQueue(user: StaffProfile | null): boolean {
  return hasPermission(user, 'queue:all');
}

/**
 * 会場管理権限があるかチェック
 */
export function canManageVenue(user: StaffProfile | null): boolean {
  return hasPermission(user, 'venue:all');
}

/**
 * 分析データ閲覧権限があるかチェック
 */
export function canViewAnalytics(user: StaffProfile | null): boolean {
  return hasPermission(user, 'analytics:read');
}

/**
 * 管理者権限があるかチェック
 */
export function isAdmin(user: StaffProfile | null): boolean {
  return user?.role === 'admin';
}

/**
 * マネージャー以上の権限があるかチェック
 */
export function isManagerOrAdmin(user: StaffProfile | null): boolean {
  return user?.role === 'manager' || user?.role === 'admin';
}

/**
 * ユーザーの権限一覧を取得
 */
export function getUserPermissions(user: StaffProfile | null): Permission[] {
  if (!user || !user.active) {
    return [];
  }

  return ROLE_PERMISSIONS[user.role] || [];
}

/**
 * 権限の説明を取得
 */
export function getPermissionDescription(permission: Permission): string {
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
} 