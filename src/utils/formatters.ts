export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(val: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nextDocId(prefix: string, existingIds: string[], startNum: number): string {
  let max = startNum;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n >= max) max = n + 1;
    }
  }
  return `${prefix}${max}`;
}

export type SemanticTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function getToneClasses(tone: SemanticTone): string {
  switch (tone) {
    case 'success':
      return 'text-[#107E3E] bg-[#ECFDF5] border-[#A7F3D0]';
    case 'warning':
      return 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]';
    case 'danger':
      return 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]';
    case 'info':
      return 'text-[#0057B8] bg-[#EFF6FF] border-[#BFDBFE]';
    default:
      return 'text-[#475569] bg-[#F8FAFC] border-[#E2E8F0]';
  }
}
