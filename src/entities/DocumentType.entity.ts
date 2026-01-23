import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';

export class DocumentTypeEntity extends BaseEntityEntity {
  name!: string;
  user?: UserEntity;
  isSystem: boolean = false;
}

export const DocumentTypeSchema = new EntitySchema<DocumentTypeEntity>({
  class: DocumentTypeEntity,
  name: 'DocumentType',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    name: { type: 'string' },
    user: { kind: 'm:1', entity: 'User', nullable: true },
    isSystem: { type: 'boolean', default: false },
  },
});
