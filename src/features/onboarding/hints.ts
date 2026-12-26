/** Short explanations shown under a choice, by its code. */
export const OPERATION_HINTS: Record<string, string> = {
  RETAIL: 'Selling directly to customers',
  WHOLESALE: 'Selling products in bulk',
  DISTRIBUTION: 'Supplying retailers or dealers',
  MANUFACTURING: 'Producing goods',
  SERVICES: 'Providing services',
}

export const MODULE_HINTS: Record<string, string> = {
  INVENTORY: 'Stock in, stock out, transfers',
  PURCHASES: 'Buying from suppliers',
  SALES: 'Invoices and orders',
  PARTIES: 'Accounts and balances',
  FINANCE: 'Payments, receipts, expenses',
  DISPATCH: 'Shipping orders',
  EMPLOYEES: 'Staff and their access',
  REPORTS: 'Stock and finance reports',
}
