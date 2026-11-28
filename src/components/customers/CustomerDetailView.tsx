import { ArrowRight, ArrowUpLeft, ArrowDownLeft, CalendarClock, Check, CircleDollarSign, FileClock, Pencil, Plus } from 'lucide-react'
import type { ArchiveCycle, Customer, Transaction } from '../../types/ledger.types'
import { money } from '../shared'
import { invoiceOutstandingAmounts } from '../../services/ledger/ledgerEngine'

export const CustomerDetailView = ({ customer, transactions, archives, balance, onBack, onNewTransaction, onEditInvoice, onPayInvoices, onCloseCycle }: {
  customer: Customer
  transactions: Transaction[]
  archives: ArchiveCycle[]
  balance: { debt: number; paid: number; remaining: number }
  onBack: () => void
  onNewTransaction: (type: 'debt' | 'payment') => void
  onEditInvoice: (invoice: Transaction) => void
  onPayInvoices: (invoiceIds: string[]) => void
  onCloseCycle: () => void
}) => {
  const ratio = customer.creditLimit ? balance.remaining / customer.creditLimit : 0
  const level = ratio >= 0.9 ? 'critical' : ratio >= 0.7 ? 'warning' : 'healthy'
  const invoices = transactions.filter(transaction => transaction.type === 'debt')
  const payments = transactions.filter(transaction => transaction.type === 'payment')
  const outstanding = invoiceOutstandingAmounts(transactions, customer.openingBalance)
  const outstandingInvoices = invoices.filter(invoice => (outstanding.get(invoice.id) ?? invoice.amount) > 0)
  return <div className="detail-view">
    <button className="back-link" onClick={onBack}><ArrowRight size={17} /> العودة إلى الزبائن</button>
    <section className="detail-profile"><div className="large-avatar">{customer.name.slice(0, 1)}</div><div className="profile-info"><h2>{customer.name}</h2><p dir="ltr">{customer.phone || 'لا يوجد رقم هاتف'}</p><span className="cycle-badge"><CalendarClock size={14} /> حساب {customer.cycle === 'weekly' ? 'أسبوعي' : 'شهري'}</span></div><div className="profile-actions"><button className="button button-quiet" onClick={onCloseCycle}>إغلاق الدورة</button><button className="button button-primary" onClick={() => onNewTransaction('debt')}><Plus size={17} /> تسجيل دين</button></div></section>
    <div className="detail-metrics"><article><span>إجمالي الدين</span><strong>{money(balance.debt)}</strong><ArrowUpLeft className="metric-icon amber" size={18} /></article><article><span>الصافي المسدد</span><strong>{money(balance.paid)}</strong><ArrowDownLeft className="metric-icon teal" size={18} /></article><article className={`remaining-metric ${level}`}><span>المتبقي الفعلي</span><strong>{money(balance.remaining)}</strong><CircleDollarSign className={`metric-icon ${level}`} size={18} /></article></div>
    {customer.creditLimit > 0 && <div className={`credit-meter ${level}`}><div className="meter-label"><span>سقف الدين</span><strong>{money(customer.creditLimit)} <small>— {Math.round(ratio * 100)}٪ مستخدم</small></strong></div><div className="progress-track"><span className={level} style={{ width: `${Math.min(ratio * 100, 100)}%` }} /></div></div>}
    <section className="content-card history-card invoice-history">
      <div className="section-heading inside"><div><h3>فواتير الزبون</h3><p>{invoices.length ? `${invoices.length} فاتورة، مرتبة من الأحدث إلى الأقدم` : 'تفاصيل كل فاتورة ومبالغها'}</p></div><div className="invoice-actions"><button className="button button-outline" onClick={() => onNewTransaction('payment')}><ArrowDownLeft size={17} /> تسجيل سداد</button>{outstandingInvoices.length > 0 && <button className="button button-primary" onClick={() => onPayInvoices(outstandingInvoices.map(invoice => invoice.id))}><Check size={17} /> دفع الكل</button>}</div></div>
      {invoices.length ? <div className="invoice-list">{invoices.map(invoice => {
        const remaining = outstanding.get(invoice.id) ?? invoice.amount
        return <article className="invoice-card" key={invoice.id}>
          <div className="invoice-header"><div><strong>فاتورة</strong><small>{new Date(invoice.createdAt).toLocaleDateString('ar-YE', { year: 'numeric', month: '2-digit', day: '2-digit' })}</small></div><span className={`invoice-status ${remaining ? 'unpaid' : 'paid'}`}>{remaining ? `متبقي ${money(remaining)}` : 'مدفوعة'}</span></div>
          {invoice.items.length ? <ol className="invoice-items">{invoice.items.map((item, index) => <li key={`${invoice.id}-${index}`}><span className="invoice-item-name">{item.productName}</span><span>الكمية: {item.qty}</span><span>سعر الواحدة: {money(item.unitPriceAtTime)}</span><strong>{money(item.total)}</strong></li>)}</ol> : <div className="legacy-invoice"><FileClock size={17} /><span>دين قديم بدون تفاصيل. عدّل الفاتورة لإضافة الأصناف.</span></div>}
          {invoice.note && <p className="invoice-note"><strong>ملاحظة:</strong> {invoice.note}</p>}
          <div className="invoice-total"><span>إجمالي الفاتورة</span><strong>{money(invoice.amount)}</strong></div>
          <div className="invoice-buttons"><button className="button button-quiet" onClick={() => onEditInvoice(invoice)}><Pencil size={15} /> تعديل الفاتورة</button>{remaining > 0 && <button className="button button-outline" onClick={() => onPayInvoices([invoice.id])}><Check size={16} /> مدفوعة</button>}</div>
        </article>
      })}</div> : <div className="empty-state compact"><FileClock size={28} /><strong>لا توجد فواتير بعد</strong><p>سجّل فاتورة جديدة لتظهر تفاصيلها هنا.</p><button className="button button-primary" onClick={() => onNewTransaction('debt')}><Plus size={16} /> تسجيل فاتورة</button></div>}
    </section>
    {payments.length > 0 && <section className="content-card history-card"><div className="section-heading inside"><div><h3>سجل السداد</h3><p>جميع المبالغ المسددة لهذا الزبون</p></div></div><div className="history-list">{payments.map(payment => <article className="history-row" key={payment.id}><span className="history-icon payment"><ArrowDownLeft size={17} /></span><div className="history-description"><strong>{payment.settlesTransactionId ? 'سداد فاتورة' : 'سداد'}</strong><small>{new Date(payment.createdAt).toLocaleDateString('ar-YE', { year: 'numeric', month: 'long', day: 'numeric' })}{payment.note ? ` • ${payment.note}` : ''}</small></div><strong className="paid-amount">− {money(payment.amount)}</strong></article>)}</div></section>}
    {archives.length > 0 && <section className="archive-note"><FileClock size={18} /><span>تم إغلاق {archives.length.toLocaleString('ar-YE')} دورة حساب سابقة، وآخر رصيد مرحّل {money(archives[0].remaining)}.</span></section>}
  </div>
}
