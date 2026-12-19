import SetupWizard from "./components/SetupWizard";



import { useState, useEffect, lazy, Suspense } from "react";
import { invoke } from "@forge/bridge";
import { motion } from "framer-motion";

import {
    ShieldCheck,
    LayoutDashboard,
    Network,
    FileStack,
    FlaskConical,
    ClipboardCheck,
    History,
    Database,
    Package,
    Factory,
    RefreshCw,
    ChevronRight,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Activity,
    Layers3,
    ArrowUpRight
} from "lucide-react";





import "./App.css";
import "./Enterprise.css";
import CommandCentre from "./components/CommandCentre";

const AccessControl = lazy(() => import("./components/AccessControl"));
const AuditIntelligence = lazy(() => import("./pages/AuditIntelligence"));
const ImpactAnalysis = lazy(() => import("./pages/ImpactAnalysis"));
const Specifications = lazy(() => import("./pages/Specifications"));
const Simulation = lazy(() => import("./pages/Simulation"));
const QAWorkflow = lazy(() => import("./pages/QAWorkflow"));

const ManufacturingData = lazy(() => import("./pages/ManufacturingData"));

const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "manufacturing", label: "Manufacturing Data", icon: Database },
    { id: "impact", label: "Impact Analysis", icon: Network },
    { id: "specifications", label: "Specifications", icon: FileStack },
    { id: "simulation", label: "What-if Simulator", icon: FlaskConical },
    { id: "workflow", label: "QA Workflows", icon: ClipboardCheck },
    { id: "audit", label: "Audit History", icon: History },
    { id: "security", label: "Access Control", icon: ShieldCheck }
];

const operationNames = {
    "analyze-supplier-change": "Supplier impact analyzed",
    "simulate-allergen-change": "What-if simulation executed",
    "create-qa-issues": "Jira QA request processed",
    "validate-qa-workflow": "QA workflow validated",
    "register-specification-change": "Specification registration requested",
    "initialize-dataset": "Dataset initialization requested"
};

function formatDate(value) {
    if (!value) return "Unavailable";

    return new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}

function PageSkeleton() {
    return (
        <section
            className="page-skeleton"
            role="status"
            aria-live="polite"
            aria-busy="true"
        >
            <div className="skeleton-heading">
                <div className="skeleton-line short" />
                <div className="skeleton-line heading" />
                <div className="skeleton-line description" />
            </div>

            <div className="metrics-grid">
                {[0, 1, 2, 3].map(item => (
                    <div className="metric-card" key={item}>
                        <div className="skeleton-line short" />
                        <div className="skeleton-line number" />
                        <div className="skeleton-line description" />
                    </div>
                ))}
            </div>

            <div className="skeleton-panel panel">
                <div className="skeleton-line heading" />
                {[0, 1, 2, 3].map(item => (
                    <div
                        className="skeleton-line table-row"
                        key={item}
                    />
                ))}
            </div>

            <p className="skeleton-status">
                Loading workspace module...
            </p>
        </section>
    );
}

function MetricCard({ title, value, icon: Icon, subtitle }) {
    return (
        <motion.article
            className="metric-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -3 }}
        >
            <div className="metric-top">
                <span>{title}</span>
                <div className="metric-icon">
                    <Icon size={19} />
                </div>
            </div>

            <h2>{value ?? "N/A"}</h2>
            <p>{subtitle}</p>
        </motion.article>
    );
}

function AuditFeed({ events = [] }) {
    if (!events.length) {
        return (
            <div className="empty-state">
                No audit events available.
            </div>
        );
    }

    return (
        <div className="audit-feed">
            {events.map(event => (
                <div className="audit-row" key={event.eventId}>

                    <div className={
                        `event-icon ${
                            event.outcome === "SUCCESS"
                                ? "positive"
                                : "negative"
                        }`
                    }>
                        {event.outcome === "SUCCESS"
                            ? <CheckCircle2 size={18} />
                            : <XCircle size={18} />}
                    </div>

                    <div className="event-description">
                        <strong>
                            {operationNames[event.operation]
                                || event.operation}
                        </strong>

                        <span>
                            {event.supplierId || "System"}
                            {" / "}
                            {event.ingredientId || "General"}
                        </span>
                    </div>

                    <div className="event-time">
                        {formatDate(event.timestamp)}
                    </div>

                    <span className={
                        `status-tag ${
                            event.outcome === "SUCCESS"
                                ? "positive"
                                : "negative"
                        }`
                    }>
                        {event.outcome}
                    </span>

                </div>
            ))}
        </div>
    );
}

