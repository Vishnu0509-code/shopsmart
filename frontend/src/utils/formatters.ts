export function formatCurrency(
  amount: number,
  _currencyCode: string = 'INR',
  currencySymbol: string = '₹'
): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${currencySymbol}0.00`;
  }

  try {
    // Format number with proper locale commas
    const formattedNumber = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

    return `${currencySymbol}${formattedNumber}`;
  } catch {
    return `${currencySymbol}${amount.toFixed(2)}`;
  }
}

export function formatDate(dateStr: string, format: string = 'YYYY-MM-DD'): string {
  if (!dateStr) return '';
  try {
    const [year, month, day] = dateStr.split('T')[0].split('-');
    if (!year || !month || !day) return dateStr;

    if (format === 'DD/MM/YYYY') {
      return `${day}/${month}/${year}`;
    } else if (format === 'MM/DD/YYYY') {
      return `${month}/${day}/${year}`;
    }
    // Default YYYY-MM-DD
    return `${year}-${month}-${day}`;
  } catch {
    return dateStr;
  }
}

export function formatNumber(val: number): string {
  if (isNaN(val) || val === null || val === undefined) return '0';
  return new Intl.NumberFormat().format(val);
}
