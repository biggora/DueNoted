import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';

export class DocumentTypeEntity extends BaseEntity {
  name!: string;
  user?: UserEntity;
  isSystem: boolean = false;
}

export const DocumentTypeSchema = new EntitySchema<DocumentTypeEntity>({
  class: DocumentTypeEntity,
  tableName: 'document_type',
  name: 'DocumentTypeEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    name: { type: 'string' },
    user: { kind: 'm:1', entity: 'UserEntity', nullable: true },
    isSystem: { type: 'boolean', default: false },
  },
});
