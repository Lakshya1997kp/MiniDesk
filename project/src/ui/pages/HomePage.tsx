import React from 'react';
import { Link } from 'react-router-dom';

export function HomePage(): JSX.Element {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>HelpDesk Mini</h2>
      <p style={{ color: 'var(--muted-fg)' }}>
        A lightweight ticketing system demo with SLA timers, assignments, threaded comments,
        searchable timeline, pagination, and optimistic updates — fully mocked via MSW.
      </p>
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <Link className="btn" to="/tickets">View Tickets</Link>
        <Link className="btn btn-primary" to="/tickets/new">Create Ticket</Link>
      </div>
    </div>
  );
}