export default function App() {
    const [activePage, setActivePage] = useState("overview");
    const [analysisDeclaration, setAnalysisDeclaration] = useState("milk, sesame");
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadOverview() {
        setLoading(true);
        setError("");

        try {
            const result = await invoke(
                "getDashboardOverview",
                {
                    supplierId: "SUP-104",
                    ingredientId: "ING-104"
                }
            );

            if (!result.success) {
                throw new Error(
                    result.error || "Unable to load dashboard."
                );
            }

            setOverview(result);

        } catch (err) {
            setError(err.message || "Connection failed.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadOverview();
    }, []);

    const stats = overview?.statistics;
    const counts = stats?.recordCounts;
    const specifications = overview?.specifications;
    const audit = overview?.audit;
    const baseline = specifications?.currentSpecification;

    const currentPage = navigation.find(
        item => item.id === activePage
    );

    return (
        <div className="app-shell">

            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-icon">
                        <ShieldCheck size={26} />
                    </div>

                    <div>
                        <h2>AllerTrace<span>.</span></h2>
                        <p>MANUFACTURING INTELLIGENCE</p>
                    </div>
                </div>

                <div className="nav-caption">
                    WORKSPACE
                </div>

                <nav className="navigation">
                    {navigation.map(item => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.id}
                                className={
                                    activePage === item.id
                                        ? "nav-item active"
                                        : "nav-item"
                                }
                                aria-label={item.label} title={item.label} aria-current={activePage === item.id ? "page" : undefined} onClick={() => setActivePage(item.id)}
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>

                                {activePage === item.id &&
                                    <ChevronRight size={15} />}
                            </button>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">

                    <div className="connection">
                        <span className={
                            overview && !error && !overview.partialData
                                ? "connection-dot connected"
                                : "connection-dot"
                        } />

                        {loading
                            ? "Connecting..."
                            : error
                                ? "Connection unavailable"
                                : overview?.partialData
                                    ? "Partial data available"
                                    : overview
                                        ? "Forge connected"
                                        : "Not connected"}
                    </div>

                    <p>AllerTrace v1.0</p>
                    <p>Codegeist 2026</p>
                </div>

            </aside>

            <div className="main-area">

                <header className="topbar">
                    <div className="breadcrumb">
                        Workspace
                        <ChevronRight size={15} />
                        <strong>{currentPage?.label}</strong>
                    </div>

                    <div className="topbar-actions">

                        <span className="demo-tag">
                            <span />
                            DEMO ENVIRONMENT
                        </span>

                        <button
                            className="icon-button"
                            onClick={loadOverview}
                            disabled={loading}
                            aria-label="Refresh dashboard"
                            title="Refresh dashboard"
                        >
                            <RefreshCw
                                size={18}
                                className={loading ? "spinning" : ""}
                            />
                        </button>

                    </div>
                </header>

                <main className="main-content">
<Suspense fallback={<PageSkeleton />}>

                    {error && (
                        <div className="error-banner">
                            <AlertTriangle size={19} />
                            {error}
                        </div>
                    )}

                    {overview?.partialData && (
                        <div className="warning-banner">
                            <AlertTriangle size={19} />
                            Some dashboard data could not be loaded.
                        </div>
                    )}

                    {activePage === "overview" ? (

                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
                            <section className="page-heading">

                                <div>
                                    <p className="eyebrow">
                                        MANUFACTURING COMMAND CENTER
                                    </p>

                                    <h1>Manufacturing overview</h1>

                                    <p>
                                        Trace supplier changes, identify
                                        allergen impacts and coordinate
                                        quality assurance.
                                    </p>
                                </div>

                                <button
                                    className="primary-button"
                                    onClick={() => setActivePage("impact")}
                                >
                                    Analyze change
                                    <ArrowUpRight size={17} />
                                </button>

                            </section>

                            <SetupWizard onComplete={loadOverview} />

                            <CommandCentre onNavigate={setActivePage} />

                            <div className="metrics-grid">

                                <MetricCard
                                    title="Suppliers"
                                    value={counts?.suppliers}
                                    icon={Factory}
                                    subtitle="Registered suppliers"
                                />

                                <MetricCard
                                    title="Ingredients"
                                    value={counts?.ingredients}
                                    icon={Layers3}
                                    subtitle="Tracked specifications"
                                />

                                <MetricCard
                                    title="Products"
                                    value={counts?.products}
                                    icon={Package}
                                    subtitle="Manufacturing portfolio"
                                />

                                <MetricCard
                                    title="Proposed revisions"
                                    value={
                                        specifications?.totalProposedRevisions
                                    }
                                    icon={FileStack}
                                    subtitle="Supplier specification history"
                                />

                            </div>

                            <div className="overview-grid">

                                <section className="panel">

                                    <div className="panel-heading">
                                        <div>
                                            <h2>Supplier intelligence</h2>
                                            <p>Current specification baseline</p>
                                        </div>

                                        <Factory size={21} />
                                    </div>

                                    <div className="supplier-card">

                                        <div className="supplier-avatar">
                                            <Factory size={27} />
                                        </div>

                                        <div>
                                            <h3>
                                                {specifications?.supplier?.name
                                                    || "Loading supplier..."}
                                            </h3>

                                            <p>
                                                {specifications?.supplier?.id
                                                    || "N/A"}
                                            </p>
                                        </div>

                                    </div>

                                    <div className="detail-row">
                                        <span>Ingredient</span>
                                        <strong>
                                            {specifications?.ingredient?.name
                                                || "N/A"}
                                        </strong>
                                    </div>

                                    <div className="detail-row">
                                        <span>Active specification</span>
                                        <strong>
                                            {baseline?.version
                                                ? `v${baseline.version}`
                                                : "N/A"}
                                        </strong>
                                    </div>

                                    <div className="detail-row">
                                        <span>Declared allergens</span>

                                        <div className="allergen-tags">
                                            {baseline?.allergens?.map(
                                                allergen => (
                                                    <span key={allergen}>
                                                        {allergen}
                                                    </span>
                                                )
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        className="text-button"
                                        onClick={() =>
                                            setActivePage("specifications")
                                        }
                                    >
                                        View specification history
                                        <ChevronRight size={16} />
                                    </button>

                                </section>

                                <section className="panel">

                                    <div className="panel-heading">
                                        <div>
                                            <h2>System infrastructure</h2>
                                            <p>Persistent manufacturing data</p>
                                        </div>

                                        <Database size={21} />
                                    </div>

                                    <div className="system-visual">
                                        <Database size={42} />

                                        <h3>
                                            {stats?.storageStatus === "AVAILABLE"
                                                ? "Storage available"
                                                : "Storage not verified"}
                                        </h3>

                                        <p>Atlassian Forge KVS</p>
                                    </div>

                                    <div className="detail-row">
                                        <span>Persistent records</span>
                                        <strong>{counts?.total ?? "N/A"}</strong>
                                    </div>

                                    <div className="detail-row">
                                        <span>Dataset version</span>
                                        <strong>{stats?.datasetVersion ?? "N/A"}</strong>
                                    </div>

                                    <div className="detail-row">
                                        <span>Audit events for selected supplier</span>
                                        <strong>
                                            {audit?.scanComplete
                                                ? audit.matchingEvents
                                                : audit?.matchingEvents != null
                                                    ? `${audit.matchingEvents}+`
                                                    : "N/A"}
                                        </strong>
                                    </div>

                                </section>

                            </div>

                            <section className="panel audit-panel">

                                <div className="panel-heading">
                                    <div>
                                        <h2>Recent audit activity</h2>
                                        <p>
                                            Persistent operational event history
                                        </p>
                                    </div>

                                    <button
                                        className="text-button"
                                        onClick={() => setActivePage("audit")}
                                    >
                                        View history
                                        <ChevronRight size={16} />
                                    </button>
                                </div>

                                <AuditFeed events={audit?.events || []} />

                            </section>

                        </motion.div>

                    ) : activePage === "manufacturing" ? (
        <ManufacturingData />
    ) : activePage === "impact" ? (
        <ImpactAnalysis initialAllergens={analysisDeclaration} />
    ) : activePage === "specifications" ? (
        <Specifications
            onAnalyze={declaration => {
                setAnalysisDeclaration(declaration);
                setActivePage("impact");
            }}
        />
    ) : activePage === "simulation" ? (
    <Simulation
        onAnalyze={declaration => {
            setAnalysisDeclaration(declaration);
            setActivePage("impact");
        }}
    />
) : activePage === "workflow" ? (
    <QAWorkflow />
) : activePage === "audit" ? (
    <AuditIntelligence />
) : activePage === "security" ? (
    <><AccessControl /></>
) : (


                        <section className="placeholder-page">

                            <div className="placeholder-icon">
                                {currentPage && (
                                    <currentPage.icon size={42} />
                                )}
                            </div>

                            <p className="eyebrow">
                                ALLERTRACE WORKSPACE
                            </p>

                            <h1>{currentPage?.label}</h1>

                            <p>
                                This workspace is being connected
                                to the AllerTrace intelligence engine.
                            </p>

                            <button
                                className="primary-button"
                                onClick={() => setActivePage("overview")}
                            >
                                Return to overview
                            </button>

                        </section>

                    )}

                    <footer className="safety-footer">
                        <ShieldCheck size={17} />

                        Demonstration environment. Qualified human
                        QA approval is required. Product release
                        is not authorized.
                    </footer>

                </Suspense>
</main>

            </div>

        </div>
    );
}
