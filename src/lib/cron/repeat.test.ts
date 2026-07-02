import { describe, expect, it } from 'vitest';
import {
  normalizeDocumentRepeat,
  normalizeSubscriptionRepeat,
  shouldSendRepeatNotification,
} from './repeat';

const windowStart = new Date('2026-06-08T10:00:00Z');
const targetDate = new Date('2026-06-15T10:00:00Z');

describe('cron repeat eligibility', () => {

  it('normalizes invalid and cross-domain repeat values to none', () => {
    expect(normalizeDocumentRepeat('daily')).toBe('daily');
    expect(normalizeDocumentRepeat('once_daily')).toBe('none');
    expect(normalizeDocumentRepeat('bad-value')).toBe('none');

    expect(normalizeSubscriptionRepeat('once_daily')).toBe('once_daily');
    expect(normalizeSubscriptionRepeat('daily')).toBe('none');
    expect(normalizeSubscriptionRepeat('weekly')).toBe('none');
  });

  it('does not send before the lead-time window opens', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-07T10:00:00Z'),
        targetDate,
        windowStart,
        lastSent: undefined,
        repeat: 'daily',
      })
    ).toBe(false);
  });

  it('keeps none as one notification per window', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-10T10:00:00Z'),
        targetDate,
        windowStart,
        lastSent: undefined,
        repeat: 'none',
      })
    ).toBe(true);

    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-10T12:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-10T10:00:00Z'),
        repeat: 'none',
      })
    ).toBe(false);
  });

  it('sends daily and once_daily on a new calendar day', () => {
    const lastSent = new Date('2026-06-10T10:00:00Z');
    const now = new Date('2026-06-11T10:00:00Z');

    expect(
      shouldSendRepeatNotification({ now, targetDate, windowStart, lastSent, repeat: 'daily' })
    ).toBe(true);
    expect(
      shouldSendRepeatNotification({ now, targetDate, windowStart, lastSent, repeat: 'once_daily' })
    ).toBe(true);
  });

  it('sends twice_daily once per half-day', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-10T14:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-10T09:00:00Z'),
        repeat: 'twice_daily',
      })
    ).toBe(true);

    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-10T16:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-10T13:00:00Z'),
        repeat: 'twice_daily',
      })
    ).toBe(false);
  });

  it('sends weekly and monthly on new calendar periods', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-15T10:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-08T10:00:00Z'),
        repeat: 'weekly',
      })
    ).toBe(true);

    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-07-01T10:00:00Z'),
        targetDate: new Date('2026-07-05T10:00:00Z'),
        windowStart: new Date('2026-06-01T10:00:00Z'),
        lastSent: new Date('2026-06-20T10:00:00Z'),
        repeat: 'monthly',
      })
    ).toBe(true);
  });

  it('treats the target calendar date as still in-window', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-15T22:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-14T10:00:00Z'),
        repeat: 'daily',
      })
    ).toBe(true);
  });

  it('allows one post-target catch-up only when nothing was sent in the current window', () => {
    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-16T10:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-01T10:00:00Z'),
        repeat: 'daily',
      })
    ).toBe(true);

    expect(
      shouldSendRepeatNotification({
        now: new Date('2026-06-17T10:00:00Z'),
        targetDate,
        windowStart,
        lastSent: new Date('2026-06-16T10:00:00Z'),
        repeat: 'daily',
      })
    ).toBe(false);
  });
});
