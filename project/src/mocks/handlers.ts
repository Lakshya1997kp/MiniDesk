import { http, HttpResponse } from 'msw';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEYS = {
	TICKETS: 'helpdesk:tickets',
	COMMENTS: 'helpdesk:comments',
	IDEMPOTENCY: 'helpdesk:idempotency',
	RATE_LIMIT: 'helpdesk:rate',
	USER: 'helpdesk:user'
} as const;

type Ticket = {
	id: string;
	title: string;
	description: string;
	status: 'open' | 'in_progress' | 'resolved' | 'closed';
	priority: 'low' | 'medium' | 'high';
	assigneeId?: string;
	creatorId: string;
	slaDueAt: string;
	version: number;
	createdAt: string;
	updatedAt: string;
	latestCommentSnippet?: string;
};

type Comment = {
	id: string;
	ticketId: string;
	authorId: string;
	body: string;
	createdAt: string;
};

type Paginated<T> = {
	items: T[];
	next_offset: number | null;
};

function readJSON<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

function writeJSON<T>(key: string, value: T): void {
	localStorage.setItem(key, JSON.stringify(value));
}

function nowIso(): string {
	return new Date().toISOString();
}

function getUserId(): string {
	let uid = localStorage.getItem(STORAGE_KEYS.USER);
	if (!uid) {
		uid = uuidv4();
		localStorage.setItem(STORAGE_KEYS.USER, uid);
	}
	return uid;
}

function rateLimit(): HttpResponse | null {
	const user = getUserId();
	const windowMs = 60_000;
	const max = 60;
	const data = readJSON<Record<string, { windowStart: number; count: number }>>(STORAGE_KEYS.RATE_LIMIT, {});
	const key = user;
	const now = Date.now();
	const entry = data[key];
	if (!entry || now - entry.windowStart > windowMs) {
		data[key] = { windowStart: now, count: 1 };
		writeJSON(STORAGE_KEYS.RATE_LIMIT, data);
		return null;
	}
	if (entry.count + 1 > max) {
		return HttpResponse.json({ error: { code: 'RATE_LIMIT' } }, { status: 429 });
	}
	entry.count += 1;
	writeJSON(STORAGE_KEYS.RATE_LIMIT, data);
	return null;
}

function matchesSearch(t: Ticket, q?: string): boolean {
	if (!q) return true;
	const lc = q.toLowerCase();
	return (
		t.title.toLowerCase().includes(lc) ||
		t.description.toLowerCase().includes(lc) ||
		(t.latestCommentSnippet || '').toLowerCase().includes(lc)
	);
}

export const handlers = [
	http.post('/api/tickets', async ({ request }) => {
		const rl = rateLimit();
		if (rl) return rl;
		const idk = request.headers.get('Idempotency-Key') || uuidv4();
		const idemp = readJSON<Record<string, Ticket>>(STORAGE_KEYS.IDEMPOTENCY, {});
		if (idemp[idk]) {
			return HttpResponse.json(idemp[idk], { status: 200 });
		}
		const body = (await request.json()) as { title?: string; description?: string; priority?: Ticket['priority'] };
		if (!body.title) return HttpResponse.json({ error: { code: 'FIELD_REQUIRED', field: 'title', message: 'Title is required' } }, { status: 400 });
		if (!body.description) return HttpResponse.json({ error: { code: 'FIELD_REQUIRED', field: 'description', message: 'Description is required' } }, { status: 400 });
		const tickets = readJSON<Ticket[]>(STORAGE_KEYS.TICKETS, []);
		const id = uuidv4();
		const createdAt = nowIso();
		const slaDueAt = new Date(Date.now() + 48 * 3600_000).toISOString();
		const ticket: Ticket = {
			id,
			title: body.title,
			description: body.description,
			status: 'open',
			priority: body.priority || 'medium',
			creatorId: getUserId(),
			slaDueAt,
			version: 1,
			createdAt,
			updatedAt: createdAt
		};
		tickets.unshift(ticket);
		writeJSON(STORAGE_KEYS.TICKETS, tickets);
		idemp[idk] = ticket;
		writeJSON(STORAGE_KEYS.IDEMPOTENCY, idemp);
		return HttpResponse.json(ticket, { status: 201 });
	}),

	http.get('/api/tickets', ({ request }) => {
		const rl = rateLimit();
		if (rl) return rl;
		const url = new URL(request.url);
		const q = url.searchParams.get('q') || undefined;
		const limit = Number(url.searchParams.get('limit') || '10');
		const offset = Number(url.searchParams.get('offset') || '0');
		const tickets = readJSON<Ticket[]>(STORAGE_KEYS.TICKETS, []);
		const filtered = tickets.filter((t) => matchesSearch(t, q));
		const slice = filtered.slice(offset, offset + limit);
		const next_offset = offset + limit < filtered.length ? offset + limit : null;
		const res: Paginated<Ticket> = { items: slice, next_offset };
		return HttpResponse.json(res);
	}),

	http.get('/api/tickets/:id', ({ params }) => {
		const rl = rateLimit();
		if (rl) return rl;
		const id = params.id as string;
		const tickets = readJSON<Ticket[]>(STORAGE_KEYS.TICKETS, []);
		const t = tickets.find((x) => x.id === id);
		if (!t) return HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } }, { status: 404 });
		return HttpResponse.json(t);
	}),

	http.patch('/api/tickets/:id', async ({ params, request }) => {
		const rl = rateLimit();
		if (rl) return rl;
		const id = params.id as string;
		const ifMatch = request.headers.get('If-Match');
		const tickets = readJSON<Ticket[]>(STORAGE_KEYS.TICKETS, []);
		const idx = tickets.findIndex((x) => x.id === id);
		if (idx === -1) return HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } }, { status: 404 });
		const current = tickets[idx];
		if (!ifMatch || Number(ifMatch) !== current.version) {
			return HttpResponse.json({ error: { code: 'CONFLICT', message: 'Stale version' } }, { status: 409 });
		}
		const body = (await request.json()) as Partial<Ticket>;
		const updated: Ticket = {
			...current,
			...body,
			version: current.version + 1,
			updatedAt: nowIso()
		};
		tickets[idx] = updated;
		writeJSON(STORAGE_KEYS.TICKETS, tickets);
		return HttpResponse.json(updated);
	}),

	http.post('/api/tickets/:id/comments', async ({ params, request }) => {
		const rl = rateLimit();
		if (rl) return rl;
		const id = params.id as string;
		const tickets = readJSON<Ticket[]>(STORAGE_KEYS.TICKETS, []);
		const t = tickets.find((x) => x.id === id);
		if (!t) return HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } }, { status: 404 });
		const body = (await request.json()) as { body?: string };
		if (!body.body) return HttpResponse.json({ error: { code: 'FIELD_REQUIRED', field: 'body', message: 'Body is required' } }, { status: 400 });
		const comments = readJSON<Comment[]>(STORAGE_KEYS.COMMENTS, []);
		const c: Comment = { id: uuidv4(), ticketId: id, authorId: getUserId(), body: body.body, createdAt: nowIso() };
		comments.push(c);
		writeJSON(STORAGE_KEYS.COMMENTS, comments);
		// update latest comment snippet on ticket
		t.latestCommentSnippet = c.body.slice(0, 80);
		writeJSON(STORAGE_KEYS.TICKETS, tickets);
		return HttpResponse.json(c, { status: 201 });
	})
];
