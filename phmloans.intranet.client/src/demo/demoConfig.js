/**
 * Demo Mode - global flag
 *
 * When FORCE_DEMO_MODE is true, the whole app runs on mock data on EVERY route
 * (including the root "/" and "/ticketing"), with no backend / FreshWorks needed.
 * This is what makes http://localhost:8088/ serve demo data.
 *
 * It can also be toggled at build time with the VITE_DEMO_MODE=true env var
 * (see isDemoMode() in mockApi.js), and demo mode still activates per-URL via
 * the /demo route or ?demo=true regardless of this flag.
 *
 * IMPORTANT: set this to false for a real production deployment so the widget
 * talks to the live API instead of mock data.
 */
export const FORCE_DEMO_MODE = true;
