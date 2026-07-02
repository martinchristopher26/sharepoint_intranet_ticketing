# SPFx Web Part — Service Desk

This package wraps the Service Desk React widget as a SharePoint Framework (SPFx) client-side web part. The web part is **shell only** — it loads the widget bundle at runtime from an external URL (your Railway deployment), so no React code is bundled inside the `.sppkg`.

## Prerequisites
- Node.js 18.x or 20.x
- SharePoint Online tenant with an App Catalog

## Setup

```bash
cd spfx
npm install
```

## Development

```bash
gulp serve
```

Open the SPFx workbench (`https://<tenant>.sharepoint.com/_layouts/15/workbench.aspx`), add the **Service Desk** web part, and set the Widget URL in the property pane to:

```
http://localhost:8088/widget/servicedesk-widget.js
```

## Production build

```bash
npm run package
```

This creates `sharepoint/solution/service-desk-webpart.sppkg`.

## Deploy to SharePoint

1. Upload `service-desk-webpart.sppkg` to your **App Catalog** (`https://<tenant>.sharepoint.com/sites/appcatalog/AppCatalog/`).
2. Check **"Make this solution available to all sites"** if desired.
3. On any modern SharePoint page → **Edit** → **Add a web part** → search for **Service Desk**.
4. Open the **property pane** and set:
   - **Widget bundle URL**: `https://your-app.up.railway.app/widget/servicedesk-widget.js`
   - **Start expanded**: toggle to preference

## How it works

```
SharePoint page
  └── SPFx web part (this package)
        └── loads servicedesk-widget.js from Railway at runtime
              └── mounts <Ticketing userEmail="..." /> in the web part DOM
```

The web part reads `pageContext.user.email` and `pageContext.web.serverRelativeUrl` from the SharePoint page context and passes them to the widget, so the widget fetches the correct user's tickets from the Railway backend.
