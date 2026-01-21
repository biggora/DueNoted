import { describe, it, expect } from 'vitest';
import * as constants from './constants';

describe('constants', () => {
  it('should have the correct application name', () => {
    expect(constants.APP_NAME).toBe('DueNoted');
  });

  it('should have defined cookies names', () => {
    expect(constants.COOKIE_NAME_JWT).toBe('noteme-jwt');
  });
});
