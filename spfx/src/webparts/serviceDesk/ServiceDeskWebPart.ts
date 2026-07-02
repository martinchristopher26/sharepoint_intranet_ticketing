import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { Version } from '@microsoft/sp-core-library';
import {
  IPropertyPaneConfiguration,
  PropertyPaneTextField,
  PropertyPaneToggle,
} from '@microsoft/sp-property-pane';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface IServiceDeskWebPartProps {
  /** Full URL to the IIFE widget bundle, e.g. https://your-app.up.railway.app/widget/servicedesk-widget.js */
  widgetUrl: string;
  /** When true the panel opens automatically; otherwise the floating button appears */
  autoExpand: boolean;
}

interface IServiceDeskWidgetOptions {
  userEmail?: string;
  userToken?: string;
  sourcePage?: string;
  autoExpand?: boolean;
  embedded?: boolean;
}

declare global {
  interface Window {
    ServiceDeskWidget?: {
      mount(element: HTMLElement, options: IServiceDeskWidgetOptions): { unmount(): void };
      unmount(element: HTMLElement): void;
    };
  }
}

// ---------------------------------------------------------------------------
// Web part
// ---------------------------------------------------------------------------

export default class ServiceDeskWebPart extends BaseClientSideWebPart<IServiceDeskWebPartProps> {

  /** Container element where the React widget will be mounted. */
  private _container: HTMLElement | null = null;

  // -------------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------------

  public render(): void {
    // Create a stable mount target once; subsequent renders (property-pane
    // changes) remount the widget into the same element.
    if (!this._container) {
      this._container = document.createElement('div');
      this._container.id = `sd-root-${this.instanceId}`;
      this.domElement.appendChild(this._container);
    }

    const widgetUrl = (this.properties.widgetUrl || '').trim();

    if (!widgetUrl) {
      this.domElement.innerHTML = `
        <div style="padding:16px;color:#92400e;border:1px solid #fde68a;border-radius:8px;background:#fef3c7;font-family:'Segoe UI',sans-serif">
          <strong>Service Desk</strong> — please set the Widget URL in the web part properties.
        </div>`;
      return;
    }

    // If the widget is already loaded (e.g. second web part on same page), mount immediately.
    if (window.ServiceDeskWidget) {
      this._mountWidget();
      return;
    }

    // Load the bundle, then mount.
    const existing = document.querySelector<HTMLScriptElement>(`script[data-sd-widget]`);
    if (existing) {
      // Script tag was added by another instance — wait for it via polling.
      const poll = setInterval(() => {
        if (window.ServiceDeskWidget) {
          clearInterval(poll);
          this._mountWidget();
        }
      }, 50);
      return;
    }

    const script = document.createElement('script');
    script.src = widgetUrl;
    script.setAttribute('data-sd-widget', 'true');
    script.onload = () => this._mountWidget();
    script.onerror = () => {
      if (this.domElement) {
        this.domElement.innerHTML = `
          <div style="padding:16px;color:#991b1b;border:1px solid #fecaca;border-radius:8px;background:#fee2e2;font-family:'Segoe UI',sans-serif">
            <strong>Service Desk</strong> — failed to load widget bundle from:<br/>
            <code style="font-size:.85em">${widgetUrl}</code>
          </div>`;
      }
    };
    document.head.appendChild(script);
  }

  protected onDispose(): void {
    if (this._container && window.ServiceDeskWidget) {
      window.ServiceDeskWidget.unmount(this._container);
    }
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private _mountWidget(): void {
    if (!window.ServiceDeskWidget || !this._container) return;

    window.ServiceDeskWidget.mount(this._container, {
      userEmail:  this.context.pageContext.user.email,
      sourcePage: this.context.pageContext.web.serverRelativeUrl,
      autoExpand: this.properties.autoExpand ?? false,
      // embedded=false keeps the floating button; set true to render inline
      embedded: false,
    });
  }

  // -------------------------------------------------------------------------
  // SPFx metadata
  // -------------------------------------------------------------------------

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: 'Service Desk configuration' },
          groups: [
            {
              groupName: 'Widget source',
              groupFields: [
                PropertyPaneTextField('widgetUrl', {
                  label: 'Widget bundle URL',
                  description:
                    'Full URL to the servicedesk-widget.js IIFE bundle, ' +
                    'e.g. https://your-app.up.railway.app/widget/servicedesk-widget.js',
                  multiline: false,
                  resizable: false,
                }),
              ],
            },
            {
              groupName: 'Behaviour',
              groupFields: [
                PropertyPaneToggle('autoExpand', {
                  label: 'Start expanded',
                  onText: 'Yes — panel opens on page load',
                  offText: 'No — show floating help button',
                }),
              ],
            },
          ],
        },
      ],
    };
  }
}
