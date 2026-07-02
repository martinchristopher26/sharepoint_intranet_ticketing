import { useState, useEffect, useMemo } from 'react';
import './Ticketing.css';

function Ticketing({
    embedded = false,
    defaultExpanded = false,
    // SPFx / external-host props — when provided these override URL params.
    // In demo mode the caller never passes these, so the URL-param path is used instead.
    userEmail = null,
    userToken = null,
    sourcePage: propSourcePage = null,
}) {
    const params = new URLSearchParams(window.location.search);

    const token    = userToken      ?? params.get('token');
    const username = userEmail      ?? params.get('username') ?? 'test.user';
    const email    = userEmail      ?? params.get('email')    ?? username;
    const page     = propSourcePage ?? params.get('page');

    // Auto-expand (and render inline, hiding the floating button) via the `embedded`
    // prop, the `defaultExpanded` prop, or the expand/autoExpand URL params.
    const autoExpand = embedded || defaultExpanded || params.get('expand') === 'true' || params.get('autoExpand') === 'true';


    const [isExpanded, setIsExpanded] = useState(autoExpand);
    const [activeTab, setActiveTab] = useState('tickets');
    const [formData, setFormData] = useState({
        department: '',
        departmentId: null,
        requestType: '',
        subject: '',
        description: '',
        username: email || '', // Using email as username for API calls
        sourcePage: page || ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });
    const [tickets, setTickets] = useState([]);
    const [isLoadingTickets, setIsLoadingTickets] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [isLoadingTicketDetails, setIsLoadingTicketDetails] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMoreTickets, setHasMoreTickets] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const TICKETS_PER_PAGE = 100;

    const openTickets = useMemo(
        () => tickets.filter(t => !['resolved', 'closed'].includes((t.status ?? '').toLowerCase())),
        [tickets]
    );
    const closedTickets = useMemo(
        () => tickets.filter(t => ['resolved', 'closed'].includes((t.status ?? '').toLowerCase())),
        [tickets]
    );

    const freshworksGroups = [
        { id: 10000378619, name: "Azure Infrastructure Management" },
        { id: 10000379080, name: "BHHS Chicago - Support" },
        { id: 10000377868, name: "BHHS Florida Realty - Support" },
        { id: 10000377836, name: "BHHSNW - Support" },
        { id: 10000377540, name: "HNR - Helpdesk" },
        { id: 10000378151, name: "HSOA - Title " },
        { id: 10000375231, name: "HSOA IT - Application Support" },
        { id: 10000378938, name: "HSOA IT - Elixir" },
        { id: 10000379040, name: "HSOA IT - GSOC Alerting" },
        { id: 10000089364, name: "HSOA IT - Networking" },
        { id: 10000375384, name: "HSOA IT - Purchasing" },
        { id: 10000189752, name: "HSOA IT - Security" },
        { id: 10000089350, name: "HSOA IT - Service Desk" },
        { id: 10000376119, name: "PHM - Administration" },
        { id: 10000383878, name: "PHM - DTC Concierge" },
        { id: 10000376120, name: "PHM - Encompass Help Desk" },
        { id: 10000378929, name: "PHM - Goldmine" },
        { id: 10000376147, name: "PHM - Information Services" },
        { id: 10000378940, name: "PHM - Information Services - Maintenance" },
        { id: 10000378934, name: "PHM - Information Services - Phishing" },
        { id: 10000376121, name: "PHM - Lock Desk" },
        { id: 10000379337, name: "Project Resource Requests" },
        { id: 10000380125, name: "Roberts Brothers - Support" },
        { id: 10000378402, name: "Softpro Support" }
    ];

    const normalizeTeamName = (name) => {
        if (!name) return '';

        // trim and collapse whitespace
        let n = name.trim().replace(/\s+/g, ' ');

        // remove common prefixes when trying to match your existing department keys
        // (we only use this for matching, not necessarily display)
        const prefixes = ['PHM - ', 'HSOA IT - ', 'HSOA - '];
        for (const p of prefixes) {
            if (n.startsWith(p)) {
                n = n.slice(p.length).trim();
                break;
            }
        }

        // handle trailing hyphen spaces etc.
        n = n.replace(/\s+-\s+$/, '').trim();

        return n;
    };

    // Team contact information
    const teamContactInfo = {
        'Accounts Payable': {
            phone: '(703) 653-5285',
            email: 'AskWhoAccountsPayable@phmloans.com',
            description: 'Accounts Payable, Expense Reimbursement, Borrower POC Refunds'
        },
        'Administration': {
            phone: '(703) 653-5295',
            email: 'AskWhoAdmins@phmloans.com',
            description: 'Equipment and Furniture Requisitions, Cell Phones, Shredding, Shipping'
        },
        'Appraisal Desk': {
            phone: '(855) 303-7341',
            email: 'AskWhoAppraisal@phmloans.com',
            description: 'Appraisals (For VA Appraisals, See "VA Appraisals")'
        },
        'Compliance Desk': {
            phone: '(855) 303-7341',
            email: 'AskWhoCompliance@phmloans.com',
            description: 'Compliance, Fees, Customer Satisfaction Surveys'
        },
        'Condo Review': {
            phone: '(844) 764-5626',
            email: 'AskWhoCondo@phmloans.com',
            description: 'Condos'
        },
        'Disclosure Desk': {
            phone: '(844) 764-5626',
            email: 'AskWhoDisclosure@phmloans.com',
            description: 'Disclosures, LEs, CDs, Change of Circumstance'
        },
        'Employee Loans': {
            phone: '(844) 764-5626',
            email: 'AskWhoEmployeeLoans@phmloans.com',
            description: 'Employee Loans'
        },
        'Encompass Help Desk': {
            phone: '(855) 303-7341',
            email: 'AskWhoEncompass@phmloans.com',
            description: 'Encompass + Services, Consumer Connect, Finicity'
        },
        'Funding Desk': {
            phone: '(844) 764-5626',
            email: 'AskWhoFunding@phmloans.com',
            description: 'Loan Funding / Wires'
        },
        'HMDA Information': {
            phone: '(844) 764-5626',
            email: 'AskWhoHMDA@phmloans.com',
            description: 'HMDA Related Inquiries, e.g. Loan Dispositioning, etc...'
        },
        'Human Resources': {
            phone: '(703) 653-8566',
            email: 'AskWhoHR@phmloans.com',
            description: 'HR, Benefits, Ultipro'
        },
        'Information Services': {
            phone: '(844) 764-5626',
            email: 'AskWhoIS@phmloans.com',
            description: 'Email, Windows, Laptops, Printers, Scanners, Docks, Telephony'
        },
        'Jumbo SOS': {
            phone: '(844) 764-5626',
            email: 'AskWhoJumboSOS@phmloans.com',
            description: 'Underwriting SOS Exclusively for Jumbo'
        },
        'Loan Servicing': {
            phone: '(855) 644-0443',
            email: 'AskWhoServicing@phmloans.com',
            description: 'Monthly Payments, Flood/Hazard/Mortgage Insurance, Loan Transfers, Goodbye Letters'
        },
        'Lock Desk': {
            phone: '(855) 303-7341',
            email: 'AskWhoLock@phmloans.com',
            description: 'Products & Pricing, Locks, Extensions'
        },
        'Manufacturing Support': {
            phone: '(844) 764-5626',
            email: 'AskWhoManufacturingSupport@phmloans.com',
            description: 'CAIVRS, Case Numbers, Manufactured Home IBTS, VA Cert. of Eligibility, Written VOE\'s'
        },
        'Quality Assurance': {
            phone: '(844) 764-5626',
            email: 'QA@phmloans.com',
            description: 'Post-Closing Corrections to the Closing Disclosure (CD)'
        },
        'Renovation': {
            phone: '(844) 764-5626',
            email: 'AskWhoRenovation@phmloans.com',
            description: 'Renovation Loan Questions & Submissions'
        },
        'Reporting': {
            phone: '(844) 764-5626',
            email: 'AskWhoReporting@phmloans.com',
            description: 'Reporting'
        },
        'Sales Support': {
            phone: '(844) 764-5626',
            email: 'AskWhoSales@phmloans.com',
            description: 'Marketing, Goldmine (Total Expert), Simple Nexus'
        },
        'Solution Center: Agency': {
            phone: '(844) 764-5626',
            email: 'AskWhoAgency@phmloans.com',
            description: 'Fannie, Freddie, FHA, VA, USDA: Guideline Questions & Income Calculation'
        },
        'Solution Center: Non-Agency': {
            phone: '(844) 764-5626',
            email: 'AskWhoNonAgency@phmloans.com',
            description: 'Non-Agency Guideline Questions & Income Calculation'
        },
        'Solution Center: Broker': {
            phone: '(844) 764-5626',
            email: 'Broker@phmloans.com',
            description: 'Broker Guideline Questions and Loan Scenarios'
        },
        'Solution Center: Deal Structure': {
            phone: '(844) 764-5626',
            email: 'NonAgencySolutions@phmloans.com',
            description: 'New Loan Scenario, No Clear Path Forward, Suspended Loan Restructure, Loan Denied in Ops'
        },
        'Training': {
            phone: '(844) 764-5626',
            email: 'AskWhoTraining@phmloans.com',
            description: 'Employee Trainings & Calendar, Training Materials, Reference Guides, Job Aides'
        },
        'Underwriting SOS': {
            phone: '(855) 303-7341',
            email: 'AskWhoUWSOS@phmloans.com',
            description: 'Underwriting, Exceptions, Scenarios, Guidelines'
        },
        'VA Appraisals': {
            phone: '(844) 764-5626',
            email: 'AskWhoVAAppraisal@phmloans.com',
            description: 'VA Appraisals (For All Other Appraisals, Including FHA, See "Appraisal Desk")'
        },
        'XLR8 Operations': {
            phone: '(844) 764-5626',
            email: 'AskWhoXLR8@phmloans.com',
            description: 'Loans Already Sent to XLR8 (See Ask Who! Encompass for Other XLR8 Questions)'
        }
    };

    const buildTeamOptions = () => {
        // sources:
        const contactNames = Object.keys(teamContactInfo);

        // build a map by a "canonical key" so we can merge
        const byKey = new Map();

        const upsert = ({ sourceName, groupId = null }) => {
            const key = normalizeTeamName(sourceName);
            if (!key) return;

            const existing = byKey.get(key);

            // If contact info exists for canonical key, prefer that key as display/value
            const hasContact = !!teamContactInfo[key];

            const displayName =
                existing?.displayName ??
                (hasContact ? key : sourceName.trim());

            const value =
                existing?.value ??
                (hasContact ? key : displayName);

            byKey.set(key, {
                key,
                displayName,
                value,
                groupId: existing?.groupId ?? groupId,
                contact: teamContactInfo[key] ?? existing?.contact ?? null
            });
        };

        // First seed with your known contact-based departments (these show contact card)
        contactNames.forEach(name => upsert({ sourceName: name }));

        // Then add Freshworks groups (adds groupId, and merges into existing where names match)
        freshworksGroups.forEach(g => upsert({ sourceName: g.name, groupId: g.id }));

        // Convert to array + sort
        return Array.from(byKey.values()).sort((a, b) =>
            a.displayName.localeCompare(b.displayName)
        );
    };

    const teamOptions = useMemo(() => buildTeamOptions(), []);

    // Request types based on FreshWorks standard ticket types
    const requestTypes = [
        'Incident',
        'Service Request',
        'Change',
        'Problem',
        'Question',
        'Feature Request',
        'Access Request',
        'Bug Report'
    ];

    

    useEffect(() => {
        // Update form data when URL params change
        setFormData(prev => ({
            ...prev,
            username: email || prev.username,
            sourcePage: page || prev.sourcePage
        }));
    }, [email, page]);

    useEffect(() => {
        // Load tickets when component mounts or email changes (only if expanded)
        if (email && isExpanded) {
            loadTickets();
        }
    }, [email, isExpanded]);

    const loadTickets = async (pageNum = 1, append = false) => {
        if (!email) {
            console.warn('Cannot load tickets: email is required');
            return;
        }

        if (append) {
            setIsLoadingMore(true);
        } else {
            setIsLoadingTickets(true);
            setTickets([]);
            setCurrentPage(1);
        }

        try {
            // Call the API endpoint to fetch tickets using email parameter with pagination
            const response = await fetch(
                `/api/ticketing?email=${encodeURIComponent(email)}&page=${pageNum}&perPage=${TICKETS_PER_PAGE}&token=${encodeURIComponent(token)}`
            );

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Failed to load tickets: ${response.statusText}`);
            }

            const data = await response.json();

            if (append) {
                setTickets(prev => [...prev, ...data]);
            } else {
                setTickets(data);
            }

            // If we received fewer tickets than requested, there are no more tickets
            setHasMoreTickets(data.length === TICKETS_PER_PAGE);
            setCurrentPage(pageNum);
        } catch (error) {
            console.error('Error loading tickets:', error);
            setSubmitStatus({
                type: 'error',
                message: 'Failed to load tickets. Please refresh the page.'
            });
        } finally {
            setIsLoadingTickets(false);
            setIsLoadingMore(false);
        }
    };

    const loadMoreTickets = () => {
        const nextPage = currentPage + 1;
        loadTickets(nextPage, true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear status on form change
        if (submitStatus.message) {
            setSubmitStatus({ type: '', message: '' });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (!formData.department || !formData.requestType || !formData.subject || !formData.description) {
            setSubmitStatus({
                type: 'error',
                message: 'Please fill in all required fields'
            });
            return;
        }

        if (!formData.username) {
            setSubmitStatus({
                type: 'error',
                message: 'Email is required. Please refresh the page.'
            });
            return;
        }

        setIsSubmitting(true);
        setSubmitStatus({ type: '', message: '' });

        try {
            // Submit ticket to the API
            const response = await fetch('/api/ticketing', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    department: formData.department,
                    group_Id: formData.departmentId,
                    subject: formData.subject,
                    description: formData.description,
                    username: formData.username, // This is the email address
                    sourcePage: formData.sourcePage || null
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || errorData.details || 'Failed to submit ticket');
            }

            const createdTicket = await response.json();

            setSubmitStatus({
                type: 'success',
                message: `Ticket #${createdTicket.id} submitted successfully! We'll get back to you soon.`
            });

            // Reset form after successful submission
            setTimeout(() => {
                setFormData({
                    department: '',
                    departmentId: null,
                    requestType: '',
                    subject: '',
                    description: '',
                    username: email || '',
                    sourcePage: page || ''
                });
                setSubmitStatus({ type: '', message: '' });
                // Reload tickets to show the new one
                loadTickets();
                // Switch to tickets tab
                setActiveTab('tickets');
            }, 2000);

        } catch (error) {
            console.error('Error submitting ticket:', error);
            setSubmitStatus({
                type: 'error',
                message: error.message || 'Failed to submit ticket. Please try again or contact IT directly.'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleTicketClick = async (ticket) => {
        setIsLoadingTicketDetails(true);
        setShowModal(true);
        setSelectedTicket(null); // Clear previous ticket while loading

        try {
            // Fetch full ticket details from the API
            const response = await fetch(`/api/ticketing/${ticket.id}`);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || 'Failed to load ticket details');
            }

            const ticketDetails = await response.json();
            console.log(ticketDetails);
            setSelectedTicket(ticketDetails);
        } catch (error) {
            console.error('Error loading ticket details:', error);
            setSubmitStatus({
                type: 'error',
                message: 'Failed to load ticket details. Please try again.'
            });
            // Fallback to the ticket data we already have
            setSelectedTicket(ticket);
        } finally {
            setIsLoadingTicketDetails(false);
        }
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedTicket(null);
    };

    const toggleExpanded = () => {
        setIsExpanded(!isExpanded);
        // Load tickets when expanding if not already loaded
        if (!isExpanded && email && tickets.length === 0) {
            loadTickets();
        }
    };

    const handleCollapse = () => {
        // Only allow collapse if not auto-expanded via URL
        if (!autoExpand) {
            setIsExpanded(false);
            setSubmitStatus({ type: '', message: '' });
        }
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return 'N/A';

        // Handle both string and Date object
        const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;

        if (isNaN(date.getTime())) return 'N/A';

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const refreshTickets = () => {
        loadTickets();
        setSubmitStatus({
            type: 'success',
            message: 'Tickets refreshed successfully'
        });
        setTimeout(() => {
            setSubmitStatus({ type: '', message: '' });
        }, 2000);
    };

    // Get selected team contact info
    const selectedTeamContact =
        teamOptions.find(t => t.value === formData.department)?.contact ?? null;

    return (
        <>
            {/* Floating Chat Icon Button */}
            {!isExpanded && !embedded && (
                <button className="chat-widget-button" onClick={toggleExpanded} aria-label="Open Service Desk">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    {tickets.length > 0 && (
                        <span className="chat-widget-badge">{tickets.length}</span>
                    )}
                </button>
            )}

            {/* Main Ticketing Interface - Inline when expanded */}
            {isExpanded && (
                <div className="content">
                <div className="ticketing-container">
                    <div className="ticketing-header">
                        <h1>Service Desk</h1>
                        <p>View your tickets or submit a new support request</p>
                        {/* Show collapse button only if not auto-expanded via URL */}
                        {!autoExpand && (
                            <button className="collapse-button" onClick={handleCollapse} aria-label="Minimize" title="Minimize">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="5" y1="12" x2="19" y2="12"></line>
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Tab Navigation */}
                    <div className="tab-navigation">
                        <button
                            className={`tab-button ${activeTab === 'tickets' ? 'active' : ''}`}
                            onClick={() => setActiveTab('tickets')}
                        >
                            Open Tickets {openTickets.length > 0 && <span className="ticket-count">{openTickets.length}</span>}
                        </button>
                        <button
                            className={`tab-button ${activeTab === 'closed' ? 'active' : ''}`}
                            onClick={() => setActiveTab('closed')}
                        >
                            Closed {closedTickets.length > 0 && <span className="ticket-count">{closedTickets.length}</span>}
                        </button>
                        <button
                            className={`tab-button ${activeTab === 'newTicket' ? 'active' : ''}`}
                            onClick={() => setActiveTab('newTicket')}
                        >
                            New Ticket
                        </button>
                    </div>

                    {/* Status Message - Show at top level */}
                    {submitStatus.message && (
                        <div className={`status-message ${submitStatus.type}`}>
                            {submitStatus.message}
                        </div>
                    )}

                    {/* Tab Content */}
                    <div className="tab-content">
                        {/* Open Tickets Tab */}
                        {activeTab === 'tickets' && (
                            <div className="tickets-list-container">
                                {/* Refresh Button */}
                                <div className="tickets-header-actions">
                                    <button
                                        className="refresh-button"
                                        onClick={refreshTickets}
                                        disabled={isLoadingTickets}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="23 4 23 10 17 10"></polyline>
                                            <polyline points="1 20 1 14 7 14"></polyline>
                                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                                        </svg>
                                        {isLoadingTickets ? 'Refreshing...' : 'Refresh'}
                                    </button>
                                </div>

                                {isLoadingTickets ? (
                                    <div className="loading-state">
                                        <div className="spinner"></div>
                                        <p>Loading your tickets...</p>
                                    </div>
                                ) : openTickets.length === 0 ? (
                                    <div className="empty-state">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                            <polyline points="14 2 14 8 20 8"></polyline>
                                            <line x1="12" y1="18" x2="12" y2="12"></line>
                                            <line x1="9" y1="15" x2="15" y2="15"></line>
                                        </svg>
                                        <h3>No open tickets</h3>
                                        <p>You don't have any active support tickets at the moment.</p>
                                        <button
                                            className="create-ticket-button"
                                            onClick={() => setActiveTab('newTicket')}
                                        >
                                            Create New Ticket
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="tickets-table-wrapper">
                                            <table className="tickets-table">
                                                <thead>
                                                    <tr>
                                                        <th className="col-id">#</th>
                                                        <th className="col-subject">Subject</th>
                                                        <th className="col-team">Team</th>
                                                        <th className="col-status">Status</th>
                                                        <th className="col-created">Created</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {openTickets.map((ticket) => (
                                                        <tr key={ticket.id}>
                                                            <td className="col-id">
                                                                <button
                                                                    className="ticket-number-link"
                                                                    onClick={() => handleTicketClick(ticket)}
                                                                >
                                                                    #{ticket.id}
                                                                </button>
                                                            </td>
                                                            <td className="col-subject">
                                                                <button
                                                                    className="ticket-subject-link"
                                                                    onClick={() => handleTicketClick(ticket)}
                                                                    title={ticket.subject}
                                                                >
                                                                    {ticket.subject}
                                                                </button>
                                                                {ticket.description && (
                                                                    <span className="ticket-desc-preview">
                                                                        {ticket.description.length > 90
                                                                            ? `${ticket.description.substring(0, 90)}...`
                                                                            : ticket.description}
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="col-team" title={ticket.department}>{ticket.department}</td>
                                                            <td className="col-status">
                                                                <span className={`status-badge status-${ticket.status?.toLowerCase().replace(' ', '-')}`}>
                                                                    {ticket.status}
                                                                </span>
                                                            </td>
                                                            <td className="col-created date-cell">{formatDate(ticket.createdDate)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Load More Button */}
                                        {hasMoreTickets && (
                                            <div className="load-more-container">
                                                <button
                                                    className="load-more-button"
                                                    onClick={loadMoreTickets}
                                                    disabled={isLoadingMore}
                                                >
                                                    {isLoadingMore ? (
                                                        <>
                                                            <div className="spinner-small"></div>
                                                            Loading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                <polyline points="6 9 12 15 18 9"></polyline>
                                                            </svg>
                                                            Load More Tickets
                                                        </>
                                                    )}
                                                </button>
                                                <p className="load-more-info">
                                                    Showing {tickets.length} ticket{tickets.length !== 1 ? 's' : ''}
                                                </p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {/* Closed Tickets Tab */}
                        {activeTab === 'closed' && (
                            <div className="tickets-list-container">
                                {closedTickets.length === 0 ? (
                                    <div className="empty-state">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                            <polyline points="22 4 12 14.01 9 11.01"></polyline>
                                        </svg>
                                        <h3>No closed tickets</h3>
                                        <p>Your resolved and closed tickets will appear here.</p>
                                    </div>
                                ) : (
                                    <div className="tickets-table-wrapper">
                                        <table className="tickets-table">
                                            <thead>
                                                <tr>
                                                    <th className="col-id">#</th>
                                                    <th className="col-subject">Subject</th>
                                                    <th className="col-team">Team</th>
                                                    <th className="col-status">Status</th>
                                                    <th className="col-created">Created</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {closedTickets.map((ticket) => (
                                                    <tr key={ticket.id}>
                                                        <td className="col-id">
                                                            <button className="ticket-number-link" onClick={() => handleTicketClick(ticket)}>#{ticket.id}</button>
                                                        </td>
                                                        <td className="col-subject">
                                                            <button className="ticket-subject-link" onClick={() => handleTicketClick(ticket)} title={ticket.subject}>{ticket.subject}</button>
                                                            {ticket.description && (
                                                                <span className="ticket-desc-preview">
                                                                    {ticket.description.length > 90 ? `${ticket.description.substring(0, 90)}...` : ticket.description}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="col-team" title={ticket.department}>{ticket.department}</td>
                                                        <td className="col-status">
                                                            <span className={`status-badge status-${ticket.status?.toLowerCase().replace(' ', '-')}`}>{ticket.status}</span>
                                                        </td>
                                                        <td className="col-created date-cell">{formatDate(ticket.createdDate)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* New Ticket Tab */}
                        {activeTab === 'newTicket' && (
                            <form onSubmit={handleSubmit} className="ticketing-form">
                                {/* Team Dropdown */}
                                <div className="form-group">
                                    <label htmlFor="department">
                                        Team <span className="required">*</span>
                                    </label>
                                        <select
                                            id="department"
                                            name="department"
                                            value={formData.department}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                const opt = teamOptions.find(t => t.value === value);

                                                setFormData(prev => ({
                                                    ...prev,
                                                    department: value,
                                                    departmentId: opt?.groupId ?? null
                                                }));

                                                if (submitStatus.message) setSubmitStatus({ type: '', message: '' });
                                            }}
                                            required
                                            disabled={isSubmitting}
                                        >
                                            <option value="">Select a team...</option>
                                            {teamOptions.map(opt => (
                                                <option key={`${opt.value}-${opt.groupId ?? 'nogroup'}`} value={opt.value}>
                                                    {opt.displayName}
                                                </option>
                                            ))}
                                        </select>
                                </div>

                                {/* Team Contact Info Display */}
                                {selectedTeamContact && (
                                    <div className="team-contact-info">
                                        <div className="contact-info-header">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                                            </svg>
                                            <h4>Team Contact Information</h4>
                                            </div>
                                            <p className="contact-description">{selectedTeamContact.description}</p>
                                        <div className="contact-details">
                                            <div className="contact-item">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                                                </svg>
                                                <a href={`tel:${selectedTeamContact.phone.replace(/[^0-9]/g, '')}`}>
                                                    {selectedTeamContact.phone}
                                                </a>
                                            </div>
                                            <div className="contact-item">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                                    <polyline points="22,6 12,13 2,6"></polyline>
                                                </svg>
                                                <a href={`mailto:${selectedTeamContact.email}`}>
                                                    {selectedTeamContact.email}
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Request Type Dropdown */}
                                <div className="form-group">
                                    <label htmlFor="requestType">
                                        Request Type <span className="required">*</span>
                                    </label>
                                    <select
                                        id="requestType"
                                        name="requestType"
                                        value={formData.requestType}
                                        onChange={handleChange}
                                        required
                                        disabled={isSubmitting}
                                    >
                                        <option value="">Select a request type...</option>
                                        {requestTypes.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Subject Field */}
                                <div className="form-group">
                                    <label htmlFor="subject">
                                        Subject <span className="required">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="subject"
                                        name="subject"
                                        value={formData.subject}
                                        onChange={handleChange}
                                        placeholder="Brief description of your issue"
                                        required
                                        disabled={isSubmitting}
                                        maxLength={200}
                                    />
                                </div>

                                {/* Description Textarea */}
                                <div className="form-group">
                                    <label htmlFor="description">
                                        Description <span className="required">*</span>
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        placeholder="Please provide detailed information about your request or issue..."
                                        required
                                        disabled={isSubmitting}
                                        rows={6}
                                    />
                                </div>

                                {/* Hidden/Display fields for context */}
                                {(formData.username || formData.sourcePage) && (
                                    <div className="form-context">
                                        {formData.username && (
                                            <div className="context-item">
                                                <span className="context-label">Email:</span> {formData.username}
                                            </div>
                                        )}
                                        {formData.sourcePage && (
                                            <div className="context-item">
                                                <span className="context-label">From:</span> {formData.sourcePage}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    className="submit-button"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                                </button>
                            </form>
                        )}
                    </div>
                    </div>
                </div>
            )}

            {/* Ticket Detail Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>
                                {selectedTicket ? `Ticket #${selectedTicket.id}` : 'Loading...'}
                            </h2>
                            <button className="modal-close" onClick={closeModal}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>
                        </div>
                        <div className="modal-body">
                            {isLoadingTicketDetails ? (
                                <div className="loading-state">
                                    <div className="spinner"></div>
                                    <p>Loading ticket details...</p>
                                </div>
                            ) : selectedTicket ? (
                                <>
                                    {/* Requestor Information Section */}
                                    {(selectedTicket.requesterName || selectedTicket.requesterEmail) && (
                                        <div className="modal-section requestor-info">
                                            <h3 className="section-title">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                                    <circle cx="12" cy="7" r="4"></circle>
                                                </svg>
                                                Requestor Information
                                            </h3>
                                            <div className="requestor-details">
                                                {selectedTicket.requesterName && (
                                                    <div className="modal-field-inline">
                                                        <label>Name:</label>
                                                        <p>{selectedTicket.requesterName}</p>
                                                    </div>
                                                )}
                                                {selectedTicket.requesterEmail && (
                                                    <div className="modal-field-inline">
                                                        <label>Email:</label>
                                                        <p>
                                                            <a href={`mailto:${selectedTicket.requesterEmail}`}>
                                                                {selectedTicket.requesterEmail}
                                                            </a>
                                                        </p>
                                                    </div>
                                                )}
                                                {selectedTicket.requesterPhone && (
                                                    <div className="modal-field-inline">
                                                        <label>Phone:</label>
                                                        <p>
                                                            <a href={`tel:${selectedTicket.requesterPhone.replace(/[^0-9]/g, '')}`}>
                                                                {selectedTicket.requesterPhone}
                                                            </a>
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Ticket Details Section */}
                                    <div className="modal-section ticket-details-info">
                                        <h3 className="section-title">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                <polyline points="14 2 14 8 20 8"></polyline>
                                            </svg>
                                            Ticket Details
                                        </h3>

                                        <div className="modal-field">
                                            <label>Status</label>
                                            <span className={`status-badge status-${selectedTicket.status?.toLowerCase().replace(' ', '-')}`}>
                                                {selectedTicket.status}
                                            </span>
                                        </div>
                                        <div className="modal-field">
                                            <label>Team</label>
                                            <p>{selectedTicket.department}</p>
                                        </div>
                                        <div className="modal-field">
                                            <label>Subject</label>
                                            <p>{selectedTicket.subject}</p>
                                        </div>
                                        <div className="modal-field">
                                            <label>Description</label>
                                            <p className="description-text">{selectedTicket.description}</p>
                                        </div>
                                        <div className="modal-field">
                                            <label>Created</label>
                                            <p>{formatDate(selectedTicket.createdDate)}</p>
                                        </div>
                                        {selectedTicket.updatedDate && (
                                            <div className="modal-field">
                                                <label>Last Updated</label>
                                                <p>{formatDate(selectedTicket.updatedDate)}</p>
                                            </div>
                                        )}
                                        {selectedTicket.assignedTo && (
                                            <div className="modal-field">
                                                <label>Assigned To</label>
                                                <p>{selectedTicket.assignedTo}</p>
                                            </div>
                                        )}
                                        {selectedTicket.sourcePage && (
                                            <div className="modal-field">
                                                <label>Source Page</label>
                                                <p>{selectedTicket.sourcePage}</p>
                                            </div>
                                        )}
                                        {selectedTicket.resolution && (
                                            <div className="modal-field">
                                                <label>Resolution</label>
                                                <div className="description-text">
                                                    {selectedTicket.resolution}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <p>Failed to load ticket details.</p>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="modal-button secondary" onClick={closeModal}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Ticketing;