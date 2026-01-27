import {
  FileText,
  ExternalLink,
  IdCard,
  Home,
  CreditCard,
  Star,
  Tag,
  User,
  AlertCircle,
  LucideIcon,
} from 'lucide-react';

export const DocumentTypes = {
  PASSPORT: 'passport',
  VISA: 'visa',
  DRIVER_LICENSE: 'driver_license',
  IDENTITY_CARD: 'identity_card',
  RESIDENCE_PERMIT: 'residence_permit',
  CREDIT_DEBIT_CARD: 'credit_debit_card',
  LOYALTY_CARD: 'loyalty_card',
  DISCOUNT_CARD: 'discount_card',
  CLUB_CARD: 'club_card',
  INSURANCE: 'insurance',
  CERTIFICATE: 'certificate',
  CUSTOM: 'custom',
} as const;

export type DocumentType = (typeof DocumentTypes)[keyof typeof DocumentTypes];

export const DOCUMENT_UI_CONFIG: Record<string, { icon: LucideIcon; colorClass: string }> = {
  [DocumentTypes.PASSPORT]: {
    icon: FileText,
    colorClass: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  },
  [DocumentTypes.VISA]: {
    icon: ExternalLink,
    colorClass: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  },
  [DocumentTypes.DRIVER_LICENSE]: {
    icon: FileText,
    colorClass: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
  },
  [DocumentTypes.IDENTITY_CARD]: {
    icon: IdCard,
    colorClass: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
  },
  [DocumentTypes.RESIDENCE_PERMIT]: {
    icon: Home,
    colorClass: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
  },
  [DocumentTypes.CREDIT_DEBIT_CARD]: {
    icon: CreditCard,
    colorClass: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  },
  [DocumentTypes.LOYALTY_CARD]: {
    icon: Star,
    colorClass: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
  },
  [DocumentTypes.DISCOUNT_CARD]: {
    icon: Tag,
    colorClass: 'bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400',
  },
  [DocumentTypes.CLUB_CARD]: {
    icon: User,
    colorClass: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
  },
  [DocumentTypes.INSURANCE]: {
    icon: AlertCircle,
    colorClass: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  },
  [DocumentTypes.CERTIFICATE]: {
    icon: FileText,
    colorClass: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
  },
  [DocumentTypes.CUSTOM]: {
    icon: FileText,
    colorClass: 'bg-slate-100 dark:bg-slate-900/30 text-slate-600 dark:text-slate-400',
  },
};

export function getDocumentUIConfig(type: string) {
  return DOCUMENT_UI_CONFIG[type] || DOCUMENT_UI_CONFIG[DocumentTypes.CUSTOM];
}

export function getDocumentTypeLabelKey(type: string) {
  const option = DOCUMENT_TYPE_OPTIONS.find((opt) => opt.value === type);
  return option ? option.labelKey : 'documents.custom';
}

export const DOCUMENT_TYPE_OPTIONS = [
  { value: DocumentTypes.PASSPORT, labelKey: 'documents.passport' },
  { value: DocumentTypes.VISA, labelKey: 'documents.visa' },
  { value: DocumentTypes.DRIVER_LICENSE, labelKey: 'documents.driverLicense' },
  { value: DocumentTypes.IDENTITY_CARD, labelKey: 'documents.identityCard' },
  { value: DocumentTypes.RESIDENCE_PERMIT, labelKey: 'documents.residencePermit' },
  { value: DocumentTypes.CREDIT_DEBIT_CARD, labelKey: 'documents.creditDebitCard' },
  { value: DocumentTypes.LOYALTY_CARD, labelKey: 'documents.loyaltyCard' },
  { value: DocumentTypes.DISCOUNT_CARD, labelKey: 'documents.discountCard' },
  { value: DocumentTypes.CLUB_CARD, labelKey: 'documents.clubCard' },
  { value: DocumentTypes.INSURANCE, labelKey: 'documents.insurance' },
  { value: DocumentTypes.CERTIFICATE, labelKey: 'documents.certificate' },
  { value: DocumentTypes.CUSTOM, labelKey: 'documents.custom' },
];

export const SystemDocumentTypes = Object.values(DocumentTypes)
  .filter((v) => v !== DocumentTypes.CUSTOM)
  .map((v) => ({ name: v }));
