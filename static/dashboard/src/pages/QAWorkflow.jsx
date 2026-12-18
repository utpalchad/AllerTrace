
import { useState } from "react";
import { invoke, router } from "@forge/bridge";
import { motion } from "framer-motion";

import {
    ClipboardCheck,
    CheckCircle2,
    Clock,
    AlertTriangle,
    ShieldCheck,
    RefreshCw,
    ExternalLink,
    CircleDashed,
    ListChecks,
    LockKeyhole
} from "lucide-react";

import "./QAWorkflow.css";

const STATUS_CONFIG = {
    COMPLETED: {
        label: "Completed",
        color: "#0f766e",
        icon: CheckCircle2
    },
    IN_PROGRESS: {
        label: "In progress",
        color: "#2563eb",
        icon: Clock
    },
    PENDING: {
        label: "Pending",
        color: "#b45309",
        icon: CircleDashed
    },
    MISSING: {
        label: "Missing task",
        color: "#be123c",
        icon: AlertTriangle
    },
    UNKNOWN: {
        label: "Unknown status",
        color: "#64748b",
        icon: AlertTriangle
    },
    VERIFICATION_FAILED: {
        label: "Verification failed",
        color: "#be123c",
        icon: AlertTriangle
    }
};

function ProgressRing({ percentage }) {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;

    const valid = Number.isFinite(percentage);

    const progress = valid
        ? Math.min(100, Math.max(0, percentage))
        : 0;

    return (
        <svg
            viewBox="0 0 140 140"
            className="qa-progress-ring"
            aria-label={
                valid
                    ? `${progress}% tasks completed`
                    : "Completion not applicable"
            }
        >
            <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
            />

            <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#0f766e"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{
                    strokeDashoffset: circumference
                }}
                animate={{
                    strokeDashoffset:
                        circumference *
                        (1 - progress / 100)
                }}
                transition={{ duration: 0.8 }}
                transform="rotate(-90 70 70)"
            />

            <text
                x="70"
                y="69"
                textAnchor="middle"
                fontSize="28"
                fontWeight="700"
                fill="#172334"
            >
                {valid ? `${progress}%` : "N/A"}
            </text>

            <text
                x="70"
                y="86"
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
            >
                Task completion
            </text>
        </svg>
    );
}

