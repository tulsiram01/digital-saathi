import { describe, expect, it } from 'vitest';
import { expiryStatus } from './model';
describe('document expiry',()=>{it('handles missing and past dates',()=>{expect(expiryStatus(null,'2026-12-05')).toBe('none');expect(expiryStatus('2026-12-04','2026-12-05')).toBe('expired');});it('includes today and day 30',()=>{expect(expiryStatus('2026-12-05','2026-12-05')).toBe('upcoming');expect(expiryStatus('2027-01-04','2026-12-05')).toBe('upcoming');expect(expiryStatus('2027-01-05','2026-12-05')).toBe('valid');});});
