export const categories = ['crop','guide','seed','scheme','calendar'] as const;
export const labels = { crop: ['फसल पुस्तकालय','Crop library'], guide: ['खेती की विधि','Cultivation guides'], seed: ['बीज एवं उर्वरक शिक्षा','Seed and fertilizer education'], scheme: ['कृषि योजनाएँ','Agriculture schemes'], calendar: ['कृषि कैलेंडर','Farming calendar'] };
export function calculateCost(expenses: number[], area: number, yieldTotal: number, price: number) {
  if ([...expenses, area, yieldTotal, price].some(v => !Number.isFinite(v) || v < 0) || area === 0) return null;
  const cost = expenses.reduce((a,b) => a+b,0), revenue = yieldTotal*price;
  if (!Number.isFinite(cost) || !Number.isFinite(revenue)) return null;
  return { cost, revenue, profit: revenue-cost, perAcre: cost/area, breakEven: yieldTotal > 0 ? cost/yieldTotal : null };
}
