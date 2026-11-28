import { useMemo, useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import type { Customer, Product, Transaction, TransactionItem, TransactionType } from '../../types/ledger.types'
import { Field, Modal, money } from '../shared'

export const TransactionModal = ({ customers, products, initialCustomerId, initialType = 'debt', initialAmount, initialNote, initialTransaction, onSave, onClose }: {
  customers: Customer[]
  products: Product[]
  initialCustomerId?: string
  initialType?: TransactionType
  initialAmount?: number
  initialNote?: string
  initialTransaction?: Transaction
  onSave: (input: { transactionId?: string; customerId?: string; customerName: string; type: TransactionType; items: TransactionItem[]; amount: number; note?: string; createdAt: string }) => void | Promise<void>
  onClose: () => void
}) => {
  const [customerName, setCustomerName] = useState(initialTransaction
    ? customers.find(customer => customer.id === initialTransaction.customerId)?.name ?? ''
    : customers.find(customer => customer.id === initialCustomerId)?.name ?? '')
  const [type, setType] = useState<TransactionType>(initialType)
  const [amount, setAmount] = useState(initialAmount?.toString() ?? '')
  const [itemName, setItemName] = useState('')
  const [qty, setQty] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')
  const [items, setItems] = useState<TransactionItem[]>(initialTransaction?.items ?? [])
  const [note, setNote] = useState(initialNote ?? '')
  const [date, setDate] = useState((initialTransaction?.createdAt ?? new Date().toISOString()).slice(0, 10))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const total = useMemo(() => items.reduce((sum, item) => sum + item.total, 0), [items])
  const addItem = () => {
    const name = itemName.trim()
    const quantity = Number(qty)
    const price = Number(unitPrice)
    if (!name || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price <= 0) {
      setError('أدخل اسم الصنف وكمية وسعراً صحيحاً قبل إضافته.')
      return
    }
    const product = products.find(item => item.active && item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())
    setItems(current => [...current, {
      productId: product?.id,
      productName: name,
      qty: quantity,
      unitPriceAtTime: price,
      total: price * quantity,
    }])
    setError('')
    setItemName('')
    setQty('1')
    setUnitPrice('')
  }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const customer = customers.find(item => item.name.trim().toLocaleLowerCase() === customerName.trim().toLocaleLowerCase())
    const finalAmount = type === 'payment' ? Number(amount) : total
    if (!customerName.trim()) { setError('اختر زبوناً أو اكتب اسمه أولاً.'); return }
    if (type === 'debt' && !items.length) { setError('أضف صنفاً واحداً على الأقل إلى الفاتورة.'); return }
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) { setError('يجب أن يكون إجمالي الحركة أكبر من صفر.'); return }
    if (!date) { setError('حدد تاريخ الفاتورة.'); return }
    setBusy(true)
    setError('')
    try {
      await onSave({
        transactionId: initialTransaction?.id,
        customerId: customer?.id,
        customerName: customerName.trim(),
        type,
        items: type === 'debt' ? items : [],
        amount: finalAmount,
        note: note.trim() || undefined,
        createdAt: new Date(`${date}T12:00:00`).toISOString(),
      })
      onClose()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'تعذّر حفظ الحركة. حاول مرة أخرى.')
    } finally {
      setBusy(false)
    }
  }
  return <Modal title={initialTransaction ? 'تعديل الفاتورة' : 'تسجيل حركة حساب'} onClose={onClose} wide>
    <form className="form-stack" onSubmit={event => void submit(event)}>
      {!initialTransaction && <div className="transaction-type-switch"><button type="button" className={type === 'debt' ? 'active debt' : ''} onClick={() => setType('debt')}>تسجيل فاتورة</button><button type="button" className={type === 'payment' ? 'active payment' : ''} onClick={() => setType('payment')}>تسجيل سداد</button></div>}
      <Field label="الزبون"><input required list="daftar-debtors" value={customerName} readOnly={Boolean(initialTransaction)} onChange={event => setCustomerName(event.target.value)} placeholder="اختر زبوناً أو اكتب اسماً جديداً" /><datalist id="daftar-debtors">{customers.map(customer => <option key={customer.id} value={customer.name} />)}</datalist></Field>
      <Field label="تاريخ الفاتورة"><input required type="date" value={date} onChange={event => setDate(event.target.value)} /></Field>
      {type === 'debt' && <>
        <div className="cart-entry invoice-item-entry">
          <Field label="اسم الصنف"><input list="daftar-products" value={itemName} onChange={event => {
            const name = event.target.value
            setItemName(name)
            const product = products.find(item => item.active && item.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase())
            if (product) setUnitPrice(product.price.toString())
          }} placeholder="مثال: كيس سكر" /><datalist id="daftar-products">{products.filter(product => product.active).map(product => <option key={product.id} value={product.name} />)}</datalist></Field>
          <Field label="الكمية"><input type="number" min="0.01" step="any" inputMode="decimal" value={qty} onChange={event => setQty(event.target.value)} /></Field>
          <Field label="سعر الواحدة"><input type="number" min="0.01" step="any" inputMode="decimal" value={unitPrice} onChange={event => setUnitPrice(event.target.value)} placeholder="ريال" /></Field>
          <button type="button" className="button button-outline add-item-button" onClick={addItem}><Plus size={16} /> إضافة صنف</button>
        </div>
        {items.length > 0 && <div className="cart-list invoice-item-list">
          {items.map((item, index) => <div className="invoice-item-row" key={`${item.productId ?? item.productName}-${index}`}><span><strong>{item.productName}</strong><small>الكمية: {item.qty} × سعر الواحدة: {money(item.unitPriceAtTime)}</small></span><strong>{money(item.total)}</strong><button type="button" className="icon-button danger-icon" onClick={() => setItems(current => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`حذف ${item.productName}`}><Trash2 size={16} /></button></div>)}
          <div className="cart-total"><span>إجمالي الفاتورة</span><strong>{money(total)}</strong></div>
        </div>}
        {!items.length && <p className="form-hint">أضف أصناف الفاتورة واحداً تلو الآخر. تُحسب قيمة كل صنف والإجمالي تلقائياً.</p>}
      </>}
      {type === 'payment' && <Field label="مبلغ السداد بالريال"><input required type="number" min="0.01" step="any" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} placeholder="أدخل المبلغ" /></Field>}
      <Field label="ملاحظة للفاتورة (اختياري)"><textarea rows={2} value={note} onChange={event => setNote(event.target.value)} placeholder="أضف تفاصيل أو ملاحظة" /></Field>
      {type === 'debt' && items.length > 0 && <p className="form-hint">ستُحفظ أسعار الأصناف كما أُدخلت في هذه الفاتورة.</p>}
      {error && <div className="inline-alert" role="alert">{error}</div>}
      <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}><Minus size={16} /> إلغاء</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'جارٍ الحفظ...' : initialTransaction ? 'حفظ تعديلات الفاتورة' : type === 'debt' ? 'حفظ الفاتورة' : 'حفظ السداد'}</button></div>
    </form>
  </Modal>
}
