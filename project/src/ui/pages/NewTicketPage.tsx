import React, { useState } from 'react';
import { createTicket } from '../../api/client';
import { useNavigate } from 'react-router-dom';

export function NewTicketPage(): JSX.Element {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const t = await createTicket({ title, description, priority });
      navigate(`/tickets/${t.id}`);
    } catch (err: any) {
      const msg = err?.error?.message || 'Failed to create ticket';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card" style={{ display: 'grid', gap: 12, maxWidth: 640 }}>
      <label>
        <div>Title</div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label>
        <div>Description</div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={6} />
      </label>
      <label>
        <div>Priority</div>
        <select value={priority} onChange={(e) => setPriority(e.target.value as any)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Ticket'}</button>
      </div>
    </form>
  );
}


