import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { App } from './ui/App';
import { TicketsListPage } from './ui/pages/TicketsListPage';
import { NewTicketPage } from './ui/pages/NewTicketPage';
import { TicketDetailPage } from './ui/pages/TicketDetailPage';
import { HomePage } from './ui/pages/HomePage';
import './ui/styles.css';

const router = createBrowserRouter([
	{
		path: '/',
		element: <App />,
		children: [
      { path: '/', element: <HomePage /> },
			{ path: '/tickets', element: <TicketsListPage /> },
			{ path: '/tickets/new', element: <NewTicketPage /> },
			{ path: '/tickets/:id', element: <TicketDetailPage /> }
		]
	}
]);

async function bootstrap() {
	if (import.meta.env.DEV) {
		const { worker } = await import('./mocks/browser');
		await worker.start({ onUnhandledRequest: 'bypass' });
	}
	const rootElement = document.getElementById('root');
	if (!rootElement) throw new Error('Root element not found');
	createRoot(rootElement).render(<RouterProvider router={router} />);
}

bootstrap();


