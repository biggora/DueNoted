export const SystemLocales = {
  EN: {
    NAME: 'English',
    CODE: 'en',
  },
  RU: {
    NAME: 'Русский',
    CODE: 'ru',
  },
} as const;

export const UserAvailableLocaleCodes = Object.values(SystemLocales).map((locale) => locale.CODE);
export type LocaleCode = (typeof SystemLocales)[keyof typeof SystemLocales]['CODE'];

export const SUPPORTED_LOCALES = [SystemLocales.EN.CODE, SystemLocales.RU.CODE] as const;

export const DEFAULT_LOCALE: LocaleCode = SystemLocales.EN.CODE;

export const LOCALE_OPTIONS = [
  { value: SystemLocales.RU.CODE, label: SystemLocales.RU.NAME },
  { value: SystemLocales.EN.CODE, label: SystemLocales.EN.NAME },
];
