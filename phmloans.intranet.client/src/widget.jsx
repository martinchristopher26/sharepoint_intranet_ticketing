/**
 * Widget entry point — IIFE build (vite.widget.config.js)
 *
 * Exposes window.ServiceDeskWidget so an SPFx web part (or any host page) can
 * mount / unmount the Service Desk React component without importing a module
 * bundler or knowing about the React tree.
 *
 * Usage from an SPFx web part:
 *   <script src="https://YOUR-RAILWAY-URL/widget/servicedesk-widget.js"></script>
 *   <script>
 *     ServiceDeskWidget.mount(document.getElementById('container'), {
 *       userEmail:   pageContext.user.email,
 *       sourcePage:  pageContext.web.serverRelativeUrl,
 *       autoExpand:  true,
 *     });
 *   </script>
 *
 * NOTE: The mock API (demo mode) is intentionally NOT installed here.
 * This entry point is only used for the widget bundle; demo mode runs via main.jsx.
 */

import { createRoot } from 'react-dom/client';
import Ticketing from './components/Ticketing';

// Track roots so we can cleanly unmount / re-mount on the same element.
const roots = new WeakMap();

window.ServiceDeskWidget = {
    /**
     * Mount the Service Desk widget into `element`.
     * @param {HTMLElement} element
     * @param {{ userEmail?: string, userToken?: string, sourcePage?: string,
     *            autoExpand?: boolean, embedded?: boolean }} options
     */
    mount(element, options = {}) {
        if (roots.has(element)) {
            roots.get(element).unmount();
        }
        const root = createRoot(element);
        roots.set(element, root);
        root.render(
            <Ticketing
                embedded={options.embedded ?? true}
                defaultExpanded={options.autoExpand ?? false}
                userEmail={options.userEmail ?? null}
                userToken={options.userToken ?? null}
                sourcePage={options.sourcePage ?? null}
            />
        );
        return {
            unmount: () => {
                root.unmount();
                roots.delete(element);
            },
        };
    },

    /** Unmount a previously mounted widget. */
    unmount(element) {
        if (roots.has(element)) {
            roots.get(element).unmount();
            roots.delete(element);
        }
    },
};
