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
  { value: DocumentTypes.PASSPORT, labelKey: 'documents.passport' },
  { value: DocumentTypes.VISA, labelKey: 'documents.visa' },
  { value: DocumentTypes.DRIVER_LICENSE, labelKey: 'documents.driverLicense' },
  { value: DocumentTypes.INSURANCE, labelKey: 'documents.insurance' },
  { value: DocumentTypes.CERTIFICATE, labelKey: 'documents.certificate' },
  { value: DocumentTypes.CUSTOM, labelKey: 'documents.custom' },
];
