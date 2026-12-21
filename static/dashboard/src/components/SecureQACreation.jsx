import { useState, useEffect, useRef } from "react";
import { invoke, router } from "@forge/bridge";
import {
    ShieldCheck,
    ClipboardList,
    Clock,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    ExternalLink,
    X
} from "lucide-react";

import "./SecureQACreation.css";

const MESSAGES = {
    WRITE_ACCESS_DENIED:
        "You do not have permission to create QA tasks.",
    QA_PLAN_CHANGED:
        "The manufacturing analysis has changed. Prepare a new plan.",
    QA_PLAN_VERIFICATION_FAILED:
        "The confirmed plan no longer matches the current analysis.",
    QA_OPERATION_BLOCKED:
        "This operation already exists, is running, or requires reconciliation.",
    CONFIRMATION_EXPIRED:
        "Your confirmation has expired. Prepare a new plan.",
    CONFIRMATION_NOT_FOUND:
        "The confirmation is unavailable or has expired.",
    CONFIRMATION_CLAIM_REJECTED:
        "This confirmation has already been used or could not be claimed.",
    RECONCILIATION_REQUIRED:
        "Execution requires reconciliation. Check the Jira workflow before retrying.",
    INVALID_QA_INPUT:
        "The supplier change contains invalid input."
};

function getMessage(result) {
    return MESSAGES[result?.status] ||
        result?.message ||
        result?.status ||
        "The request could not be completed.";
}

