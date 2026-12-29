import { useEffect, useMemo, useState } from "react";
import { fetchHealth, fetchTickets } from "./api";
import TicketForm from "./components/TicketForm";
import "./App.css";

const CATEGORIES = ["", "Refund", "Damaged Item", "Payment Issue", "Late Delivery", "Account", "Other"];
const STATUSES = ["", "open", "in_progress", "resolved", "escalated"];
const pretty = (value = "") => value.replaceAll("_", " ");
const date = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

function Mark() {
  return <svg className="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="12" fill="url(#mark)"/><path d="M12 25.5 18.2 13l3.2 7.1 2.4-4.4L29 27H13.2" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="27.5" cy="12.5" r="2" fill="#C4B5FD"/><defs><linearGradient id="mark" x1="3" y1="2" x2="38" y2="39"><stop stopColor="#818CF8"/><stop offset="1" stopColor="#6D28D9"/></linearGradient></defs></svg>;
}
function Icon({ name }) {
  const paths = { search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>, refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.7 9a7 7 0 0 1 11.8-2L20 12M4 12l2.5 5a7 7 0 0 0 11.8-2"/></>, plus: <path d="M12 5v14M5 12h14"/>, spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></> };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function App() {
  const [tickets, setTickets] = useState([]); const [category, setCategory] = useState(""); const [status, setStatus] = useState(""); const [search, setSearch] = useState("");
  const [health, setHealth] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [selected, setSelected] = useState(null); const [formOpen, setFormOpen] = useState(false);
  async function loadTickets() { setLoading(true); setError(""); try { setTickets(await fetchTickets()); } catch (err) { setError(err.message); } finally { setLoading(false); } }
  async function loadHealth() { try { setHealth(await fetchHealth()); } catch { setHealth({ status: "offline", database: "disconnected" }); } }
  useEffect(() => { loadTickets(); loadHealth(); const timer = window.setInterval(loadHealth, 30000); return () => window.clearInterval(timer); }, []);
  const visible = useMemo(() => tickets.filter((t) => (!category || t.category === category) && (!status || t.status === status) && (!search || [t.customer_name, t.order_id, t.subject].some((v) => v?.toLowerCase().includes(search.toLowerCase())))), [tickets, category, status, search]);
  const count = (s) => tickets.filter((t) => t.status === s).length;
  const dbUp = health?.database === "connected";
  function created(ticket) { loadTickets(); if (ticket?.id) setSelected(ticket); }
  return <div className="app-shell">
    <header className="topbar glass">
      <div className="brand"><Mark/><div><div className="brand-line"><h1>ResolveIQ</h1><span className="console-pill">AI Support Console</span></div><p>Customer care, with clarity.</p></div></div>
      <div className="top-actions"><div className={`health ${dbUp ? "health-up" : "health-down"}`}><i/><span>{dbUp ? "API & MySQL connected" : health ? "API / MySQL offline" : "Checking services"}</span></div><button className="button primary" onClick={() => setFormOpen(true)}><Icon name="plus"/> New Ticket</button></div>
    </header>
    <main className="content">
      <section className="welcome"><div><div className="eyebrow">SUPPORT OVERVIEW <span/></div><h2>Your support desk, at a glance.</h2><p>Track customer requests and keep every resolution moving.</p></div><div className="sync-note"><span className="sync-dot"/> Live from MySQL</div></section>
      <section className="stats" aria-label="Ticket metrics">
        {[{label:"Total tickets",value:tickets.length,tone:"violet",hint:"Across all categories"},{label:"Open",value:count("open"),tone:"blue",hint:"Awaiting a response"},{label:"In progress",value:count("in_progress"),tone:"amber",hint:"Actively being handled"},{label:"Resolved / escalated",value:count("resolved")+count("escalated"),tone:"green",hint:`${count("resolved")} resolved · ${count("escalated")} escalated`}].map((x)=><article className="stat glass" key={x.label}><div className="stat-head"><span>{x.label}</span><span className={`stat-icon ${x.tone}`}><span/></span></div><strong>{x.value}</strong><small>{x.hint}</small></article>)}
      </section>
      <section className="workspace">
        <div className="ticket-workspace glass">
          <div className="workspace-head"><div><div className="section-kicker">INBOX</div><h2>Support tickets <span className="count-badge">{visible.length}</span></h2></div><button className="button subtle refresh" onClick={() => { loadTickets(); loadHealth(); }} disabled={loading}><Icon name="refresh"/> Refresh</button></div>
          <div className="toolbar"><label className="search-box"><Icon name="search"/><input aria-label="Search tickets" placeholder="Search name, order ID, or subject..." value={search} onChange={(e)=>setSearch(e.target.value)}/></label><select aria-label="Filter by category" value={category} onChange={(e)=>setCategory(e.target.value)}>{CATEGORIES.map((c)=><option key={c||"all"} value={c}>{c||"All categories"}</option>)}</select><select aria-label="Filter by status" value={status} onChange={(e)=>setStatus(e.target.value)}>{STATUSES.map((s)=><option key={s||"all"} value={s}>{s?pretty(s):"All statuses"}</option>)}</select></div>
          {error && <p className="alert error">{error}</p>}
          {loading ? <div className="empty"><span className="spinner"/> Loading tickets from MySQL…</div> : visible.length === 0 ? <div className="empty"><span className="empty-mark">⌕</span><strong>{tickets.length ? "No matching tickets" : "Your inbox is clear"}</strong><span>{tickets.length ? "Try another search or filter." : "New customer requests will appear here."}</span></div> : <div className="ticket-list">{visible.map((t)=><button type="button" key={t.id} className={`ticket-row ${selected?.id===t.id?"selected":""}`} onClick={()=>setSelected(t)}><div className="ticket-row-top"><span className="id-badge">#{t.id}</span><span className={`pill status-${t.status}`}>{pretty(t.status)}</span></div><h3>{t.subject}</h3><p className="row-description">{t.description}</p><div className="row-meta"><span className="customer"><span className="avatar">{t.customer_name?.trim()?.[0]?.toUpperCase()||"C"}</span>{t.customer_name}</span><span className="meta-divider"/><span>{t.order_id}</span><span className="category-pill">{t.category}</span><time>{date(t.created_at)}</time></div></button>)}</div>}
        </div>
        <aside className="detail glass">{selected ? <><div className="detail-head"><div><span className="section-kicker">TICKET DETAIL</span><h2>#{selected.id}</h2></div><button className="close-button" aria-label="Close ticket details" onClick={()=>setSelected(null)}>×</button></div><div className="detail-title"><h3>{selected.subject}</h3><span className={`pill status-${selected.status}`}>{pretty(selected.status)}</span></div><div className="detail-block"><span className="field-label">DESCRIPTION</span><p>{selected.description}</p></div><div className="detail-grid">{[["CUSTOMER",selected.customer_name],["EMAIL",selected.email],["PHONE",selected.phone||"Not provided"],["ORDER ID",selected.order_id],["CATEGORY",selected.category],["PRIORITY",selected.priority||"Normal"],["CREATED",date(selected.created_at)],["LAST UPDATED",date(selected.updated_at)]].map(([label,value])=><div className="detail-field" key={label}><span className="field-label">{label}</span><strong>{value}</strong></div>)}</div><button className="button ai-button" disabled><Icon name="spark"/> Run AI Resolution <span>(4-Agent CrewAI · Coming next)</span></button><p className="ai-note">Four agents will triage, retrieve policy, draft a reply, and review compliance.</p></> : <div className="detail-empty"><div className="detail-orb"><Icon name="spark"/></div><span className="section-kicker">TICKET WORKSPACE</span><h3>Select a ticket</h3><p>Choose a customer request to see its details and resolution context.</p></div>}</aside>
      </section>
      <footer>ResolveIQ <span>·</span> Thoughtful support, made actionable.</footer>
    </main>
    {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)setFormOpen(false);}}><div className="modal glass" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="modal-head"><div><span className="section-kicker">CUSTOMER INTAKE</span><h2 id="form-title">Create a support ticket</h2><p>Capture the issue and we’ll get it to the right place.</p></div><button className="close-button" aria-label="Close form" onClick={()=>setFormOpen(false)}>×</button></div><TicketForm onCreated={created}/></div></div>}
  </div>;
}
