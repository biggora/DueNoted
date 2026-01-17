import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/sqlite';
import { FilterQuery, RequiredEntityData } from '@mikro-orm/core';
import { Category } from '../entities/Category';
import { User, UserRole } from '../entities/User';
import * as bcrypt from 'bcrypt';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // 1. System Categories
    const systemCategories = [
      { name: 'entertainment', color: '#8B5CF6', icon: '🎬' },
      { name: 'software', color: '#3B82F6', icon: '💻' },
      { name: 'cloud', color: '#06B6D4', icon: '☁️' },
      { name: 'insurance', color: '#10B981', icon: '🛡️' },
      { name: 'healthcare', color: '#EF4444', icon: '🏥' },
      { name: 'education', color: '#F59E0B', icon: '📚' },
      { name: 'transport', color: '#6366F1', icon: '🚗' },
      { name: 'communication', color: '#EC4899', icon: '📱' },
      { name: 'other', color: '#6B7280', icon: '📦' },
    ];

    for (const data of systemCategories) {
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
        locale: 'en',
        theme: 'system',
        currency: 'USD',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as RequiredEntityData<User>);
    }
  }
}
