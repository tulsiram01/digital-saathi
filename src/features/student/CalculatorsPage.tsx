import { Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Section } from '@/components/common/Section';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { parseNumber } from '@/features/tools/numbers';
import { cgpa, cgpaToPercentage, marksNeeded, overallPercentage } from './calc';

type Row = { id: number; a: string; b: string };
let nextId = 1;
const newRow = (): Row => ({ id: nextId++, a: '', b: '' });

/** Parses "a" and "b" of each row; rows with both empty are ignored, half-filled or invalid rows are reported. */
function readRows(rows: Row[]): { values: [number, number][]; bad: boolean } {
  const values: [number, number][] = [];
  let bad = false;
  for (const r of rows) {
    if (!r.a.trim() && !r.b.trim()) continue;
    const a = parseNumber(r.a);
    const b = parseNumber(r.b);
    if (a === null || b === null || a < 0 || b < 0) bad = true; else values.push([a, b]);
  }
  return { values, bad };
}

function Rows({ rows, setRows, labelA, labelB, prefix }: { rows: Row[]; setRows: (r: Row[]) => void; labelA: string; labelB: string; prefix: string }) {
  const { t } = useTranslation();
  const update = (id: number, key: 'a' | 'b', value: string) => setRows(rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.id} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <div className="space-y-1"><label htmlFor={`${prefix}-a-${r.id}`} className="block text-sm font-medium">{labelA} {i + 1}</label><Input id={`${prefix}-a-${r.id}`} inputMode="decimal" value={r.a} onChange={(e) => update(r.id, 'a', e.target.value)} /></div>
          <div className="space-y-1"><label htmlFor={`${prefix}-b-${r.id}`} className="block text-sm font-medium">{labelB} {i + 1}</label><Input id={`${prefix}-b-${r.id}`} inputMode="decimal" value={r.b} onChange={(e) => update(r.id, 'b', e.target.value)} /></div>
          <Button variant="outline" aria-label={t('student.calc.removeRow', { n: i + 1 })} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Trash2 aria-hidden="true" className="size-4" /></Button>
        </div>
      ))}
      <Button variant="outline" onClick={() => setRows([...rows, newRow()])}><Plus aria-hidden="true" className="size-4" />{t('student.calc.addRow')}</Button>
    </div>
  );
}

function MarksCalculator() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>(() => [newRow(), newRow()]);
  const [target, setTarget] = useState('');
  const [remaining, setRemaining] = useState('');
  const id = useId();
  const { values, bad } = readRows(rows);
  const marks = values.map(([obtained, max]) => ({ obtained, max }));
  const invalidPair = marks.some((m) => m.max <= 0 || m.obtained > m.max);
  const overall = !bad && !invalidPair ? overallPercentage(marks) : null;
  const targetValue = parseNumber(target);
  const remainingValue = parseNumber(remaining);
  const need = overall && targetValue !== null && remainingValue !== null && remainingValue > 0 && targetValue >= 0 && targetValue <= 100 ? marksNeeded(marks, remainingValue, targetValue) : null;

  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">{t('student.calc.marksTitle')}</h2>
      <p className="text-sm text-muted">{t('student.calc.marksIntro')}</p>
      <Rows rows={rows} setRows={setRows} labelA={t('student.calc.obtained')} labelB={t('student.calc.maximum')} prefix={`${id}m`} />
      {(bad || invalidPair) && <Notice tone="error">{t('student.calc.marksInvalid')}</Notice>}
      {overall && <p role="status" className="text-lg font-bold">{t('student.calc.marksResult', { obtained: overall.obtained, max: overall.max, percent: overall.percent })}</p>}
      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="space-y-1"><label htmlFor={`${id}t`} className="block text-sm font-medium">{t('student.calc.target')}</label><Input id={`${id}t`} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
        <div className="space-y-1"><label htmlFor={`${id}r`} className="block text-sm font-medium">{t('student.calc.remainingMax')}</label><Input id={`${id}r`} inputMode="decimal" value={remaining} onChange={(e) => setRemaining(e.target.value)} /></div>
      </div>
      {need && <p role="status" className="font-medium">{t(need.possible ? 'student.calc.needed' : 'student.calc.neededImpossible', { needed: need.needed, max: remainingValue })}</p>}
      <p className="text-sm"><Link to="/tools/percentage" className="font-semibold text-teal underline">{t('student.calc.generalPercentage')}</Link></p>
    </Card>
  );
}

function CgpaCalculator() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>(() => [newRow(), newRow(), newRow()]);
  const [scale, setScale] = useState('10');
  const [multiplier, setMultiplier] = useState('');
  const id = useId();
  const { values, bad } = readRows(rows);
  const scaleValue = parseNumber(scale);
  const courses = values.map(([credits, points]) => ({ credits, points }));
  const outOfScale = scaleValue === null || scaleValue <= 0 || courses.some((c) => c.credits <= 0 || c.points > scaleValue);
  const value = !bad && !outOfScale ? cgpa(courses) : null;
  const m = parseNumber(multiplier);

  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">{t('student.calc.cgpaTitle')}</h2>
      <p className="text-sm text-muted">{t('student.calc.cgpaIntro')}</p>
      <div className="max-w-40 space-y-1"><label htmlFor={`${id}s`} className="block text-sm font-medium">{t('student.calc.scale')}</label><Input id={`${id}s`} inputMode="decimal" value={scale} onChange={(e) => setScale(e.target.value)} /></div>
      <Rows rows={rows} setRows={setRows} labelA={t('student.calc.credits')} labelB={t('student.calc.points')} prefix={`${id}c`} />
      {(bad || outOfScale) && values.length + (bad ? 1 : 0) > 0 && <Notice tone="error">{t('student.calc.cgpaInvalid')}</Notice>}
      {value !== null && <p role="status" className="text-lg font-bold">{t('student.calc.cgpaResult', { value, scale: scaleValue })}</p>}
      <div className="max-w-xs space-y-1 border-t border-border pt-4">
        <label htmlFor={`${id}x`} className="block text-sm font-medium">{t('student.calc.multiplier')}</label>
        <Input id={`${id}x`} inputMode="decimal" value={multiplier} onChange={(e) => setMultiplier(e.target.value)} />
        <p className="text-sm text-muted">{t('student.calc.multiplierHint')}</p>
      </div>
      {value !== null && m !== null && m > 0 && <p role="status" className="font-medium">{t('student.calc.percentResult', { percent: cgpaToPercentage(value, m) })}</p>}
    </Card>
  );
}

/** Public: needs no account and stores nothing. */
export function CalculatorsPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <Section title={t('student.nav.calculators')} intro={t('student.calc.intro')}>
        <div className="grid gap-5 lg:grid-cols-2">
          <MarksCalculator />
          <CgpaCalculator />
        </div>
      </Section>
    </div>
  );
}
