/**
 * Demo Mode - Mock FreshWorks API
 *
 * Installs a scoped wrapper around window.fetch that intercepts calls to
 * /api/ticketing* and answers them from an in-memory store instead of hitting
 * the real .NET backend / FreshWorks tenant. Everything else falls through to
 * the original fetch untouched.
 *
 * This lets the app run as a fully self-contained demo (e.g. embedded in the
 * simulated SharePoint page) with no server, no JWT and no FreshWorks credentials.
 *
 * The <Ticketing /> component is not aware of demo mode at all - it just calls
 * fetch() as usual, which keeps the demo faithful to production behavior.
 */

import { createSeedTickets, buildCreatedTicket } from './mockData';
import { FORCE_DEMO_MODE } from './demoConfig';

let store = null;
let installed = false;
let originalFetch = null;

/** Lazily create (or recreate) the in-memory ticket store. */
function ensureStore() {
    if (!store) {
        const tickets = createSeedTickets();
        const maxId = tickets.reduce((m, t) => Math.max(m, t.id), 0);
        store = { tickets, nextId: maxId + 1 };
    }
    return store;
}

/** Discard all demo state so the next request rebuilds the seed data. */
export function resetDemoData() {
    store = null;
}

/**
 * Detects demo mode. Active when:
 *   - the global FORCE_DEMO_MODE flag is on (applies to every route, incl. "/"), or
 *   - the VITE_DEMO_MODE=true build env var is set, or
 *   - the URL opts in: ?demo=true on any route, or the /demo route.
 */
export function isDemoMode() {
    if (FORCE_DEMO_MODE) return true;
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_MODE === 'true') return true;
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'true') return true;
    const path = window.location.pathname.toLowerCase();
    return path === '/demo' || path.startsWith('/demo/') || path.endsWith('/demo');
}

// Small helpers -------------------------------------------------------------

const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
    });

// Simulate realistic network latency so loading states are visible in the demo.
const networkDelay = () =>
    new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 400));

// Request routing -----------------------------------------------------------

async function handleRequest(url, method, body) {
    const parsed = new URL(url, window.location.origin);
    const path = parsed.pathname;
    const data = ensureStore();

    await networkDelay();

    // GET /api/ticketing/{id}  -> ticket detail
    const detailMatch = path.match(/\/api\/ticketing\/(\d+)$/i);
    if (detailMatch && method === 'GET') {
        const id = Number(detailMatch[1]);
        const ticket = data.tickets.find((t) => t.id === id);
        if (!ticket) {
            return jsonResponse({ error: `Ticket ${id} not found` }, 404);
        }
        return jsonResponse(ticket);
    }

    // GET /api/ticketing  -> paginated list (optionally filtered by status)
    if (path.match(/\/api\/ticketing$/i) && method === 'GET') {
        const status = parsed.searchParams.get('status');
        const page = Math.max(1, parseInt(parsed.searchParams.get('page') || '1', 10));
        const perPage = Math.min(100, Math.max(1, parseInt(parsed.searchParams.get('perPage') || '100', 10)));

        let results = data.tickets;
        if (status) {
            results = results.filter(
                (t) => t.status.toLowerCase() === status.toLowerCase()
            );
        }

        const start = (page - 1) * perPage;
        const pageItems = results.slice(start, start + perPage);
        return jsonResponse(pageItems);
    }

    // POST /api/ticketing  -> create a ticket
    if (path.match(/\/api\/ticketing$/i) && method === 'POST') {
        const created = buildCreatedTicket(data.nextId++, body);
        data.tickets.unshift(created); // newest first, so it shows at the top
        return jsonResponse(created, 201);
    }

    return jsonResponse({ error: `No demo handler for ${method} ${path}` }, 404);
}

// Installation --------------------------------------------------------------

/**
 * Patches window.fetch to serve /api/ticketing* from mock data.
 * Idempotent - safe to call more than once.
 */
export function installDemoApi() {
    if (installed || typeof window === 'undefined') return;
    installed = true;
    originalFetch = window.fetch.bind(window);

    window.fetch = async (input, init = {}) => {
        const url =
            typeof input === 'string'
                ? input
                : input instanceof Request
                    ? input.url
                    : String(input);

        const method = (
            init.method ||
            (input instanceof Request ? input.method : 'GET') ||
            'GET'
        ).toUpperCase();

        if (url && /\/api\/ticketing/i.test(url)) {
            let body;
            const rawBody = init.body;
            if (rawBody && typeof rawBody === 'string') {
                try {
                    body = JSON.parse(rawBody);
                } catch {
                    body = undefined;
                }
            }
            try {
                return await handleRequest(url, method, body);
            } catch (err) {
                return jsonResponse(
                    { error: 'Demo API error', details: String(err) },
                    500
                );
            }
        }

        return originalFetch(input, init);
    };

    console.info(
        '%c[Demo Mode] Mock FreshWorks API active — /api/ticketing calls are served from local mock data.',
        'color:#0078d4;font-weight:bold'
    );
}
