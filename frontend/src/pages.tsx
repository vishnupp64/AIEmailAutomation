import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Bot, CheckCircle2, FileText, Inbox, Package, Plus,
  RefreshCw, Search, Send, Sparkles, Trash2, Upload, WandSparkles,
} from 'lucide-react';
import { api } from './api';
import { Empty, Loading, PageTitle } from './components';

type Any = { [key: string]: any };

function useData<T>(path: string, initial: T) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api<T>(path).then(setData).finally(() => setLoading(false));
  };

  useEffect(load, [path]);
  return { data, setData, loading, load };
}

export function Login() {
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const form = new FormData(event.currentTarget);
      const result = await api<Any>(`/auth/${register ? 'register' : 'login'}`, {
        method: 'POST', body: JSON.stringify(Object.fromEntries(form)),
      });
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      navigate('/');
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth">
    <section className="auth-story">
      <div className="brand hero"><span><Sparkles /></span>MailPilot AI</div>
      <div>
        <p className="eyebrow">YOUR INBOX, INTELLIGENTLY AUTOMATED</p>
        <h1>Turn every email into<br /><em>your next best action.</em></h1>
        <p>Private, local AI that reads, understands, and helps your team respond—without sending customer data to paid APIs.</p>
      </div>
      <div className="trust"><span>100% local AI</span><span>RAG-powered</span><span>Human approved</span></div>
    </section>
    <section className="auth-form"><form onSubmit={submit}>
      <div className="mobile-brand"><Sparkles /> MailPilot AI</div>
      <h2>{register ? 'Create your workspace' : 'Welcome back'}</h2>
      <p>{register ? 'Start automating customer conversations.' : 'Sign in to continue to your command center.'}</p>
      {register && <label>Full name<input name="name" placeholder="Alex Morgan" required /></label>}
      <label>Email address<input name="email" type="email" defaultValue={register ? '' : 'demo@example.com'} required /></label>
      <label>Password<input name="password" type="password" defaultValue={register ? '' : 'Demo123!'} minLength={8} required /></label>
      {error && <div className="error">{error}</div>}
      <button className="primary wide" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={18} /></button>
      <button type="button" className="link" onClick={() => setRegister(!register)}>
        {register ? 'Already have an account? Sign in' : 'New here? Create an account'}
      </button>
    </form></section>
  </div>;
}

export function Dashboard() {
  const { data: dashboard, loading } = useData<Any>('/dashboard', {});
  if (loading) return <Loading />;

  const cards = [
    ['Total emails', dashboard.emails || 0, Inbox, 'violet'],
    ['Active orders', dashboard.pending || 0, Package, 'blue'],
    ['AI actions', dashboard.aiActions || 0, WandSparkles, 'orange'],
    ['Knowledge docs', dashboard.documents || 0, FileText, 'green'],
  ];

  return <>
    <PageTitle title="Command center" subtitle="Your inbox and operations at a glance." />
    <div className="stats">{cards.map(([label, value, Icon, color]: any) => <article className="stat" key={label}>
      <div className={`icon ${color}`}><Icon /></div><div><p>{label}</p><strong>{value}</strong></div><span>Live</span>
    </article>)}</div>
    <div className="grid two">
      <section className="panel"><div className="panel-head"><div><h3>Order pipeline</h3><p>Current fulfillment distribution</p></div></div>
        <div className="pipeline">{(dashboard.statuses || []).map((status: Any) => <div key={status.status}>
          <span>{status.status.toLowerCase()}</span><div><i style={{ width: `${Math.max(8, status._count / (dashboard.orders || 1) * 100)}%` }} /></div><b>{status._count}</b>
        </div>)}{!dashboard.statuses?.length && <Empty>No order data yet</Empty>}</div>
      </section>
      <section className="panel"><div className="panel-head"><div><h3>Recent activity</h3><p>Automation and team events</p></div></div>
        <div className="activity">{(dashboard.logs || []).map((log: Any) => <div key={log.id}>
          <CheckCircle2 /><span><b>{log.action.replaceAll('_', ' ')}</b><small>{log.entity} · {new Date(log.createdAt).toLocaleString()}</small></span>
        </div>)}{!dashboard.logs?.length && <Empty>Your activity will appear here</Empty>}</div>
      </section>
    </div>
  </>;
}

