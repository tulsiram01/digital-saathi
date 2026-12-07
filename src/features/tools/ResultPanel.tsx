import { Copy, Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast-context';
import type { Line } from './definitions';
import { resultText } from './share';

type Props = { title: string; lines: Line[]; note: string; heading?: string };

export function ResultPanel({ title, lines, note, heading }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const locale = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';

  function format({ value, format: kind }: Line): string {
    if (typeof value === 'string') return value;
    if (kind === 'money') return new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR' }).format(value);
    const text = new Intl.NumberFormat(locale, { maximumSignificantDigits: 12 }).format(value);
    return kind === 'percent' ? `${text}%` : text;
  }

  const rows = lines.map((line): [string, string] => [t(line.labelKey), format(line)]);
  const text = resultText(title, rows, note);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast(t('tools.copied'));
    } catch {
      toast(t('tools.copyFailed'), 'error');
    }
  }

  async function share() {
    try {
      await navigator.share({ title, text });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof Error && error.name === 'AbortError')) toast(t('tools.shareFailed'), 'error');
    }
  }

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">{heading ?? t('tools.resultHeading')}</h2>
      <dl className="divide-y divide-border rounded-xl bg-teal-soft px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-3 py-2">
            <dt className="text-sm">{label}</dt>
            <dd className="ml-auto text-right font-bold break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void copy()}>
          <Copy aria-hidden="true" className="size-4" />
          {t('tools.copy')}
        </Button>
        {typeof navigator.share === 'function' && (
          <Button variant="outline" onClick={() => void share()}>
            <Share2 aria-hidden="true" className="size-4" />
            {t('tools.share')}
          </Button>
        )}
      </div>
    </div>
  );
}
