import type { Customer, Product, Transaction, TransactionItem } from '../../types/ledger.types'

export const customerBalance = (customer: Customer, transactions: Transaction[]) => {
  const own = transactions.filter(tx => tx.customerId === customer.id && (!customer.cycleStartedAt || tx.createdAt > customer.cycleStartedAt))
  const debt = customer.openingBalance + own.filter(tx => tx.type === 'debt').reduce((sum, tx) => sum + tx.amount, 0)
  const paid = own.filter(tx => tx.type === 'payment').reduce((sum, tx) => sum + tx.amount, 0)
  return { debt, paid, remaining: Math.max(0, debt - paid), netPaid: paid }
}

export const buildItemsFromCatalog = (
  spokenItems: Array<{ name: string; qty: number }>,
  products: Product[],
): { items: TransactionItem[]; missing: string[] } => {
  const items: TransactionItem[] = []
  const missing: string[] = []
  for (const spoken of spokenItems) {
    const product = products.find(item => item.active && item.name.trim() === spoken.name.trim())
    if (!product) {
      missing.push(spoken.name)
      continue
    }
    items.push({ productId: product.id, productName: product.name, qty: spoken.qty, unitPriceAtTime: product.price, total: product.price * spoken.qty })
  }
  return { items, missing }
}

export const checkCreditLimit = (customer: Customer, transactions: Transaction[], newDebt: number) => {
  const remaining = customerBalance(customer, transactions).remaining
  return { exceededBy: Math.max(0, remaining + newDebt - customer.creditLimit), allowed: remaining + newDebt <= customer.creditLimit }
}

export const transactionAmount = (items: TransactionItem[], fallbackAmount?: number) =>
  items.length ? items.reduce((sum, item) => sum + item.total, 0) : fallbackAmount ?? 0

export const invoiceOutstandingAmounts = (transactions: Transaction[], openingBalance = 0): Map<string, number> => {
  const invoices = transactions
    .filter(transaction => transaction.type === 'debt')
    .slice()
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
  const payments = transactions.filter(transaction => transaction.type === 'payment')
  const paidByInvoice = new Map<string, number>()
  for (const payment of payments) {
    if (!payment.settlesTransactionId) continue
    paidByInvoice.set(
      payment.settlesTransactionId,
      (paidByInvoice.get(payment.settlesTransactionId) ?? 0) + payment.amount,
    )
  }
  let unappliedPayment = Math.max(0, payments
    .filter(payment => !payment.settlesTransactionId)
    .reduce((sum, payment) => sum + payment.amount, 0) - openingBalance)
  const outstanding = new Map<string, number>()
  for (const invoice of invoices) {
    const remaining = Math.max(0, invoice.amount - (paidByInvoice.get(invoice.id) ?? 0))
    const applied = Math.min(remaining, unappliedPayment)
    unappliedPayment -= applied
    outstanding.set(invoice.id, remaining - applied)
  }
  return outstanding
}
