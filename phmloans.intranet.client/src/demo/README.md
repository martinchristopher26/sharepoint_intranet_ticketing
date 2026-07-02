# Demo Mode

Self-contained demo of the Service Desk widget — no .NET backend, no FreshWorks
tenant, no JWT required. Useful for stakeholder demos, UI work, and previewing how
the widget looks embedded in the SharePoint intranet.

## How to use

Start the client dev server (`npm run dev`) and open either:

| URL             | What you get                                                                 |
| --------------- | ---------------------------------------------------------------------------- |
| `/demo`         | A simulated SharePoint intranet page with the Service Desk widget on top.     |
| `/?demo=true`   | Just the bare widget, running on mock data (no SharePoint chrome).            |

The same URLs work in a production build (`npm run build`), so a deployed instance
can also serve `/demo`.

## How it works

Demo mode is **purely additive** — the `Ticketing` component and the ASP.NET
backend are unchanged.

- `mockApi.js` — `installDemoApi()` wraps `window.fetch` and answers any
  `/api/ticketing*` call from an in-memory store. Everything else falls through to
  the real `fetch`. It is installed in `main.jsx` **before render** (guarded by
  `isDemoMode()`), so no component ever reaches the real API in demo mode.
- `mockData.js` — seed tickets shaped exactly like the real camelCase API response
  (`TicketingListModel`), plus a factory for tickets created via the "New Ticket"
  form. Submitted tickets persist for the session and appear in the list.
- `SharePointDemo.jsx` / `.css` — the simulated SharePoint Online page
  (suite bar, site header + nav, hero, news, quick links, events). The `<Ticketing />`
  widget is rendered inside it as the embedded SPFx web part. All CSS is scoped
  under `.sp-demo`, so production rendering is unaffected.

## Editing the mock data

Change `createSeedTickets()` in `mockData.js`. Use the **Reset demo data** button in
the demo banner (or reload) to rebuild the seed set after code changes.
