
import { useState, useEffect } from "react";
import { invoke } from "@forge/bridge";
import { motion } from "framer-motion";

import {
    History,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    ShieldAlert,
    AlertTriangle,
    ChevronDown,
    ChevronUp,
    Activity,
    Database,
    ShieldCheck,
    Copy,
    Filter,
    BarChart3
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

import "./AuditIntelligence.css";


const OPERATIONS = {
    "analyze-supplier-change": "Impact analysis",
    "create-qa-issues": "Jira task creation",
    "simulate-allergen-change": "Simulation",
    "validate-qa-workflow": "QA validation",
    "initialize-dataset": "Dataset initialization",
    "register-specification-change": "Specification registration"
};


const OUTCOMES = {
    SUCCESS: {
        label: "Successful",
        icon: CheckCircle2,
        color: "#0f766e"
    },
    REJECTED: {
        label: "Rejected",
        icon: ShieldAlert,
        color: "#b45309"
    },
    FAILED: {
        label: "Failed",
        icon: XCircle,
        color: "#be123c"
    },
    PARTIAL_SUCCESS: {
        label: "Partial success",
        icon: AlertTriangle,
        color: "#b45309"
    }
};


function formatTimestamp(value) {
    if (!value) return "Unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Invalid timestamp"
        : date.toLocaleString("en-IN");
}


function EventCard({ event }) {

    const [expanded, setExpanded] = useState(false);
    const [copyStatus, setCopyStatus] = useState("");

    const config = OUTCOMES[event.outcome] || {
        label: event.outcome || "Unknown",
        icon: AlertTriangle,
        color: "#64748b"
    };

    const Icon = config.icon;


    async function copyEvent() {
        try {
            await navigator.clipboard.writeText(
                JSON.stringify(event, null, 2)
            );

            setCopyStatus("Copied");

        } catch {
            setCopyStatus(
                "Clipboard unavailable. Select the JSON manually."
            );
        }
    }


    return (
        <motion.article
            className="audit-event-card"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
        >

            <button
                className="audit-event-header"
                onClick={() => setExpanded(previous => !previous)}
                aria-expanded={expanded}
            >

                <div
                    className="audit-event-icon"
                    style={{ color: config.color }}
                >
                    <Icon size={23} />
                </div>

                <div className="audit-event-main">

                    <strong>
                        {OPERATIONS[event.operation] ||
                            event.operation ||
                            "Unknown operation"}
                    </strong>

                    <small>
                        {event.supplierId || "No supplier"}
                        {" / "}
                        {event.ingredientId || "No ingredient"}
                    </small>

                    <small>
                        {formatTimestamp(event.timestamp)}
                    </small>

                </div>

                <span
                    className="audit-outcome"
                    style={{ color: config.color }}
                >
                    {config.label}
                </span>

                {expanded
                    ? <ChevronUp size={18} />
                    : <ChevronDown size={18} />}

            </button>


            {expanded && (
                <div className="audit-event-details">

                    {[
                        ["Event ID", event.eventId],
                        ["Operation", event.operation],
                        ["Outcome", event.outcome],
                        ["Status", event.details?.status],
                        ["Supplier ID", event.supplierId],
                        ["Ingredient ID", event.ingredientId],
                        ["Revision ID", event.revisionId],
                        ["Data mode", event.dataMode],
                        ["Schema version", event.schemaVersion]
                    ].map(([label, value]) => (
                        <div
                            className="detail-row"
                            key={label}
                        >
                            <span>{label}</span>

                            <strong>
                                {value === "" ||
                                 value === undefined ||
                                 value === null
                                    ? "Not recorded"
                                    : String(value)}
                            </strong>
                        </div>
                    ))}


                    <div className="audit-event-metrics">

                        {[
                            [
                                "Affected products",
                                event.details?.affectedProductCount
                            ],
                            [
                                "Required QA actions",
                                event.details?.requiredQAActionCount
                            ],
                            [
                                "Created Jira issues",
                                event.details?.createdIssueCount
                            ],
                            [
                                "Existing Jira issues",
                                event.details?.existingIssueCount
                            ]
                        ].map(([label, value]) => (
                            <div key={label}>
                                <span>{label}</span>
                                <strong>{value ?? "N/A"}</strong>
                            </div>
                        ))}

                    </div>

                    <p className="input-hint">
                        Stored counters may default to zero when
                        a metric is not applicable or was not
                        captured by the operation.
                    </p>


                    <details className="audit-raw-data">
                        <summary>Inspect raw audit record</summary>

                        <pre>
                            {JSON.stringify(event, null, 2)}
                        </pre>
                    </details>


                    <button
                        className="secondary-button"
                        onClick={copyEvent}
                    >
                        <Copy size={15} />
                        Copy event JSON
                    </button>

                    {copyStatus && (
                        <p className="input-hint">
                            {copyStatus}
                        </p>
                    )}

                </div>
            )}

        </motion.article>
    );
}


export default function AuditIntelligence() {

    const [supplierId, setSupplierId] = useState("");
    const [ingredientId, setIngredientId] = useState("");
    const [operation, setOperation] = useState("");
    const [outcome, setOutcome] = useState("");
    const [limit, setLimit] = useState(50);
    const [search, setSearch] = useState("");

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    async function loadAudit(event) {
        event?.preventDefault();

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const response = await invoke(
                "getAuditHistory",
                {
                    supplierId: supplierId.trim().toUpperCase(),
                    ingredientId: ingredientId.trim().toUpperCase(),
                    operation,
                    limit: Number(limit)
                }
            );

            if (!response.success) {
                throw new Error(
                    response.error || "Audit retrieval failed."
                );
            }

            if (!Array.isArray(response.events)) {
                throw new Error(
                    "Invalid audit history response."
                );
            }

            setResult(response);

        } catch (err) {
            setError(
                err.message || "Unable to retrieve audit history."
            );
        } finally {
            setLoading(false);
        }
    }


    useEffect(() => {
        loadAudit();
    }, []);


    const events = result?.events || [];

    const normalizedSearch = search.trim().toLowerCase();


    const visibleEvents = events.filter(event => {

        if (outcome && event.outcome !== outcome) {
            return false;
        }

        if (normalizedSearch) {
            const searchable = [
                event.eventId,
                event.operation,
                OPERATIONS[event.operation],
                event.outcome,
                event.supplierId,
                event.ingredientId,
                event.revisionId,
                event.timestamp,
                event.details?.status
            ].filter(Boolean).join(" ").toLowerCase();

            if (!searchable.includes(normalizedSearch)) {
                return false;
            }
        }

        return true;
    });


    const successful = visibleEvents.filter(
        event => event.outcome === "SUCCESS"
    ).length;

    const rejected = visibleEvents.filter(
        event => event.outcome === "REJECTED"
    ).length;

    const failed = visibleEvents.filter(
        event =>
            event.outcome === "FAILED" ||
            event.outcome === "PARTIAL_SUCCESS"
    ).length;


    const activityMap = {};

    for (const event of visibleEvents) {
        const key = event.operation || "unknown";

        activityMap[key] = (activityMap[key] || 0) + 1;
    }

    const activity = Object.entries(activityMap)
        .map(([key, count]) => ({
            name: OPERATIONS[key] || key,
            count
        }))
        .sort((a, b) => b.count - a.count);


    const metrics = [
        {
            label: "Visible events",
            value: visibleEvents.length,
            icon: History
        },
        {
            label: "Successful operations",
            value: successful,
            icon: CheckCircle2
        },
        {
            label: "Rejected operations",
            value: rejected,
            icon: ShieldAlert
        },
        {
            label: "Failed / partial",
            value: failed,
            icon: AlertTriangle
        }
    ];


    return (
        <section className="audit-intelligence-page">

            <div className="page-heading">

                <div>
                    <p className="eyebrow">
                        OPERATIONAL TRACEABILITY
                    </p>

                    <h1>Audit intelligence</h1>

                    <p>
                        Inspect persistent operational history,
                        investigate events and verify
                        manufacturing workflow activity.
                    </p>
                </div>

                <button
                    className="primary-button"
                    onClick={loadAudit}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "spinning" : ""}
                    />

                    {loading ? "Loading..." : "Refresh audit"}
                </button>

            </div>


            <form
                className="panel audit-filter-panel"
                onSubmit={loadAudit}
            >

                <div className="panel-heading">
                    <div>
                        <h2>Audit filters</h2>

                        <p>
                            Retrieve records from persistent storage
                        </p>
                    </div>

                    <Filter size={21} />
                </div>


                <div className="audit-filter-grid">

                    <label>
                        Supplier ID

                        <input
                            value={supplierId}
                            placeholder="All suppliers"
                            disabled={loading}
                            onChange={event =>
                                setSupplierId(event.target.value)
                            }
                        />
                    </label>


                    <label>
                        Ingredient ID

                        <input
                            value={ingredientId}
                            placeholder="All ingredients"
                            disabled={loading}
                            onChange={event =>
                                setIngredientId(event.target.value)
                            }
                        />
                    </label>


                    <label>
                        Operation

                        <select
                            value={operation}
                            disabled={loading}
                            onChange={event =>
                                setOperation(event.target.value)
                            }
                        >
                            <option value="">
                                All operations
                            </option>

                            {Object.entries(OPERATIONS).map(
                                ([key, label]) => (
                                    <option
                                        key={key}
                                        value={key}
                                    >
                                        {label}
                                    </option>
                                )
                            )}
                        </select>
                    </label>


                    <label>
                        Retrieval limit

                        <select
                            value={limit}
                            disabled={loading}
                            onChange={event =>
                                setLimit(Number(event.target.value))
                            }
                        >
                            {[10, 20, 50, 100].map(value => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {value} events
                                </option>
                            ))}
                        </select>
                    </label>

                </div>


                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    <Search size={16} />
                    Apply server filters
                </button>

            </form>


            {error && (
                <div className="error-banner">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}


            {result && (
                <>

                    <section className="panel audit-local-filters">

                        <div className="audit-filter-grid">

                            <label>
                                Search retrieved events

                                <input
                                    value={search}
                                    placeholder="Event ID, status, revision..."
                                    onChange={event =>
                                        setSearch(event.target.value)
                                    }
                                />
                            </label>


                            <label>
                                Outcome

                                <select
                                    value={outcome}
                                    onChange={event =>
                                        setOutcome(event.target.value)
                                    }
                                >
                                    <option value="">
                                        All outcomes
                                    </option>

                                    {Object.entries(OUTCOMES).map(
                                        ([key, config]) => (
                                            <option
                                                key={key}
                                                value={key}
                                            >
                                                {config.label}
                                            </option>
                                        )
                                    )}
                                </select>
                            </label>

                        </div>

                        <p className="input-hint">
                            Search and outcome filters apply only
                            to retrieved records.
                        </p>

                    </section>


                    <div className="metrics-grid">

                        {metrics.map(metric => {
                            const Icon = metric.icon;

                            return (
                                <article
                                    className="metric-card"
                                    key={metric.label}
                                >

                                    <div className="metric-top">
                                        {metric.label}

                                        <div className="metric-icon">
                                            <Icon size={19} />
                                        </div>
                                    </div>

                                    <h2>{metric.value}</h2>

                                </article>
                            );
                        })}

                    </div>


                    {result.resultsTruncated && (
                        <div className="warning-banner audit-section">
                            <AlertTriangle size={19} />

                            Results are limited. The displayed
                            statistics do not represent the
                            complete audit history.
                        </div>
                    )}


                    {result.scanComplete === false && (
                        <div className="warning-banner audit-section">
                            <AlertTriangle size={19} />

                            The backend scan reached its page limit.
                            Some matching events may not have
                            been scanned.
                        </div>
                    )}


                    <section className="panel audit-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Operation activity</h2>

                                <p>
                                    Distribution of currently visible
                                    audit events
                                </p>
                            </div>

                            <BarChart3 size={22} />
                        </div>


                        {activity.length ? (
                            <div
                                className="audit-chart"
                                style={{
                                    height: Math.max(
                                        220,
                                        activity.length * 48 + 45
                                    )
                                }}
                            >
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart
                                        data={activity}
                                        layout="vertical"
                                        margin={{
                                            left: 10,
                                            right: 25,
                                            top: 10,
                                            bottom: 10
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            horizontal={false}
                                            stroke="#e2e8f0"
                                        />

                                        <XAxis
                                            type="number"
                                            allowDecimals={false}
                                            tick={{ fontSize: 11 }}
                                        />

                                        <YAxis
                                            type="category"
                                            dataKey="name"
                                            width={155}
                                            tick={{ fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />

                                        <Tooltip />

                                        <Bar
                                            dataKey="count"
                                            name="Events"
                                            fill="#0f766e"
                                            radius={[0, 5, 5, 0]}
                                            maxBarSize={24}
                                        />

                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="empty-state">
                                No activity matches the filters.
                            </div>
                        )}

                    </section>


                    <section className="panel audit-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Operational event timeline</h2>

                                <p>
                                    Showing {visibleEvents.length}
                                    {" of "}
                                    {events.length} retrieved events
                                </p>
                            </div>

                            <Activity size={22} />
                        </div>


                        {!visibleEvents.length && (
                            <div className="empty-state">
                                No matching audit events.
                            </div>
                        )}


                        <div className="audit-event-list">

                            {visibleEvents.map(event => (
                                <EventCard
                                    key={event.eventId}
                                    event={event}
                                />
                            ))}

                        </div>

                    </section>


                    <section className="panel audit-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Storage transparency</h2>

                                <p>
                                    Audit retrieval metadata
                                </p>
                            </div>

                            <Database size={22} />
                        </div>


                        {[
                            [
                                "Storage provider",
                                result.storageProvider
                            ],
                            [
                                "Events scanned",
                                result.scannedEvents
                            ],
                            [
                                "Pages scanned",
                                result.pagesScanned
                            ],
                            [
                                "Matching events in scanned pages",
                                result.matchingEvents
                            ],
                            [
                                "Returned events",
                                result.returnedEvents
                            ],
                            [
                                "Scan complete",
                                result.scanComplete === true
                                    ? "Yes"
                                    : "No"
                            ],
                            [
                                "Results truncated",
                                result.resultsTruncated === true
                                    ? "Yes"
                                    : "No"
                            ],
                            [
                                "Records modified",
                                result.recordsModified === false
                                    ? "No"
                                    : "Not verified"
                            ]
                        ].map(([label, value]) => (
                            <div
                                className="detail-row"
                                key={label}
                            >
                                <span>{label}</span>

                                <strong>
                                    {value ?? "Not reported"}
                                </strong>
                            </div>
                        ))}

                    </section>


                    <div className="analysis-safety">

                        <ShieldCheck size={21} />

                        <div>
                            <strong>
                                Audit governance
                            </strong>

                            <p>
                                {result.safetyNotice}
                            </p>

                            <small>
                                Operational records are not
                                tamper-proof compliance certificates
                                or food safety approvals.
                            </small>
                        </div>

                    </div>

                </>
            )}

        </section>
    );
}
