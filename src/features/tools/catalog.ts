import en from '@/i18n/locales/en.json';
import hi from '@/i18n/locales/hi.json';

export const TOOL_IDS = ['age', 'emi', 'gst', 'electricity', 'percentage', 'date-difference', 'units', 'discount'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

const keywords: Record<ToolId, string> = {
  age: 'date of birth उम्र जन्म तारीख',
  emi: 'loan interest installment किस्त ऋण लोन',
  gst: 'tax bill कर टैक्स',
  electricity: 'power current units meter बिजली मीटर यूनिट',
  percentage: 'percent marks अंक',
  'date-difference': 'days between dates दिन अंतर',
  units: 'convert length weight temperature area लंबाई वज़न तापमान',
  discount: 'sale offer price छूट ऑफर',
};

export const isToolId = (value: string | undefined): value is ToolId => TOOL_IDS.includes(value as ToolId);

/** One list for the tools directory and site search; names come from the translations. */
export const TOOL_CATALOG = TOOL_IDS.map((id) => ({
  id,
  to: `/tools/${id}`,
  title_en: en.tools[id].title,
  title_hi: hi.tools[id].title,
  words: `${keywords[id]} ${en.tools[id].body} ${hi.tools[id].body}`,
}));

export function filterTools(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return TOOL_CATALOG.filter((tool) => {
    const text = `${tool.title_en} ${tool.title_hi} ${tool.words}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}
