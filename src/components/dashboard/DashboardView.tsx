import { ArrowLeft, Mic2, Plus, Search, TrendingUp, TriangleAlert, UserRound, UsersRound } from 'lucide-react'
import type { Customer } from '../../types/ledger.types'
import { money } from '../shared'
import { useMemo, useState } from 'react'

export interface CustomerWithBalance extends Customer {
  debt: number
  paid: number
  remaining: number
}

const latinNameSpellings: Record<string, string> = {
  ahmed: 'احمد',
  ahmad: 'احمد',
  mohammed: 'محمد',
  mohamed: 'محمد',
  mohammad: 'محمد',
}

const normalizeNameSearch = (text: string) => text.toLocaleLowerCase()
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/[\u064B-\u065F\u0670]/g, '')

export const DashboardView = ({ customers, onCustomers, onSelectCustomer, onVoice, onAddTransaction }: {
  customers: CustomerWithBalance[]
  onCustomers: () => void
  onSelectCustomer: (id: string) => void
  onVoice: () => void
  onAddTransaction: () => void
}) => {
  const [search, setSearch] = useState('')
  const matches = useMemo(() => {
    const query = normalizeNameSearch(search.trim())
    const latinSpelling = Object.entries(latinNameSpellings).find(([latin]) => latin.startsWith(query))
    const arabicQuery = latinSpelling?.[1].slice(0, query.length)
    return query ? customers.filter(customer => {
      const firstName = normalizeNameSearch(customer.name).split(/\s+/)[0]
      return firstName.includes(query) || Boolean(arabicQuery && firstName.includes(arabicQuery))
    }) : []
  }, [customers, search])
  const alerts = customers.filter(customer => customer.creditLimit > 0 && customer.remaining / customer.creditLimit >= 0.7)
  const debtors = [...customers].filter(customer => customer.remaining > 0).sort((a, b) => b.remaining - a.remaining).slice(0, 5)
  return <div className="dashboard-layout">
    <section className="debtor-search-panel" aria-label="البحث عن زبون">
      <label className="search-field debtor-search"><Search size={19} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن زبون بالاسم..." aria-label="ابحث عن زبون بالاسم" /></label>
      {search.trim() && <div className="debtor-search-results" role="list">
        {matches.map(customer => <button key={customer.id} role="listitem" onClick={() => onSelectCustomer(customer.id)}><span className="customer-avatar"><UserRound size={17} /></span><span><strong>{customer.name}</strong><small>الرصيد المتبقي: {money(customer.remaining)}</small></span><ArrowLeft size={17} /></button>)}
        {!matches.length && <p>لا يوجد زبون بهذا الاسم. جرّب جزءاً من الاسم الأول.</p>}
      </div>}
    </section>
    {alerts.length > 0 && <div className="alert-banner"><span className="alert-icon"><TriangleAlert size={20} /></span><div><strong>تنبيه بشأن سقف الدين</strong><p>{alerts.length} زبائن اقتربوا من سقف حسابهم أو تجاوزوه. راجع حساباتهم قبل تسجيل دين جديد.</p></div><button onClick={onCustomers}>عرض الزبائن <ArrowLeft size={16} /></button></div>}
    <section className="welcome-panel"><div className="welcome-copy"><span className="welcome-kicker">دفتر محلك بين يديك</span><h2>حسابات واضحة، وراحة بال أكبر</h2><p>سجّل الديون والسداد، وتابع رصيد كل زبون من مكان واحد.</p><div className="welcome-actions"><button className="button button-light" onClick={onAddTransaction}><Plus size={17} /> حركة جديدة</button><button className="button button-outline-light" onClick={onVoice}><Mic2 size={17} /> سجّل بصوتك</button></div></div><div className="welcome-art" aria-hidden="true"><div className="art-circle"><span>د</span></div><div className="art-card art-card-one"><TrendingUp size={18} /><span>حسابات منظّمة</span></div><div className="art-card art-card-two"><UsersRound size={18} /><span>زبائنك في مكان واحد</span></div></div></section>
    <div className="section-heading"><div><h2>حسابات تحتاج متابعة</h2><p>أعلى الأرصدة المتبقية على زبائنك</p></div><button className="text-button" onClick={onCustomers}>كل الزبائن <ArrowLeft size={16} /></button></div>
    {debtors.length ? <section className="debtor-list">{debtors.map(customer => {
      const ratio = customer.creditLimit ? customer.remaining / customer.creditLimit : 0
      const level = ratio >= 0.9 ? 'critical' : ratio >= 0.7 ? 'warning' : 'healthy'
      return <article className="debtor-row" key={customer.id}><span className="customer-avatar">{customer.name.slice(0, 1)}</span><div className="debtor-info"><strong>{customer.name}</strong><small>{customer.cycle === 'weekly' ? 'حساب أسبوعي' : 'حساب شهري'}</small></div><div className="limit-progress"><div className="progress-track"><span className={level} style={{ width: `${Math.min(ratio * 100, 100)}%` }} /></div><small>{Math.round(ratio * 100)}٪ من السقف</small></div><strong className="debtor-balance">{money(customer.remaining)}</strong><span className={`status-dot ${level}`} /></article>
    })}</section> : <div className="empty-state"><span>✨</span><strong>أحسنت! لا توجد مبالغ متأخرة</strong><p>ستظهر الحسابات هنا عند تسجيل دين جديد.</p></div>}
    <div className="dashboard-bottom"><div className="mini-info-card"><span className="mini-icon teal"><UsersRound size={20} /></span><div><strong>{customers.length.toLocaleString('ar-YE')} زبائن</strong><small>مسجلون في دفترك</small></div><button className="icon-button" onClick={onCustomers} aria-label="قائمة الزبائن"><ArrowLeft size={18} /></button></div><div className="mini-info-card"><span className="mini-icon gold"><TrendingUp size={20} /></span><div><strong>{customers.filter(customer => customer.remaining === 0).length.toLocaleString('ar-YE')} حسابات مسددة</strong><small>زبائن بلا رصيد متبقٍ</small></div></div></div>
  </div>
}
