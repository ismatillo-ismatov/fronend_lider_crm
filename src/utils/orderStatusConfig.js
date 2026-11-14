export const STATUS_CONFIG = {
  new: { label: 'Yangi buyurtmalar', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  accepted: { label: 'Qabul qilingan', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  ready: { label: 'Dostafkaga tayyor', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  delivering: { label: 'Yetkazilmoqda', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', dot: 'bg-teal-500' },
  delivered: { label: 'Yetkazib berilgan', bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300', dot: 'bg-emerald-600' },
  later: { label: 'Keyin oladi', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', dot: 'bg-indigo-500' },
  hold: { label: 'Hold', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
  callback: { label: 'Qayta aloqa', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', dot: 'bg-cyan-500' },
  calback: { label: 'Qayta aloqa', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', dot: 'bg-cyan-500' },
  archived: { label: 'Arxiv', bg: 'bg-slate-900', text: 'text-white', border: 'border-slate-900', dot: 'bg-emerald-400' },
  returned: { label: 'Qaytib kelgan', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500' },
  canceled: { label: 'Bekor qilingan', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
};

export const STATUS_OPTIONS = [
  { value: 'new', label: 'Yangi buyurtmalar', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'accepted', label: 'Qabul qilingan', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'ready', label: 'Dostafkaga tayyor', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'delivering', label: 'Yetkazilmoqda', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'delivered', label: 'Yetkazib berilgan', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { value: 'later', label: 'Keyin oladi', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'hold', label: 'Hold', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'calback', label: 'Qayta aloqa', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { value: 'archived', label: 'Arxiv', color: 'bg-slate-900 text-white border-slate-900' },
  { value: 'returned', label: 'Qaytib kelgan', color: 'bg-red-50 text-red-700 border-red-200' },
  { value: 'canceled', label: 'Bekor qilingan', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export function formatCardNumber(val) {
  const cleaned = String(val || '').replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^\d+$/.test(cleaned)) {
    return cleaned.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  return String(val || '');
}
