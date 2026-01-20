export interface CronStreamStats {
  checked: number;
  sent: number;
  errors: number;
  details?: string[];
}

export interface CronResult {
  subscriptions: CronStreamStats;
  documents: CronStreamStats;
  reminders: CronStreamStats;
}
