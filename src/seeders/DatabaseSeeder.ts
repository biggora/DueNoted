import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/sqlite';
import { FilterQuery, RequiredEntityData } from '@mikro-orm/core';
import { Category } from '@/entities/Category';
import { User, UserRole } from '@/entities/User';
import * as bcrypt from 'bcrypt';
import { Currencies } from '@/config/currency';
import { SystemCategories } from '@/config/category';
import { SystemLocales } from '@/config/locale';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    for (const data of SystemCategories) {
      const exists = await em.findOne(Category, {
        name: data.name,
        isSystem: true,
      } as FilterQuery<Category>);
      if (!exists) {
        em.create(Category, { ...data, isSystem: true } as RequiredEntityData<Category>);
      }
    }

    // 2. Default Admin
    const adminEmail = 'admin@example.com';
    const existingAdmin = await em.findOne(User, { email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('admin123', 12);
      em.create(User, {
        email: adminEmail,
        passwordHash,
        name: 'Admin',
        role: UserRole.ADMIN,
        locale: SystemLocales.EN.CODE,
        theme: 'system',
        currency: Currencies.USD,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as RequiredEntityData<User>);
    }
  }
}