export function Emails() {
  const { data: emails, loading, load } = useData<Any[]>('/email', []);
  const [selected, setSelected] = useState<Any>();
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(''); const [syncResult, setSyncResult] = useState('');
  async function openAttachment(attachment: Any) { const token = localStorage.getItem('token'); const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000/api'}/email/attachments/${attachment.id}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }); if (!response.ok) throw new Error('Unable to open attachment.'); const url = URL.createObjectURL(await response.blob()); window.open(url, '_blank', 'noopener,noreferrer'); setTimeout(() => URL.revokeObjectURL(url), 60_000); }
  async function sync() { setSyncing(true); setSyncError(''); setSyncResult(''); try { const result = await api<{ imported: number; failed?: number }>('/email/sync', { method: 'POST' }); await load(); setSyncResult(result.failed ? `Imported ${result.imported}; ${result.failed} message(s) could not be imported.` : `Imported ${result.imported} new message(s).`); } catch (error) { setSyncError(error instanceof Error ? error.message : 'Email sync failed.'); } finally { setSyncing(false); } }
  async function send() {
    if (!selected) return;
    await api('/email/send', { method: 'POST', body: JSON.stringify({ to: selected.from.match(/<(.+)>/)?.[1] || selected.from, subject: `Re: ${selected.subject}`, body: selected.suggestedReply, emailId: selected.id }) });
    load();
  }
  return <><PageTitle title="Inbox intelligence" subtitle="AI-triaged messages, ready for your review." action={<button className="primary" onClick={sync} disabled={syncing}><RefreshCw size={16} />{syncing ? 'Syncing…' : 'Sync Gmail'}</button>} />
    {syncError && <div className="error">{syncError}</div>}{syncResult && <div className="error" style={{ background: '#e7f8f1', color: '#27805e', marginBottom: 14 }}>{syncResult}</div>}
    {loading ? <Loading /> : <div className="mail-layout">
      <section className="panel mail-list">{emails.map((email) => <button key={email.id} className={selected?.id === email.id ? 'mail active' : 'mail'} onClick={() => setSelected(email)}>
        <div className="sender">{email.from[0]?.toUpperCase()}</div><span><b>{email.from}</b><strong>{email.subject}</strong><p>{email.summary || email.body}</p></span><time>{new Date(email.receivedAt).toLocaleDateString()}</time>
      </button>)}{!emails.length && <Empty>Connect Gmail in Settings, then sync your inbox.</Empty>}</section>
      <section className="panel reader">{selected ? <><div className="reader-head"><span className="tag">{selected.intent || 'General'}</span><h2>{selected.subject}</h2><p>From {selected.from}</p>{selected.attachments?.length > 0 && <p>{selected.attachments.map((attachment: Any) => <button className="link attachment-link" key={attachment.id} onClick={() => openAttachment(attachment)}>{attachment.filename}</button>)}</p>}</div><div className="email-body">{selected.body}</div><div className="draft"><div><Sparkles /> AI suggested reply</div><textarea value={selected.suggestedReply || ''} onChange={(event) => setSelected({ ...selected, suggestedReply: event.target.value })} /><button className="primary" onClick={send}><Send size={16} />Send reply</button></div></> : <Empty>Select an email to review its AI analysis.</Empty>}</section>
    </div>}</>;
}

export function Orders() {
  const [query, setQuery] = useState('');
  const { data: orders, loading, load } = useData<Any[]>(`/orders?q=${encodeURIComponent(query)}`, []);
  const [processing, setProcessing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]); const [editing, setEditing] = useState<Any>(); const [syncedPdfs, setSyncedPdfs] = useState(0);
  useEffect(() => { api<{ syncedPdfs: number }>('/orders/summary').then(result => setSyncedPdfs(result.syncedPdfs)).catch(() => undefined); }, [orders.length]);
  async function updateStatus(id: string, status: string) { await api(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); load(); }
  async function processPdfs() { setProcessing(true); try { await api('/email/reprocess-orders', { method: 'POST' }); await load(); } finally { setProcessing(false); } }
  function toggle(id: string) { setSelected(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]); }
  async function bulkDelete() { if (!selected.length || !window.confirm(`Delete ${selected.length} selected order(s)?`)) return; await api('/orders/bulk-delete', { method: 'DELETE', body: JSON.stringify({ ids: selected }) }); setSelected([]); await load(); }
  async function saveOrder(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!editing) return; const values = Object.fromEntries(new FormData(event.currentTarget)); await api(`/orders/${editing.id}`, { method: 'PATCH', body: JSON.stringify({ ...values, amount: values.amount ? Number(values.amount) : null, customerEmail: values.customerEmail || null, orderedAt: values.orderedAt || null }) }); setEditing(undefined); await load(); }
  const statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'REFUNDED', 'CANCELLED'];
  return <><PageTitle title="Orders" subtitle="Track every PDF-extracted order through fulfillment." action={<button className="primary" onClick={processPdfs} disabled={processing}>{processing ? 'Processing PDFs…' : 'Process imported PDFs'}</button>} /><div className="stats"><article className="stat"><div className="icon violet"><FileText /></div><div><p>Synced PDFs</p><strong>{syncedPdfs}</strong></div><span>Imported</span></article><article className="stat"><div className="icon blue"><Package /></div><div><p>Extracted orders</p><strong>{orders.length}</strong></div><span>Visible</span></article></div><div className="toolbar"><div className="search"><Search /><input placeholder="Search order or customer…" value={query} onChange={(event) => setQuery(event.target.value)} /></div>{selected.length > 0 && <button className="primary" onClick={bulkDelete}><Trash2 size={16} />Delete {selected.length}</button>}</div>
    {editing && <form className="panel template-form" onSubmit={saveOrder}><input name="orderNumber" defaultValue={editing.orderNumber} placeholder="Order number" required /><input name="customerName" defaultValue={editing.customerName} placeholder="Customer name" required /><input name="customerEmail" defaultValue={editing.customerEmail || ''} placeholder="Customer email" type="email" /><input name="amount" defaultValue={editing.amount || ''} placeholder="Amount" type="number" step="0.01" /><input name="currency" defaultValue={editing.currency} placeholder="Currency" maxLength={3} required /><input name="orderedAt" defaultValue={editing.orderedAt?.slice(0, 10) || ''} type="date" /><select name="status" defaultValue={editing.status}>{statuses.map(status => <option key={status}>{status}</option>)}</select><button className="primary">Save order</button><button type="button" className="link" onClick={() => setEditing(undefined)}>Cancel</button></form>}
    {loading ? <Loading /> : <section className="panel table-wrap"><table><thead><tr><th><input type="checkbox" checked={orders.length > 0 && selected.length === orders.length} onChange={() => setSelected(selected.length === orders.length ? [] : orders.map(order => order.id))} /></th><th>Order</th><th>Customer</th><th>Source email / PDF</th><th>Synced</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><input type="checkbox" checked={selected.includes(order.id)} onChange={() => toggle(order.id)} /></td><td><b>{order.orderNumber}</b></td><td>{order.customerName}<small>{order.customerEmail}</small></td><td>{order.email ? <><b>{order.email.from}</b><small>{order.email.attachments.map((file: Any) => file.filename).join(', ') || 'PDF attachment'}</small></> : <small>Source unavailable</small>}</td><td>{new Date(order.email?.createdAt || order.createdAt).toLocaleString()}</td><td>{order.currency} {Number(order.amount || 0).toFixed(2)}</td><td><select className={`status ${order.status.toLowerCase()}`} value={order.status} onChange={(event) => updateStatus(order.id, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td><td><button className="link" onClick={() => setEditing(order)}>Edit</button></td></tr>)}</tbody></table>{!orders.length && <Empty>No matching orders.</Empty>}</section>}</>;
}

