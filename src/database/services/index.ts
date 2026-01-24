import { UserService } from './UserService';
import { SubscriptionService } from './SubscriptionService';
import { DocumentService } from './DocumentService';
import { ReminderService } from './ReminderService';
import { CategoryService } from './CategoryService';
import { NotificationService } from './NotificationService';
import { BaseService } from './BaseService';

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
