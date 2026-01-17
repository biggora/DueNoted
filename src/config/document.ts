export const DocumentTypes = {
  PASSPORT: 'passport',
  VISA: 'visa',
  DRIVER_LICENSE: 'driver_license',
  INSURANCE: 'insurance',
  CERTIFICATE: 'certificate',
  CUSTOM: 'custom',
} as const;

export type DocumentType = (typeof DocumentTypes)[keyof typeof DocumentTypes];

export const DOCUMENT_TYPE_OPTIONS = [
  { value: DocumentTypes.PASSPORT, labelKey: 'documents.types.passport' },
  { value: DocumentTypes.VISA, labelKey: 'documents.types.visa' },
  { value: DocumentTypes.DRIVER_LICENSE, labelKey: 'documents.types.driver_license' },
  { value: DocumentTypes.INSURANCE, labelKey: 'documents.types.insurance' },
  { value: DocumentTypes.CERTIFICATE, labelKey: 'documents.types.certificate' },
  { value: DocumentTypes.CUSTOM, labelKey: 'documents.types.custom' },
];
