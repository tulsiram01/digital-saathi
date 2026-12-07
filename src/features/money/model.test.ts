import { describe,it,expect } from 'vitest';
import { paise,decimal,totals,csvCell } from './model';
describe('money',()=>{it('adds exact paise',()=>expect(decimal(paise('0.1')+paise('0.2'))).toBe('0.30'));it('rejects excess precision',()=>expect(()=>paise('1.001')).toThrow());it('tracks negative savings',()=>expect(totals([{kind:'expense',amount:0.1,category:'food',spent_on:'2026-12-01',note:null}]).savings).toBe(-10n));it('escapes spreadsheet formulas',()=>expect(csvCell('=1+1')).toBe('"\'=1+1"'));});
