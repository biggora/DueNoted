import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/sqlite';
import { FilterQuery, RequiredEntityData } from '@mikro-orm/core';
import { CategoryEntity } from '@/entities/Category.entity';
import { UserEntity, UserRole } from '@/entities/User.entity';
import * as bcrypt from 'bcrypt';
import { SystemCategories } from '@/config/category';
import { UserThemes } from '@/config';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    for (const data of SystemCategories) {
      const exists = await em.findOne(CategoryEntity, {
        name: data.name,
        isSystem: true,
      } as FilterQuery<CategoryEntity>);
      if (!exists) {
        em.create(CategoryEntity, {
          ...data,
          isSystem: true,
        } as RequiredEntityData<CategoryEntity>);
      }
    }

    // 2. Default Admin
    const adminEmail = 'admin@example.com';
    const existingAdmin = await em.findOne(UserEntity, { email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('admin123', 12);
      em.create(UserEntity, {
        email: adminEmail,
        passwordHash,
        name: 'Admin',
        role: UserRole.ADMIN,
        locale: DEFAULT_LOCALE,
        theme: UserThemes.SYSTEM,
        currency: DEFAULT_CURRENCY,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as RequiredEntityData<UserEntity>);
    }
  }
}
