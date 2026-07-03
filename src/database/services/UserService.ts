import { NotFoundError, ValidationError } from '@/lib/errors';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { NotificationEntity } from '@/entities/Notification.entity';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { ApiKeyEntity } from '@/entities/ApiKey.entity';
import { UserIdentityEntity } from '@/entities/UserIdentity.entity';
import { PasswordResetTokenEntity } from '@/entities/PasswordResetToken.entity';
import { hashPassword } from '@/lib/password';
import { BaseService } from '@/database/services/BaseService';
import { PaginationParams } from '@/database/repositories/BaseRepository';

/**
 * User business logic
 */
export class UserService extends BaseService {
  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<UserEntity> {
    const repos = await this.getRepositories();
    const user = await repos.user.findById(id);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<UserEntity | null> {
    const repos = await this.getRepositories();
    return repos.user.findByEmail(email);
  }

  /**
   * Create new user
   */
  async createUser(data: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
    locale?: string;
    theme?: string;
    currency?: string;
  }): Promise<UserEntity> {
    const repos = await this.getRepositories();

    // Check if email exists
    const existing = await repos.user.findByEmail(data.email);
    if (existing) {
      throw new ValidationError('Email already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = repos.user.create({
      email: data.email,
      passwordHash,
      name: data.name,
      role: data.role || UserRole.USER,
      locale: data.locale || 'en',
      theme: data.theme || 'system',
      currency: data.currency || 'USD',
    } as Partial<UserEntity>);

    await repos.user.save(user);
    return user;
  }

  /**
   * Update user
   */
  async updateUser(
    id: string,
    data: Partial<Pick<UserEntity, 'name' | 'locale' | 'theme' | 'currency'>>
  ): Promise<UserEntity> {
    const repos = await this.getRepositories();

    const user = await this.getUserById(id);

    return await repos.user.update(user, data as Partial<UserEntity>);
  }

  /**
   * Delete user and all owned child rows in a single transaction.
   *
   * Child tables have NOT NULL FKs to user with no ON DELETE action, so they
   * must be removed before the user to avoid foreign key constraint violations.
   */
  async deleteUser(id: string): Promise<void> {
    // Ensure the user exists (throws NotFoundError otherwise)
    await this.getUserById(id);

    await this.db.transaction(async (tem) => {
      // Delete children before the parent, respecting FK dependencies.
      await tem.nativeDelete(NotificationEntity, { user: id });
      await tem.nativeDelete(ReminderEntity, { user: id });
      await tem.nativeDelete(SubscriptionEntity, { user: id });
      await tem.nativeDelete(DocumentEntity, { user: id });
      await tem.nativeDelete(RefreshTokenEntity, { user: id });
      await tem.nativeDelete(ApiKeyEntity, { user: id });
      await tem.nativeDelete(UserIdentityEntity, { user: id });
      await tem.nativeDelete(PasswordResetTokenEntity, { user: id });

      await tem.nativeDelete(UserEntity, { id });
    });
  }

  /**
   * List users with pagination
   */
  async listUsers(pagination: PaginationParams): Promise<{
    data: UserEntity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  }> {
    const repos = await this.getRepositories();
    return repos.user.paginate(pagination);
  }

  /**
   * Search users
   */
  async searchUsers(
    query: string,
    pagination: PaginationParams
  ): Promise<{
    data: UserEntity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  }> {
    const repos = await this.getRepositories();
    return repos.user.search(query, pagination);
  }
}
