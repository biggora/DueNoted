export const UserRoles = {
  USER: 'user',
  ADMIN: 'admin',
} as const;
export const UserAvailableRoles = [UserRoles.USER, UserRoles.ADMIN];
export type UserRole = (typeof UserRoles)[keyof typeof UserRoles];

export const UserThemes = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const;
export const UserAvailableThemes = [UserThemes.LIGHT, UserThemes.DARK, UserThemes.SYSTEM];
export type UserTheme = (typeof UserThemes)[keyof typeof UserThemes];

export const ROLE_OPTIONS = [
  { value: UserRoles.USER, labelKey: 'admin.user' },
  { value: UserRoles.ADMIN, labelKey: 'admin.adminRole' },
];

export const THEME_OPTIONS = [
  { value: UserThemes.LIGHT, labelKey: 'settings.light', icon: 'Sun' },
  { value: UserThemes.DARK, labelKey: 'settings.dark', icon: 'Moon' },
  { value: UserThemes.SYSTEM, labelKey: 'settings.system', icon: 'Monitor' },
];
