/**
 * Demo Mode - Simulated SharePoint Intranet Page
 *
 * A React recreation of a modern SharePoint Online communication site
 * (suite bar, site header + nav, hero, news, quick links, events) that hosts the
 * <Ticketing /> Service Desk component exactly as it would appear when embedded as
 * an SPFx web part in the real intranet.
 *
 * The mock API is installed in main.jsx before render, so the embedded widget runs
 * entirely on mock data with no backend.
 */

import Ticketing from '../components/Ticketing';
import { DEMO_USER as USER } from './mockData';
import './SharePointDemo.css';

// --- Static content for the simulated intranet page -------------------------

const NEWS = [
    {
        id: 1,
        category: 'Company News',
        title: 'Acme Corp surpasses record quarter in revenue growth',
        excerpt:
            'A huge thank you to every team across the company. Read the highlights and what it means for the year ahead.',
        author: 'Corporate Communications',
        date: 'Jun 28',
        accent: 'linear-gradient(135deg, #0078d4 0%, #005a9e 100%)'
    },
    {
        id: 2,
        category: 'IT',
        title: 'Scheduled maintenance: Encompass upgrade this weekend',
        excerpt:
            'Encompass will be unavailable Saturday 10 PM – 2 AM ET for a platform upgrade. Here is what to expect.',
        author: 'Information Services',
        date: 'Jun 26',
        accent: 'linear-gradient(135deg, #8764b8 0%, #5c2e91 100%)'
    },
    {
        id: 3,
        category: 'People',
        title: 'Open enrollment reminders & new wellness benefits',
        excerpt:
            'Open enrollment closes July 15. Explore the new wellness stipend and updated 401(k) match details.',
        author: 'Human Resources',
        date: 'Jun 24',
        accent: 'linear-gradient(135deg, #038387 0%, #005e5e 100%)'
    }
];

const QUICK_LINKS = [
    { label: 'IT Service Desk', icon: 'headset' },
    { label: 'Encompass', icon: 'doc' },
    { label: 'HR Hub', icon: 'people' },
    { label: 'Rate Sheet', icon: 'chart' },
    { label: 'Expense Reports', icon: 'card' },
    { label: 'Employee Directory', icon: 'contact' },
    { label: 'Training Center', icon: 'cap' },
    { label: 'Brand Assets', icon: 'image' }
];

const EVENTS = [
    { day: '02', month: 'JUL', title: 'All-Hands Town Hall', time: '11:00 AM • Teams Live' },
    { day: '09', month: 'JUL', title: 'Lending Compliance Refresher', time: '2:00 PM • Training Room B' },
    { day: '15', month: 'JUL', title: 'Benefits Open Enrollment Closes', time: 'All day' },
    { day: '22', month: 'JUL', title: 'New Hire Welcome Breakfast', time: '9:00 AM • Cafeteria' }
];

const NAV = ['Home', 'News', 'Departments', 'Resources', 'Service Desk', 'Directory'];

// --- Tiny inline icon set (no external asset dependencies) ------------------

function Icon({ name, size = 20 }) {
    const common = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    };
    switch (name) {
        case 'waffle':
            return (
                <svg {...common} fill="currentColor" stroke="none">
                    {[4, 10, 16].flatMap((y) =>
                        [4, 10, 16].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1" />)
                    )}
                </svg>
            );
        case 'search':
            return (<svg {...common}><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>);
        case 'bell':
            return (<svg {...common}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>);
        case 'gear':
            return (<svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>);
        case 'help':
            return (<svg {...common}><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>);
        case 'star':
            return (<svg {...common}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>);
        case 'globe':
            return (<svg {...common}><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>);
        case 'headset':
            return (<svg {...common}><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></svg>);
        case 'doc':
            return (<svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>);
        case 'people':
            return (<svg {...common}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>);
        case 'chart':
            return (<svg {...common}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>);
        case 'card':
            return (<svg {...common}><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>);
        case 'contact':
            return (<svg {...common}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>);
        case 'cap':
            return (<svg {...common}><path d="M22 10L12 5 2 10l10 5 10-5z" /><path d="M6 12v5c0 1 2 3 6 3s6-2 6-3v-5" /></svg>);
        case 'image':
            return (<svg {...common}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>);
        default:
            return null;
    }
}