export function Chat() {
  const [messages, setMessages] = useState<Any[]>([{ role: 'ai', text: 'Hello! Ask me anything about your indexed knowledge base.' }]);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  async function send(event: FormEvent) { event.preventDefault(); if (!text.trim()) return; const question = text; setText(''); setMessages((items) => [...items, { role: 'user', text: question }]); setBusy(true); try { const result = await api<Any>('/ai/chat', { method: 'POST', body: JSON.stringify({ message: question }) }); setMessages((items) => [...items, { role: 'ai', text: result.answer, sources: result.sources }]); } catch (requestError) { setMessages((items) => [...items, { role: 'ai', text: (requestError as Error).message }]); } finally { setBusy(false); } }
  return <><PageTitle title="Ask your workspace" subtitle="Answers grounded in your private knowledge base." /><section className="chat panel"><div className="messages">{messages.map((message, index) => <div className={`bubble ${message.role}`} key={index}>{message.role === 'ai' && <Bot />}<div>{message.text}{message.sources?.length > 0 && <small>{message.sources.map((source: Any) => source?.name).filter(Boolean).join(' · ')}</small>}</div></div>)}{busy && <div className="bubble ai"><Bot /><div>Thinking locally…</div></div>}</div><form onSubmit={send}><input value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask about policies, products, or orders…" /><button className="primary"><Send /></button></form></section></>;
}

