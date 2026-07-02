/**
 * Demo Mode - Mock Ticket Data
 *
 * These objects mirror the exact shape the real API returns
 * (PhmLoans.Intranet.Server -> TicketingListModel, serialized as camelCase JSON).
 * Keeping the shape faithful means the <Ticketing /> component renders demo data
 * identically to production data with no component changes.
 *
 * Fields used by the UI:
 *   list view : id, subject, description, department, status, createdDate
 *   detail    : + requesterName, requesterEmail, requesterPhone,
 *               updatedDate, assignedTo, sourcePage, resolution
 */

// Build an ISO timestamp offset from "now" so the demo always looks current.
const daysAgo = (days, hours = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(d.getHours() - hours);
    return d.toISOString();
};

// The simulated signed-in intranet user (matches what the SharePoint host would pass in).
export const DEMO_USER = {
    name: 'Chris Mahon',
    email: 'chris.mahon@acmecorp.com',
    phone: '(703) 653-5200'
};

/**
 * Returns a fresh copy of the seed tickets. Called once per demo session so that
 * "reset demo data" restores the original set and mutations don't leak between runs.
 */
export function createSeedTickets() {
    return [
        {
            id: 48213,
            subject: 'Encompass will not load loan pipeline after latest update',
            description:
                'Since this morning\'s update my Encompass pipeline view spins indefinitely and never loads. ' +
                'I have tried clearing the cache and restarting. Other team members on my floor are seeing the same behavior.',
            department: 'Encompass Help Desk',
            username: DEMO_USER.email,
            status: 'Open',
            createdDate: daysAgo(0, 3),
            updatedDate: daysAgo(0, 1),
            assignedTo: 'Priya Nair',
            sourcePage: 'Loan Officer Dashboard',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 48180,
            subject: 'Request new dual monitor setup for hybrid workstation',
            description:
                'I am moving to a hybrid schedule and need a second monitor plus a docking station for my home office. ' +
                'Please let me know what approvals are required and the expected turnaround.',
            department: 'Information Services',
            username: DEMO_USER.email,
            status: 'Pending',
            createdDate: daysAgo(2, 5),
            updatedDate: daysAgo(1, 2),
            assignedTo: 'Marcus Reed',
            sourcePage: 'IT Self-Service Portal',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 48044,
            subject: 'Lock extension needed on loan #4471902',
            description:
                'Borrower closing pushed by three days due to appraisal timing. Requesting a rate lock extension on ' +
                'loan #4471902 to avoid re-pricing. Closing disclosure has already been acknowledged.',
            department: 'Lock Desk',
            username: DEMO_USER.email,
            status: 'Open',
            createdDate: daysAgo(3, 2),
            updatedDate: null,
            assignedTo: null,
            sourcePage: 'Pipeline - Active Loans',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 47990,
            subject: 'Access request: shared Disclosure Desk mailbox',
            description:
                'Please grant me send-as access to the Disclosure Desk shared mailbox so I can respond to change-of-circumstance ' +
                'requests while covering for a colleague on leave.',
            department: 'Disclosure Desk',
            username: DEMO_USER.email,
            status: 'Pending',
            createdDate: daysAgo(5, 1),
            updatedDate: daysAgo(4, 6),
            assignedTo: 'Service Desk Queue',
            sourcePage: 'IT Self-Service Portal',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 47812,
            subject: 'VPN disconnects every few minutes on home network',
            description:
                'The corporate VPN drops roughly every 5-10 minutes and I have to reconnect. This started after the client ' +
                'was upgraded last week. Wired and wireless both affected.',
            department: 'Information Services',
            username: DEMO_USER.email,
            status: 'Open',
            createdDate: daysAgo(6, 4),
            updatedDate: daysAgo(2, 3),
            assignedTo: 'Marcus Reed',
            sourcePage: 'Remote Work Resources',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 47655,
            subject: 'Update benefits election after qualifying life event',
            description:
                'I recently had a qualifying life event and need to update my benefits elections outside of open enrollment. ' +
                'What documentation do you need from me?',
            department: 'Human Resources',
            username: DEMO_USER.email,
            status: 'Pending',
            createdDate: daysAgo(8, 2),
            updatedDate: daysAgo(7, 1),
            assignedTo: 'Dana Whitfield',
            sourcePage: 'HR Hub',
            resolution: null,
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 47401,
            subject: 'Goldmine / Total Expert not syncing new leads',
            description:
                'New leads entered yesterday are not appearing in Total Expert. Marketing campaigns are queued but not sending ' +
                'to the affected contacts.',
            department: 'Sales Support',
            username: DEMO_USER.email,
            status: 'Resolved',
            createdDate: daysAgo(12, 5),
            updatedDate: daysAgo(10, 2),
            assignedTo: 'Priya Nair',
            sourcePage: 'Sales Enablement',
            resolution:
                'Root cause was a paused sync connector on the integration service. Connector was restarted and a manual ' +
                'backfill was run; all queued leads have synced and campaigns resumed. Please confirm if you spot any gaps.',
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        },
        {
            id: 47188,
            subject: 'Password reset for the loan document imaging system',
            description:
                'I am locked out of the document imaging system after too many failed attempts. Please reset my password.',
            department: 'Information Services',
            username: DEMO_USER.email,
            status: 'Resolved',
            createdDate: daysAgo(15, 3),
            updatedDate: daysAgo(15, 1),
            assignedTo: 'Service Desk Queue',
            sourcePage: 'IT Self-Service Portal',
            resolution:
                'Account unlocked and a temporary password was sent to your primary email. You will be prompted to set a new ' +
                'password on first login. Closing this ticket - reopen if you have any trouble signing in.',
            requesterName: DEMO_USER.name,
            requesterEmail: DEMO_USER.email,
            requesterPhone: DEMO_USER.phone
        }
    ];
}

/**
 * Builds a new ticket record from a POST /api/ticketing submission body.
 * Mirrors what TicketingService.CreateTicketAsync would return for the UI.
 */
export function buildCreatedTicket(id, submitBody) {
    const now = new Date().toISOString();
    return {
        id,
        subject: submitBody?.subject ?? '(no subject)',
        description: submitBody?.description ?? '',
        department: submitBody?.department ?? 'General',
        username: submitBody?.username ?? DEMO_USER.email,
        status: 'Open',
        createdDate: now,
        updatedDate: null,
        assignedTo: null,
        sourcePage: submitBody?.sourcePage ?? null,
        resolution: null,
        requesterName: DEMO_USER.name,
        requesterEmail: submitBody?.username ?? DEMO_USER.email,
        requesterPhone: DEMO_USER.phone
    };
}
