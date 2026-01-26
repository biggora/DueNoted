import { describe, it, expect } from 'vitest';
import * as constants from './constants';

describe('constants', () => {
  it('should have defined cookies names', () => {
    expect(constants.COOKIE_NAME_JWT).toBe('duenoted-jwt');
  });
});
