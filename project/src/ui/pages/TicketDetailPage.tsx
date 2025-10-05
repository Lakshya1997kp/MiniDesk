import React, { useEffect, useState } from 'react';
import { Comment, getTicket, patchTicket, postComment, Ticket } from '../../api/client';
import { useParams } from 'react-router-dom';
import { SLATimer } from '../components/SLATimer';

export function TicketDetailPage(): JSX.Element {
  const { id } = useParams();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getTicket(id).then(setTicket).catch(() => setError('Failed to load ticket'));
  }, [id]);

  async function saveStatus(status: Ticket['status']) {
    if (!ticket) return;
    try {
      const updated = await patchTicket(ticket.id, { status, version: ticket.version });
      setTicket(updated);
      setError(null);
    } catch (e: any) {
      if (e?.error?.code === 'CONFLICT') {
        setError('Update conflict: This ticket has changed. Refresh and try again.');
      } else {
        setError('Failed to update ticket');
      }
    }
  }

  async function addComment() {
    if (!ticket || !comment.trim()) return;
    setSaving(true);
    try {
      const c: Comment = await postComment(ticket.id, { body: comment.trim() });
      setComment('');
      // Optimistically reflect latest comment
      setTicket({ ...(ticket as Ticket), latestCommentSnippet: c.body.slice(0, 80) });
    } catch {
      setError('Failed to post comment');
    } finally {
      setSaving(false);
    }
  }

  if (!id) return <div>Missing id</div>;
  if (!ticket) return <div className="card">Loading...</div>;

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="card">
        <h2 style={{ margin: 0 }}>{ticket.title}</h2>
        <div className="muted">{ticket.description}</div>
        <div className="row" style={{ marginTop: 4 }}>
          <span className="muted">Status: {ticket.status}</span>
          <span className="muted">Priority: {ticket.priority}</span>
          <SLATimer dueAt={ticket.slaDueAt} />
        </div>
      </div>

      <div className="card" style={{ display: 'flex', gap: 8 }}>
        <button className="btn" onClick={() => saveStatus('open')}>Mark Open</button>
        <button className="btn" onClick={() => saveStatus('in_progress')}>In Progress</button>
        <button className="btn" onClick={() => saveStatus('resolved')}>Resolve</button>
        <button className="btn" onClick={() => saveStatus('closed')}>Close</button>
      </div>

      <div className="card">
        <h3>Comments</h3>
        <div className="row">
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment" />
          <button className="btn btn-primary" onClick={addComment} disabled={saving || !comment.trim()}>{saving ? 'Posting...' : 'Post'}</button>
        </div>
        {ticket.latestCommentSnippet && (
          <div style={{ marginTop: 8 }} className="muted">Latest: {ticket.latestCommentSnippet}</div>
        )}
      </div>

      {error && <div className="card" style={{ color: 'salmon' }}>{error}</div>}
    </div>
  );
}