export default function SharePointDemo({ mode = 'popup' }) {
    const initials = USER.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
    const isInline = mode === 'inline';
    const isExpanded = mode === 'expanded';

    return (
        <div className={`sp-demo sp-demo--${mode}`}>
            {/* Suite / app bar ------------------------------------------------- */}
            <header className="sp-suitebar">
                <button className="sp-suitebar__waffle" aria-label="App launcher"><Icon name="waffle" size={18} /></button>
                <span className="sp-suitebar__product">Acme Corp</span>
                <div className="sp-suitebar__search">
                    <Icon name="search" size={16} />
                    <input type="text" placeholder="Search this site" readOnly />
                </div>
                <div className="sp-suitebar__actions">
                    <button aria-label="Notifications"><Icon name="bell" size={18} /></button>
                    <button aria-label="Settings"><Icon name="gear" size={18} /></button>
                    <button aria-label="Help"><Icon name="help" size={18} /></button>
                    <div className="sp-suitebar__avatar" title={USER.name}>{initials}</div>
                </div>
            </header>

            {/* Site header + nav ---------------------------------------------- */}
            <div className="sp-sitehead">
                <div className="sp-sitehead__inner">
                    <div className="sp-sitehead__logo"><Icon name="globe" size={22} /></div>
                    <div className="sp-sitehead__titles">
                        <div className="sp-sitehead__title">Acme Corp Intranet</div>
                        <div className="sp-sitehead__sub">Communication site</div>
                    </div>
                    <button className="sp-sitehead__follow"><Icon name="star" size={16} /> Follow</button>
                </div>
                <nav className="sp-nav">
                    <ul>
                        {NAV.map((item, i) => (
                            <li key={item} className={i === 0 ? 'is-active' : ''}>
                                <a href="#" onClick={(e) => e.preventDefault()}>{item}</a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            {/* Page canvas ----------------------------------------------------- */}
            <main className="sp-canvas">
                {/* Hero web part — hidden on the expanded demo to keep focus on the service desk */}
                {!isExpanded && (
                <section className="sp-hero" style={{ background: NEWS[0].accent }}>
                    <div className="sp-hero__overlay">
                        <span className="sp-hero__eyebrow">{NEWS[0].category}</span>
                        <h1 className="sp-hero__title">{NEWS[0].title}</h1>
                        <p className="sp-hero__excerpt">{NEWS[0].excerpt}</p>
                        <div className="sp-hero__meta">{NEWS[0].author} • {NEWS[0].date}</div>
                    </div>
                </section>
                )}

                {/* Full-page mode: the Service Desk embedded inline as a full-width web part */}
                {isInline && (
                    <section className="sp-webpart sp-servicedesk">
                        <Ticketing embedded />
                    </section>
                )}

                {!isExpanded && <div className="sp-columns">
                    {/* Main column */}
                    <div className="sp-col-main">
                        <div className="sp-webpart">
                            <div className="sp-webpart__head">
                                <h2>News</h2>
                                <a href="#" onClick={(e) => e.preventDefault()}>See all</a>
                            </div>
                            <div className="sp-news-grid">
                                {NEWS.map((item) => (
                                    <article className="sp-news-card" key={item.id}>
                                        <div className="sp-news-card__img" style={{ background: item.accent }}>
                                            <span className="sp-news-card__cat">{item.category}</span>
                                        </div>
                                        <div className="sp-news-card__body">
                                            <h3>{item.title}</h3>
                                            <p>{item.excerpt}</p>
                                            <div className="sp-news-card__meta">{item.author} • {item.date}</div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>

                        <div className="sp-webpart">
                            <div className="sp-webpart__head">
                                <h2>Quick links</h2>
                            </div>
                            <div className="sp-quicklinks">
                                {QUICK_LINKS.map((link) => (
                                    <a
                                        key={link.label}
                                        className="sp-quicklink"
                                        href="#"
                                        onClick={(e) => e.preventDefault()}
                                    >
                                        <span className="sp-quicklink__icon"><Icon name={link.icon} size={20} /></span>
                                        <span className="sp-quicklink__label">{link.label}</span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Side rail */}
                    <aside className="sp-col-side">
                        <div className="sp-webpart">
                            <div className="sp-webpart__head"><h2>Upcoming events</h2></div>
                            <ul className="sp-events">
                                {EVENTS.map((ev) => (
                                    <li className="sp-event" key={ev.title}>
                                        <div className="sp-event__date">
                                            <span className="sp-event__day">{ev.day}</span>
                                            <span className="sp-event__month">{ev.month}</span>
                                        </div>
                                        <div className="sp-event__info">
                                            <div className="sp-event__title">{ev.title}</div>
                                            <div className="sp-event__time">{ev.time}</div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="sp-webpart sp-help-card">
                            <div className="sp-help-card__icon"><Icon name="headset" size={26} /></div>
                            <h2>Need help?</h2>
                            <p>
                                Open the <strong>Service Desk</strong> in the bottom-right corner to view your tickets
                                or submit a new IT or operations request.
                            </p>
                        </div>
                    </aside>
                </div>}

                {!isExpanded && <footer className="sp-footer">
                    © {new Date().getFullYear()} Acme Corp — Internal use only. This is a demonstration environment.
                </footer>}
            </main>

            {/* Popup mode: the Service Desk widget as a floating help popup.
                Runs against mock data because the demo API is installed in main.jsx. */}
            {!isInline && <Ticketing defaultExpanded={isExpanded} />}
        </div>
    );
}
