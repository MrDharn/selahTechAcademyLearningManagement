/** "just now", "5 min ago", "3 h ago", "2 d ago", then the calendar date. */
export function formatTimeAgo(isoDateText: string, now: Date = new Date()): string {
  const secondsAgo = Math.max(0, Math.round((now.getTime() - new Date(isoDateText).getTime()) / 1000));
  if (secondsAgo < 45) return 'just now';
  if (secondsAgo < 3600) return `${Math.max(1, Math.round(secondsAgo / 60))} min ago`;
  if (secondsAgo < 86400) return `${Math.round(secondsAgo / 3600)} h ago`;
  if (secondsAgo < 7 * 86400) return `${Math.round(secondsAgo / 86400)} d ago`;
  return new Date(isoDateText).toLocaleDateString();
}

export function formatKoboAsNaira(amountInKobo: number): string {
  if (amountInKobo === 0) return 'Free';
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 }).format(amountInKobo / 100);
}

/**
 * Short money text for tight spaces (stat tiles, chart labels): 950 -> ₦950, 25,000 -> ₦25K, 1,250,000 -> ₦1.3M.
 * Use formatKoboAsNaira where the exact amount matters (prices, receipts, payment tables).
 */
export function formatKoboAsCompactNaira(amountInKobo: number): string {
  const amountInNaira = Math.round(Math.abs(amountInKobo) / 100);
  const signPrefix = amountInKobo < 0 ? '-' : '';
  const sizeSteps = [
    { divisor: 1_000_000_000, suffix: 'B' },
    { divisor: 1_000_000, suffix: 'M' },
    { divisor: 1_000, suffix: 'K' },
  ];
  for (let stepIndex = 0; stepIndex < sizeSteps.length; stepIndex += 1) {
    const { divisor, suffix } = sizeSteps[stepIndex];
    if (amountInNaira < divisor) continue;
    const roundedToOneDecimal = Math.round((amountInNaira / divisor) * 10) / 10;
    // 999,950 rounds up to "1000K": show it as the next size up instead ("1M").
    if (roundedToOneDecimal >= 1000 && stepIndex > 0) return `${signPrefix}₦1${sizeSteps[stepIndex - 1].suffix}`;
    return `${signPrefix}₦${roundedToOneDecimal}${suffix}`;
  }
  return `${signPrefix}₦${amountInNaira}`;
}

export function convertNairaToKobo(amountInNaira: number): number {
  return Math.round(amountInNaira * 100);
}

export function formatCalendarDate(isoDateString: string | null): string {
  if (!isoDateString) return '-';
  return new Date(isoDateString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDurationInMinutesAndSeconds(totalSeconds: number | null): string {
  if (totalSeconds === null) return '';
  const wholeMinutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${wholeMinutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

export function formatFileSize(fileSizeInBytes: number): string {
  if (fileSizeInBytes < 1024) return `${fileSizeInBytes} B`;
  if (fileSizeInBytes < 1024 * 1024) return `${Math.round(fileSizeInBytes / 1024)} KB`;
  return `${(fileSizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
}