export default function QAWorkflow() {

    const [allergens, setAllergens] =
        useState("milk, sesame");

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function validateWorkflow(event) {
        event?.preventDefault();

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const response = await invoke(
                "validateQAWorkflow",
                {
                    supplierId: "SUP-104",
                    ingredientId: "ING-104",
                    newAllergens: allergens.trim()
                }
            );

            if (!response.success) {
                throw new Error(
                    response.error ||
                    "Workflow verification failed."
                );
            }

            setResult(response);

        } catch (err) {
            setError(
                err.message ||
                "Unable to verify Jira workflow."
            );
        } finally {
            setLoading(false);
        }
    }

    async function openIssue(issueKey) {
        if (!/^[A-Z][A-Z0-9]*-\d+$/.test(issueKey)) {
            return;
        }

        try {
            await router.open(`/browse/${issueKey}`);
        } catch (err) {
            setError(
                err.message || "Unable to open Jira issue."
            );
        }
    }

    const summary = result?.workflowSummary;
    const actions = result?.actionResults || [];
    const blockers = result?.outstandingBlockers || [];

    const allCompleted =
        result?.workflowStatus ===
        "QA_REVIEW_TASKS_COMPLETED";

    const noChange =
        result?.workflowStatus ===
        "NO_CHANGE_REVIEW_REQUIRED";

    const metrics = [
        {
            label: "Required QA tasks",
            value: summary?.totalRequiredActions,
            icon: ListChecks
        },
        {
            label: "Completed tasks",
            value: summary?.completedActions,
            icon: CheckCircle2
        },
        {
            label: "Missing tasks",
            value: summary?.missingActions,
            icon: CircleDashed
        },
        {
            label: "Outstanding blockers",
            value: result ? blockers.length : null,
            icon: AlertTriangle
        }
    ];

    return (
        <section className="qa-workflow-page">

            <div className="page-heading">
                <div>
                    <p className="eyebrow">
                        CONNECTED QUALITY ASSURANCE
                    </p>

                    <h1>QA workflow command center</h1>

                    <p>
                        Verify live Jira review tasks,
                        track completion and identify
                        outstanding operational blockers.
                    </p>
                </div>
            </div>

            <form
                className="panel qa-config"
                onSubmit={validateWorkflow}
            >
                <div className="panel-heading">
                    <div>
                        <h2>Workflow configuration</h2>
                        <p>
                            Northstar Seasonings Ltd. /
                            Mediterranean Seasoning Blend
                        </p>
                    </div>

                    <ClipboardCheck size={23} />
                </div>

                <div className="analysis-fields">
                    <label>
                        Supplier
                        <input
                            value="SUP-104"
                            readOnly
                        />
                    </label>

                    <label>
                        Ingredient
                        <input
                            value="ING-104"
                            readOnly
                        />
                    </label>

                    <label>
                        Proposed allergen declaration
                        <input
                            value={allergens}
                            onChange={event => {
                                setAllergens(event.target.value);
                                setResult(null);
                            }}
                            required
                            disabled={loading}
                        />
                    </label>
                </div>

                <div className="scenario-presets">
                    {[
                        "milk, sesame",
                        "milk, peanuts",
                        "milk"
                    ].map(value => (
                        <button
                            key={value}
                            type="button"
                            disabled={loading}
                            className={
                                allergens === value
                                    ? "preset selected"
                                    : "preset"
                            }
                            onClick={() => {
                                setAllergens(value);
                                setResult(null);
                            }}
                        >
                            {value}
                        </button>
                    ))}
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading || !allergens.trim()}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "spinning" : ""}
                    />

                    {loading
                        ? "Checking live Jira tasks..."
                        : "Validate QA workflow"}
                </button>
            </form>

            {error && (
                <div className="error-banner">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            {result && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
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
                                            <Icon size={18} />
                                        </div>
                                    </div>

                                    <h2>{metric.value ?? "N/A"}</h2>
                                </article>
                            );
                        })}
                    </div>

                    <section className="panel qa-section">
                        <div className="panel-heading">
                            <div>
                                <h2>Workflow completion</h2>
                                <p>
                                    Based on live Jira task statuses
                                </p>
                            </div>
                        </div>

                        <div className="qa-progress-layout">
                            <ProgressRing
                                percentage={
                                    summary?.completionPercentage
                                }
                            />

                            <div>
                                <h2>
                                    {noChange
                                        ? "No declaration change"
                                        : allCompleted
                                            ? "QA review tasks completed"
                                            : "QA workflow requires attention"}
                                </h2>

                                <p>
                                    {noChange
                                        ? "No change-related QA tasks required."
                                        : `${summary?.completedActions ?? 0} of ${summary?.totalRequiredActions ?? 0} required tasks completed.`}
                                </p>

                                <span className={
                                    allCompleted || noChange
                                        ? "normal-tag"
                                        : "review-tag"
                                }>
                                    {result.workflowStatus
                                        ?.replaceAll("_", " ")}
                                </span>
                            </div>
                        </div>
                    </section>

                    <section className="panel qa-section">
                        <div className="panel-heading">
                            <div>
                                <h2>Live Jira review tasks</h2>
                                <p>
                                    Required actions and verification results
                                </p>
                            </div>
                        </div>

                        {!actions.length && (
                            <div className="empty-state">
                                No required QA actions.
                            </div>
                        )}

                        {actions.map(action => {
                            const state =
                                action.verificationStatus ??
                                action.validationStatus ??
                                action.status;

                            const config =
                                STATUS_CONFIG[state] ||
                                STATUS_CONFIG.UNKNOWN;

                            const Icon = config.icon;
                            const issue = action.jiraIssue;

                            return (
                                <div
                                    className="qa-task-row"
                                    key={action.actionId}
                                >
                                    <div
                                        className="qa-task-icon"
                                        style={{
                                            color: config.color
                                        }}
                                    >
                                        <Icon size={23} />
                                    </div>

                                    <div className="qa-task-description">
                                        <strong>
                                            {issue?.summary ||
                                                action.description ||
                                                action.actionId}
                                        </strong>

                                        <small>
                                            {action.actionId}
                                            {issue?.key
                                                ? ` / ${issue.key}`
                                                : ""}
                                        </small>

                                        {issue?.status && (
                                            <small>
                                                Jira status: {issue.status}
                                            </small>
                                        )}
                                    </div>

                                    <span
                                        className="qa-state"
                                        style={{
                                            color: config.color
                                        }}
                                    >
                                        {config.label}
                                    </span>

                                    {issue?.key && (
                                        <button
                                            className="icon-button"
                                            title={`Open ${issue.key}`}
                                            aria-label={`Open ${issue.key}`}
                                            onClick={() =>
                                                openIssue(issue.key)
                                            }
                                        >
                                            <ExternalLink size={16} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </section>

                    <section className="panel qa-section">
                        <div className="panel-heading">
                            <div>
                                <h2>Outstanding blockers</h2>
                                <p>
                                    Actions requiring further attention
                                </p>
                            </div>

                            <AlertTriangle size={21} />
                        </div>

                        {blockers.length === 0 ? (
                            <div className="qa-no-blockers">
                                <CheckCircle2 size={21} />
                                No outstanding task blockers reported.
                            </div>
                        ) : (
                            blockers.map((blocker, index) => (
                                <div
                                    className="qa-blocker"
                                    key={blocker.actionId || index}
                                >
                                    <AlertTriangle size={18} />

                                    <div>
                                        <strong>
                                            {blocker.actionId ||
                                                "Workflow blocker"}
                                        </strong>

                                        <p>
                                            {typeof blocker === "string"
                                                ? blocker
                                                : blocker.blocker ||
                                                  blocker.description ||
                                                  blocker.status ||
                                                  JSON.stringify(blocker)}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </section>

                    <section className="panel qa-section">
                        <div className="panel-heading">
                            <div>
                                <h2>Release governance</h2>
                                <p>
                                    Task completion is not safety approval
                                </p>
                            </div>

                            <LockKeyhole size={22} />
                        </div>

                        <div className="detail-row">
                            <span>Food safety approval</span>
                            <strong className="qa-restricted">
                                Not granted
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Product release authorization</span>
                            <strong className="qa-restricted">
                                Not authorized
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Jira issues created</span>
                            <strong>
                                {result.jiraIssuesCreated ?? "Not reported"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Jira issues modified</span>
                            <strong>
                                {result.jiraIssuesModified ?? "Not reported"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Audit event recorded</span>
                            <strong>
                                {result.audit?.recorded
                                    ? "Yes"
                                    : "Not recorded"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Last verified</span>
                            <strong>
                                {result.generatedAt
                                    ? new Date(result.generatedAt)
                                        .toLocaleString("en-IN")
                                    : "Unavailable"}
                            </strong>
                        </div>
                    </section>

                    <div className="analysis-safety">
                        <ShieldCheck size={21} />

                        <div>
                            <strong>
                                Human QA authorization required
                            </strong>

                            <p>{result.safetyNotice}</p>
                        </div>
                    </div>

                    <details className="qa-diagnostics">
                        <summary>Backend verification details</summary>
                        <pre>
                            {JSON.stringify(result, null, 2)}
                        </pre>
                    </details>

                </motion.div>
            )}
        </section>
    );
}
