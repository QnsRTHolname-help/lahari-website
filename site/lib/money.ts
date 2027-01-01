const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatRupees(amount: number): string {
  return `₹${rupees.format(amount)}`;
}
