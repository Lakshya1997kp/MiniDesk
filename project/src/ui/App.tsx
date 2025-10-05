import React from 'react';
import { Link, Outlet } from 'react-router-dom';

export function App(): JSX.Element {
  return (
    <div className="container">
      <header className="topbar">
        <Link to="/" className="brand">HelpDesk Mini</Link>
        <nav className="nav">
          <Link to="/tickets">Tickets</Link>
          <Link to="/tickets/new" className="btn btn-primary">New Ticket</Link>
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}


