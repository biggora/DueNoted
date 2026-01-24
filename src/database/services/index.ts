import { UserService } from '@/database/services/UserService';
import { SubscriptionService } from '@/database/services/SubscriptionService';
import { DocumentService } from '@/database/services/DocumentService';
import { ReminderService } from '@/database/services/ReminderService';
import { CategoryService } from '@/database/services/CategoryService';
import { NotificationService } from '@/database/services/NotificationService';
import { BaseService } from '@/database/services/BaseService';

/**
 * Service factory for creating service instances
 */
export class ServiceFactory {
  get user(): UserService {
    return new UserService();
  }

  get subscription(): SubscriptionService {
    return new SubscriptionService();
  }

  get document(): DocumentService {
    return new DocumentService();
  }

  get reminder(): ReminderService {
    return new ReminderService();
  }

  get category(): CategoryService {
    return new CategoryService();
  }

  get notification(): NotificationService {
    return new NotificationService();
  }
}

// Re-export services
export { UserService, SubscriptionService, DocumentService };
export { ReminderService, CategoryService, NotificationService };
export { BaseService };
