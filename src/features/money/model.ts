export function paise(value: string | number): bigint {
 const s=String(value); if(!/^\d{1,10}(\.\d{1,2})?$/.test(s)) throw new Error('Invalid amount');
 const [whole='0',fraction='']=s.split('.'); return BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
}
export function decimal(n:bigint):string { const a=n<0n?-n:n; return `${n<0n?'-':''}${a/100n}.${String(a%100n).padStart(2,'0')}`; }
export type Entry={kind:'income'|'expense';amount:number;category:string;spent_on:string;note:string|null};
export function totals(rows:Entry[]){let income=0n,expense=0n;for(const r of rows){if(r.kind==='income')income+=paise(r.amount);else expense+=paise(r.amount);}return {income,expense,savings:income-expense};}
export function csvCell(value:string){return '"'+(/^[\s]*[=+\-@\t\r\n]/.test(value)?"'"+value:value).replaceAll('"','""')+'"';}
export function csv(rows:Entry[]){return '\ufeffDate,Type,Category,Amount (INR),Note\r\n'+rows.map(r=>[r.spent_on,r.kind,r.category,decimal(paise(r.amount)),r.note??''].map(csvCell).join(',')).join('\r\n');}
