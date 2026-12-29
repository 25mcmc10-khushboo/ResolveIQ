import { useState } from "react";
import { createTicket } from "../api";

const CATEGORIES = ["Refund", "Damaged Item", "Payment Issue", "Late Delivery", "Account", "Other"];
const INITIAL_FORM = { customer_name: "", email: "", phone: "", order_id: "", category: "Refund", subject: "", description: "" };

export default function TicketForm({ onCreated }) {
  const [form, setForm] = useState(INITIAL_FORM); const [submitting, setSubmitting] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  function handleChange(e) { const { name, value } = e.target; setForm((prev) => ({ ...prev, [name]: value })); }
  async function handleSubmit(e) {
    e.preventDefault(); setError(""); setSuccess(""); setSubmitting(true);
    try { const created = await createTicket({ ...form, phone: form.phone.trim() || null }); setSuccess(`Ticket #${created.id} created successfully.`); setForm(INITIAL_FORM); onCreated(created); }
    catch (err) { setError(err.message); } finally { setSubmitting(false); }
  }
  return <form className="ticket-form" onSubmit={handleSubmit}>
    {error && <p className="alert error" role="alert">{error}</p>}{success && <p className="alert success" role="status">{success}</p>}
    <div className="form-grid">
      <label>Customer name *<input name="customer_name" value={form.customer_name} onChange={handleChange} placeholder="Asha Verma" minLength="2" maxLength="120" autoComplete="name" required /></label>
      <label>Email address *<input type="email" name="email" value={form.email} onChange={handleChange} placeholder="asha@example.com" autoComplete="email" required /></label>
      <label>Phone <span>(optional)</span><input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+1 555 0100" autoComplete="tel" /></label>
      <label>Order ID *<input name="order_id" value={form.order_id} onChange={handleChange} placeholder="ORD-1042" minLength="2" maxLength="64" required /></label>
      <label>Category *<select name="category" value={form.category} onChange={handleChange}>{CATEGORIES.map((cat)=><option key={cat} value={cat}>{cat}</option>)}</select></label>
      <label>Subject *<input name="subject" value={form.subject} onChange={handleChange} placeholder="Briefly describe the issue" minLength="3" maxLength="200" required /></label>
    </div>
    <label>Description *<textarea name="description" rows={4} value={form.description} onChange={handleChange} placeholder="Share what happened and how we can help…" minLength="10" maxLength="4000" required /></label>
    <button type="submit" className="button primary submit-button" disabled={submitting}>{submitting ? <><span className="spinner"/> Submitting ticket…</> : "Create support ticket"}</button>
  </form>;
}
