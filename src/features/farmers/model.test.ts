import { describe, expect, it } from 'vitest';
import { calculateCost } from './model';
describe('farming cost',()=>{
 it('calculates total, revenue and profit',()=>expect(calculateCost([1000,2000],2,10,500)).toEqual({cost:3000,revenue:5000,profit:2000,perAcre:1500,breakEven:300}));
 it('rejects invalid inputs',()=>{expect(calculateCost([-1],1,0,0)).toBeNull();expect(calculateCost([1],0,0,0)).toBeNull();});
 it('handles zero harvest',()=>expect(calculateCost([100],1,0,0)?.breakEven).toBeNull());
});
