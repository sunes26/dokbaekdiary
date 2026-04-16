/** YYYY-MM-DD 문자열 → "2026년 3월 8일" */
export function formatKoreanDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${Number(y)}년 ${Number(m)}월 ${Number(d)}일`;
}

/** Date 객체 → "2026년 3월 8일" */
export function formatKoreanDateFromObj(date: Date): string {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/** Date 객체 → "YYYY-MM-DD" */
export function toISODateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD → "3월 8일" */
export function formatKoreanShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${Number(m)}월 ${Number(d)}일`;
}
