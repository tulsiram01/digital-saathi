import { describe,it,expect } from 'vitest';
import { indiaDate,addDays } from './model';
describe('dashboard dates',()=>{it('uses India midnight',()=>expect(indiaDate(new Date('2026-12-04T19:00:00Z'))).toBe('2026-12-05'));it('handles month boundaries',()=>expect(addDays('2026-12-05',30)).toBe('2027-01-04'));});