export function Knowledge() {
  const input = useRef<HTMLInputElement>(null); const { data: documents, loading, load } = useData<Any[]>('/knowledge', []); const [busy, setBusy] = useState(false);
  async function upload(file?: File) { if (!file) return; setBusy(true); const body = new FormData(); body.append('file', file); try { await api('/knowledge', { method: 'POST', body }); load(); } finally { setBusy(false); } }
  async function remove(id: string) { await api(`/knowledge/${id}`, { method: 'DELETE' }); load(); }
  return <><PageTitle title="Knowledge base" subtitle="Teach your local AI using your trusted documents." action={<><input ref={input} hidden type="file" accept=".pdf,.docx,.txt,.md" onChange={(event) => upload(event.target.files?.[0])} /><button className="primary" onClick={() => input.current?.click()} disabled={busy}><Upload size={16} />{busy ? 'Indexing…' : 'Upload document'}</button></>} /><div className="upload-zone" onClick={() => input.current?.click()}><Upload /><h3>Drop knowledge here</h3><p>PDF, DOCX, TXT or Markdown · up to 15 MB</p></div>{loading ? <Loading /> : <div className="docs">{documents.map((document) => <article className="panel doc" key={document.id}><div className="file-icon"><FileText /></div><div><b>{document.name}</b><p>{document.chunkCount} searchable chunks · {new Date(document.createdAt).toLocaleDateString()}</p></div><span className={`tag ${document.status.toLowerCase()}`}>{document.status}</span><button className="icon-button" onClick={() => remove(document.id)}><Trash2 /></button></article>)}</div>}</>;
}

export function Templates() {
  const { data: templates, load } = useData<Any[]>('/templates', []); const [open, setOpen] = useState(false);
  async function add(event: FormEvent<HTMLFormElement>) { event.preventDefault(); await api('/templates', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }); setOpen(false); load(); }
  return <><PageTitle title="Prompt templates" subtitle="Reusable instructions for consistent customer communication." action={<button className="primary" onClick={() => setOpen(!open)}><Plus />New template</button>} />{open && <form className="panel template-form" onSubmit={add}><input name="name" placeholder="Template name" required /><input name="category" placeholder="Category" required /><input name="subject" placeholder="Subject line" required /><textarea name="prompt" placeholder="Tell the AI what to write…" required /><button className="primary">Save template</button></form>}<div className="template-grid">{templates.map((template) => <article className="panel template" key={template.id}><span className="tag">{template.category}</span><h3>{template.name}</h3><b>{template.subject}</b><p>{template.prompt}</p></article>)}</div></>;
}

export function Settings() {
  const { data: user } = useData<Any>('/me', {}); const [url, setUrl] = useState('');
  async function connect() { const result = await api<Any>('/email/oauth/url'); setUrl(result.url); window.open(result.url, '_blank'); }
  return <><PageTitle title="Settings" subtitle="Manage your account and local integrations." /><div className="grid settings"><section className="panel"><h3>Profile</h3><label>Name<input value={user.name || ''} readOnly /></label><label>Email<input value={user.email || ''} readOnly /></label></section><section className="panel"><h3>Gmail connection</h3><p>Authorize read and send access, then place the returned refresh token in your backend environment.</p><button className="primary" onClick={connect}>Connect Gmail</button>{url && <small>Authorization opened in a new window.</small>}</section><section className="panel"><h3>Local AI</h3><div className="integration"><i /><span><b>Ollama</b><small>llama3.2 + nomic-embed-text</small></span></div><div className="integration"><i /><span><b>ChromaDB</b><small>Local semantic vector store</small></span></div></section></div></>;
}
