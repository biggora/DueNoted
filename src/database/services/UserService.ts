import { NotFoundError, ValidationError } from '@/lib/errors';
import { UserEntity, UserRole } from '@/entities/User.entity';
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
    const updated = await repos.user.update(user, data as Partial<UserEntity>);

    return updated;
  }

  /**
   * Delete user
   */
  async deleteUser(id: string): Promise<void> {
    const repos = await this.getRepositories();

    const user = await this.getUserById(id);
    await repos.user.delete(user);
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
