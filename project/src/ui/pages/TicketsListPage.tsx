import React, { useEffect, useMemo, useState } from 'react';
import { listTickets, Ticket } from '../../api/client';
import { Pagination } from '../components/Pagination';
import { Link, useSearchParams } from 'react-router-dom';
import { SLATimer } from '../components/SLATimer';

export function TicketsListPage(): JSX.Element {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(qParam);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [offsetStack, setOffsetStack] = useState<number[]>([]);
  const limit = 10;

  useEffect(() => {
    const controller = new AbortController();
    listTickets({ q: qParam || undefined, limit, offset: offsetStack.at(-1) }).then((res) => {
      setTickets(res.items);
      setNextOffset(res.next_offset);
    }).catch(() => {}).finally(() => {});
    return () => controller.abort();
  }, [qParam, offsetStack.join(',')]);

  const hasPrev = useMemo(() => offsetStack.length > 0, [offsetStack]);

  return (
    <div className="card">
      <form onSubmit={(e) => { e.preventDefault(); setSearchParams((p) => { if (query) p.set('q', query); else p.delete('q'); return p; }); setOffsetStack([]); }} style={{ display: 'flex', gap: 8 }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title/description/latest comment" />
        <button type="submit" className="btn">Search</button>
      </form>
      <ul className="tickets" style={{ marginTop: 12 }}>
        {tickets.map((t) => (
          <li key={t.id} className="ticket">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <Link to={`/tickets/${t.id}`} style={{ fontWeight: 600, textDecoration: 'none', color: 'inherit' }}>{t.title}</Link>
                <div className="muted">{t.latestCommentSnippet || t.description.slice(0, 80)}</div>
                <div className="row" style={{ marginTop: 6 }}>
                  <span className="muted">Status: {t.status}</span>
                  <span className="muted">Priority: {t.priority}</span>
                  <SLATimer dueAt={t.slaDueAt} />
                </div>
              </div>
              <Link to={`/tickets/${t.id}`} className="btn">Open</Link>
            </div>
          </li>
        ))}
      </ul>
      <Pagination
        nextOffset={nextOffset}
        onNext={() => { if (nextOffset != null) setOffsetStack((s) => [...s, nextOffset]); }}
        hasPrev={hasPrev}
        onPrev={() => setOffsetStack((s) => s.slice(0, -1))}
      />
    </div>
  );
}