export default function SecureQACreation({
    supplierId,
    ingredientId,
    newAllergens
}) {
    const [plan, setPlan] = useState(null);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [remaining, setRemaining] = useState(0);
    const [acknowledged, setAcknowledged] = useState(false);

    const inFlight = useRef(false);

    useEffect(() => {
        if (!plan?.expiresAt) return;

        function updateCountdown() {
            setRemaining(Math.max(
                0,
                Math.ceil(
                    (Date.parse(plan.expiresAt) - Date.now()) / 1000
                )
            ));
        }

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);
    }, [plan]);

    async function prepare() {
        if (inFlight.current) return;

        inFlight.current = true;
        setBusy("prepare");
        setError("");
        setResult(null);
        setPlan(null);
        setAcknowledged(false);

        try {
            const response = await invoke(
                "prepareQACreation",
                {
                    supplierId,
                    ingredientId,
                    newAllergens
                }
            );

            if (
                response.operationState &&
                response.operationState.status !== "NOT_STARTED"
            ) {
                const state = response.operationState;

                const completed =
                    state.status === "COMPLETED" ||
                    state.status === "RECOVERED";

                setResult({
                    success: completed,
                    status: completed
                        ? "QA_ALREADY_ESTABLISHED"
                        : "QA_OPERATION_REQUIRES_REVIEW",
                    createdIssueCount: state.createdIssueCount,
                    existingIssueCount: state.existingIssueCount,
                    failedActionCount: state.failedActionCount,
                    operationState: state.status,
                    historicalOperation: true,
                    foodSafetyApproval: false,
                    productReleaseAuthorized: false
                });

                return;
            }

            if (!response.success) {
                setError(getMessage(response));
                return;
            }

            if (response.status === "NO_CHANGE") {
                setResult(response);
                return;
            }

            if (
                response.status !== "QA_CREATION_PREPARED" ||
                !response.confirmationToken
            ) {
                setError("A valid confirmation could not be prepared.");
                return;
            }

            setRemaining(Math.max(
                0,
                Math.ceil(
                    (Date.parse(response.expiresAt) - Date.now()) / 1000
                )
            ));

            setPlan(response);

        } catch {
            setError("Unable to prepare QA tasks.");
        } finally {
            setBusy("");
            inFlight.current = false;
        }
    }

    async function execute() {
        if (
            inFlight.current ||
            !plan ||
            !acknowledged ||
            Date.now() >= Date.parse(plan.expiresAt)
        ) return;

        inFlight.current = true;
        setBusy("execute");
        setError("");

        try {
            const response = await invoke(
                "executeQACreation",
                {
                    confirmationToken: plan.confirmationToken
                }
            );

            setResult(response);
            setPlan(null);
            setAcknowledged(false);

            if (!response.success) {
                setError(getMessage(response));
            }

        } catch {
            setPlan(null);
            setError(
                "Execution could not be verified. Check Jira workflow status before retrying."
            );
        } finally {
            setBusy("");
            inFlight.current = false;
        }
    }

    function cancel() {
        if (inFlight.current) return;

        setPlan(null);
        setAcknowledged(false);
        setError("");
    }

    const countdown =
        Math.floor(remaining / 60) + ":" +
        String(remaining % 60).padStart(2, "0");

    const issues = [
        ...(result?.createdIssues || []),
        ...(result?.existingIssues || [])
    ];

    return (
        <section className="panel secure-qa-panel">
            <div className="secure-qa-heading">
                <div className="secure-qa-icon">
                    <ShieldCheck size={24} />
                </div>

                <div>
                    <span className="secure-qa-eyebrow">
                        CONTROLLED EXECUTION
                    </span>

                    <h2>Secure QA task creation</h2>

                    <p>
                        Generate traceable Jira review tasks
                        through an authorized confirmation workflow.
                    </p>
                </div>
            </div>

            {!plan && (
                <button
                    className="primary-button"
                    disabled={Boolean(busy)}
                    onClick={prepare}
                >
                    {busy === "prepare"
                        ? <Loader2 className="spinning" size={17} />
                        : <ClipboardList size={17} />
                    }

                    {busy === "prepare"
                        ? "Preparing QA plan..."
                        : "Prepare QA tasks"
                    }
                </button>
            )}

            {error && (
                <div className="secure-qa-error" role="alert">
                    <AlertTriangle size={19} />
                    <span>{error}</span>
                </div>
            )}

            {plan && (
                <div className="secure-qa-preview">
                    <div className="secure-qa-preview-header">
                        <strong>Review proposed tasks</strong>

                        <button
                            className="secure-qa-close"
                            onClick={cancel}
                            disabled={Boolean(busy)}
                            aria-label="Cancel confirmation"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="secure-qa-metrics">
                        <div>
                            <span>Jira project</span>
                            <strong>{plan.projectKey}</strong>
                        </div>

                        <div>
                            <span>Proposed tasks</span>
                            <strong>{plan.proposedIssueCount}</strong>
                        </div>

                        <div>
                            <span>Label reviews</span>
                            <strong>
                                {plan.impactSummary?.productsRequiringLabelReview}
                            </strong>
                        </div>
                    </div>

                    <div className="secure-qa-declaration">
                        <span>Confirmed declaration</span>

                        <strong>
                            {plan.specificationComparison?.proposedAllergens
                                ?.join(", ") || "None"}
                        </strong>
                    </div>

                    <div className="secure-qa-actions">
                        {(plan.proposedActions || []).map(action => (
                            <div
                                className="secure-qa-action"
                                key={action.actionId}
                            >
                                <ClipboardList size={19} />

                                <div>
                                    <strong>{action.description}</strong>
                                    <small>{action.actionId}</small>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="secure-qa-note">
                        Existing Jira tasks may be reused instead
                        of creating duplicates.
                    </div>

                    <div className={
                        "secure-qa-timer" +
                        (remaining === 0 ? " expired" : "")
                    }>
                        <Clock size={17} />

                        {remaining > 0
                            ? `Confirmation expires in ${countdown}`
                            : "Confirmation expired"
                        }
                    </div>

                    <label className="secure-qa-acknowledgment">
                        <input
                            type="checkbox"
                            checked={acknowledged}
                            disabled={Boolean(busy) || remaining === 0}
                            onChange={event =>
                                setAcknowledged(event.target.checked)
                            }
                        />

                        <span>
                            I have reviewed the proposed QA tasks
                            and authorize their creation in Jira.
                        </span>
                    </label>

                    <div className="secure-qa-buttons">
                        <button
                            className="secure-qa-secondary"
                            onClick={cancel}
                            disabled={Boolean(busy)}
                        >
                            Cancel
                        </button>

                        <button
                            className="primary-button"
                            onClick={execute}
                            disabled={
                                Boolean(busy) ||
                                !acknowledged ||
                                remaining === 0
                            }
                        >
                            {busy === "execute"
                                ? <Loader2 className="spinning" size={17} />
                                : <ShieldCheck size={17} />
                            }

                            {busy === "execute"
                                ? "Creating Jira tasks..."
                                : "Confirm task creation"
                            }
                        </button>
                    </div>
                </div>
            )}

            {result && (
                <div className="secure-qa-results">
                    <div className="secure-qa-result-title">
                        {result.success
                            ? <CheckCircle2 size={22} />
                            : <AlertTriangle size={22} />
                        }

                        <strong>
                            {result.status === "NO_CHANGE"
                                ? "No QA tasks required"
                                : result.status === "QA_ALREADY_ESTABLISHED"
                                    ? "QA workflow already established"
                                    : result.success
                                    ? "QA operation completed"
                                    : "QA operation requires attention"
                            }
                        </strong>
                    </div>

                    {result.status !== "NO_CHANGE" && (
                        <div className="secure-qa-metrics">
                            <div>
                                <span>{result.historicalOperation ? "Previously created" : "Created"}</span>
                                <strong>{result.createdIssueCount ?? "-"}</strong>
                            </div>

                            <div>
                                <span>{result.historicalOperation ? "Previously reused" : "Existing"}</span>
                                <strong>{result.existingIssueCount ?? "-"}</strong>
                            </div>

                            <div>
                                <span>Failed</span>
                                <strong>{result.failedActionCount ?? "-"}</strong>
                            </div>
                        </div>
                    )}

                    {result.historicalOperation && (
                        <div className={
                            result.success
                                ? "secure-qa-governance"
                                : "secure-qa-error"
                        }>
                            <ShieldCheck size={18} />
                            <span>
                                {result.success
                                    ? "Duplicate protection is active. These counts describe the previous creation operation. Open QA Workflows to verify current Jira task statuses."
                                    : "This operation requires reconciliation. Check the existing Jira tasks before taking further action. Automatic recovery is disabled."}
                            </span>
                        </div>
                    )}

                    {issues.map(issue => (
                        <div
                            className="secure-qa-issue"
                            key={issue.actionId}
                        >
                            <div>
                                <strong>{issue.issueKey}</strong>
                                <small>{issue.status}</small>
                            </div>

                            {/^[A-Z][A-Z0-9]*-\d+$/.test(
                                issue.issueKey || ""
                            ) && (
                                <button
                                    onClick={() => router.open(
                                        "/browse/" + issue.issueKey
                                    )}
                                    className="secure-qa-link"
                                >
                                    Open Jira <ExternalLink size={14} />
                                </button>
                            )}
                        </div>
                    ))}

                    {(result.failedActions || []).map(action => (
                        <div
                            className="secure-qa-error"
                            key={action.actionId}
                        >
                            <AlertTriangle size={17} />
                            {action.actionId}: {action.message}
                        </div>
                    ))}

                    {result.audit?.recorded === false && (
                        <div className="secure-qa-error">
                            Audit recording failed. Review the operation.
                        </div>
                    )}
                </div>
            )}

            <div className="secure-qa-governance">
                <ShieldCheck size={18} />

                <span>
                    Jira task creation does not constitute food safety
                    approval or authorize product release.
                </span>
            </div>
        </section>
    );
}
