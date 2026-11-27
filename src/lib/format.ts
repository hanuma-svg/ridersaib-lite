const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(amount: number, decimals = false): string {
  if (!Number.isFinite(amount)) return '₹0';
  return decimals
    ? `₹${inrDecimalFormatter.format(amount)}`
    : `₹${inrFormatter.format(Math.round(amount))}`;
}

export function formatIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

const istDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
});

const istTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatIstDate(iso: string): string {
  return istDateFormatter.format(new Date(iso));
}

export function formatIstTime(iso: string): string {
  return istTimeFormatter.format(new Date(iso)).toLowerCase();
}

export function formatIstShiftWindow(startIso: string, endIso: string): string {
  return `${formatIstDate(startIso)}, ${formatIstTime(startIso)} to ${formatIstTime(endIso)}`;
}
