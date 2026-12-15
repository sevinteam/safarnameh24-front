export function toFaNum(val: number | string): string {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return num.toLocaleString('fa-IR');
}

export function formatFaTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const VERDICT_LABELS: Record<string, { label: string; colorClass: string }> = {
  indexable: { label: 'قابل ایندکس', colorClass: 'text-emerald-700' },
  noindex: { label: 'مسدود (Noindex)', colorClass: 'text-amber-700' },
  redirect: { label: 'ریدایرکت', colorClass: 'text-blue-700' },
  not_found: { label: '۴۰۴ واقعی', colorClass: 'text-slate-600' },
  error: { label: 'خطای سرور', colorClass: 'text-red-600' },
};
