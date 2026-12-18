import { useState, useEffect, useRef } from "react";
import { invoke } from "@forge/bridge";

import {
    FilePlus,
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    Clock,
    Loader2
} from "lucide-react";

import "./SecureSpecificationRegistration.css";

export default function SecureSpecificationRegistration({
    supplierId,
    ingredientId,
    baseline,
    onRegistered
}) {
    const [access, setAccess] = useState(null);
    const [version, setVersion] = useState("");
    const [allergens, setAllergens] = useState(
        baseline?.allergens?.join(", ") || "none"
    );
    const [source, setSource] = useState("");
    const [plan, setPlan] = useState(null);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [acknowledged, setAcknowledged] = useState(false);
    const [remaining, setRemaining] = useState(0);

    const inFlight = useRef(false);

    useEffect(() => {
        let active = true;

        invoke("getUserCapabilities")
            .then(response => {
                if (active) setAccess(response);
            })
            .catch(() => {
                if (active) {
                    setAccess({
                        success: false,
                        canRegisterSpecification: false
                    });
                }
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!plan) return;

        function updateCountdown() {
            setRemaining(
                Math.max(
                    0,
                    Math.ceil(
                        (Date.parse(plan.expiresAt) -
                            Date.now()) / 1000
                    )
                )
            );
        }

        updateCountdown();

        const timer = setInterval(
            updateCountdown,
            1000
        );

        return () => clearInterval(timer);
    }, [plan]);

    const permitted =
        access?.success === true &&
        access?.authenticated === true &&
        access?.canRegisterSpecification === true;

    async function prepare(event) {
        event.preventDefault();

        if (inFlight.current || !permitted) return;

        inFlight.current = true;
        setBusy(true);
        setError("");
        setResult(null);
        setPlan(null);
        setAcknowledged(false);

        try {
            const response = await invoke(
                "prepareSpecificationRegistration",
                {
                    supplierId,
                    ingredientId,
                    proposedVersion: version,
                    newAllergens: allergens,
                    sourceReference: source
                }
            );

            if (
                response.success !== true ||
                response.status !==
                    "SPECIFICATION_REGISTRATION_PREPARED" ||
                !response.confirmationToken ||
                !Number.isFinite(
                    Date.parse(response.expiresAt)
                )
            ) {
                throw new Error(
                    response.message ||
                    response.status ||
                    "Unable to prepare registration."
                );
            }

            setRemaining(
                Math.max(
                    0,
                    Math.ceil(
                        (Date.parse(response.expiresAt) -
                            Date.now()) / 1000
                    )
                )
            );

            setPlan(response);

        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    async function execute() {
        if (
            inFlight.current ||
            !permitted ||
            !plan ||
            !acknowledged ||
            Date.now() >= Date.parse(plan.expiresAt)
        ) {
            return;
        }

        inFlight.current = true;
        setBusy(true);
        setError("");

        try {
            const response = await invoke(
                "executeSpecificationRegistration",
                {
                    confirmationToken:
                        plan.confirmationToken
                }
            );

            setPlan(null);
            setAcknowledged(false);
            setResult(response);

            if (response.success !== true) {
                setError(
                    response.message ||
                    response.status ||
                    "Registration could not be confirmed."
                );
            }

            if (
                response.success === true ||
                response.recordsWritten === true
            ) {
                setVersion("");
                setSource("");

                try {
                    await onRegistered?.();
                } catch {
                    setError(
                        "Refresh specification history " +
                        "to verify the stored revision."
                    );
                }
            }

        } catch {
            setPlan(null);
            setAcknowledged(false);

            setError(
                "Registration outcome is uncertain. " +
                "Refresh specification history before retrying."
            );

        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    function cancel() {
        setPlan(null);
        setAcknowledged(false);
        setRemaining(0);
    }

    const countdown =
        String(Math.floor(remaining / 60))
            .padStart(2, "0") +
        ":" +
        String(remaining % 60)
            .padStart(2, "0");

    return (
        <section className="panel secure-spec">

            <div className="panel-heading">
                <div>
                    <h2>Register supplier specification</h2>
                    <p>
                        Controlled registration of proposed
                        supplier declarations.
                    </p>
                </div>
                <FilePlus size={24} />
            </div>

            {!access && (
                <p>Verifying registration permissions...</p>
            )}

            {access && !permitted && (
                <div className="spec-registration-notice">
                    <ShieldCheck size={20} />
                    <span>
                        Registration requires Jira project
                        administrator permissions.
                    </span>
                </div>
            )}

            {error && (
                <div className="error-banner">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            {permitted && (
                <form onSubmit={prepare}>

                    <fieldset
                        disabled={busy || Boolean(plan)}
                        className="spec-registration-fields"
                    >
                        <label>
                            Current baseline
                            <input
                                value={baseline?.version || ""}
                                readOnly
                            />
                        </label>

                        <label>
                            Proposed version
                            <input
                                value={version}
                                onChange={event =>
                                    setVersion(event.target.value)
                                }
                                placeholder="e.g. 1.5"
                                maxLength={80}
                                required
                            />
                        </label>

                        <label className="spec-full-width">
                            Proposed allergen declaration
                            <input
                                value={allergens}
                                onChange={event =>
                                    setAllergens(event.target.value)
                                }
                                placeholder="milk, sesame, peanuts"
                                maxLength={500}
                                required
                            />
                            <small>
                                Comma-separated allergens,
                                or none.
                            </small>
                        </label>

                        <label className="spec-full-width">
                            Source document reference
                            <input
                                value={source}
                                onChange={event =>
                                    setSource(event.target.value)
                                }
                                placeholder="SUPPLIER-SPEC-SUP-104-v1.5"
                                maxLength={500}
                                required
                            />
                            <small>
                                Manually entered reference.
                                Source authenticity is not verified.
                            </small>
                        </label>
                    </fieldset>

                    {!plan && (
                        <button
                            type="submit"
                            className="primary-button"
                            disabled={busy}
                        >
                            {busy
                                ? <Loader2
                                    size={17}
                                    className="spinning"
                                  />
                                : <FilePlus size={17} />
                            }

                            {busy
                                ? "Preparing..."
                                : "Preview registration"
                            }
                        </button>
                    )}
                </form>
            )}

            {plan && (
                <div className="spec-registration-preview">

                    <h3>Manufacturing impact preview</h3>

                    <div className="detail-row">
                        <span>Proposed version</span>
                        <strong>
                            {plan.proposedSpecification.version}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Declaration</span>
                        <strong>
                            {plan.proposedSpecification.allergens
                                .join(", ") || "None"}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Source reference</span>
                        <strong>
                            {plan.proposedSpecification.sourceReference}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Added allergens</span>
                        <strong>
                            {plan.addedAllergens.join(", ") ||
                                "None"}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Removed allergens</span>
                        <strong>
                            {plan.removedAllergens.join(", ") ||
                                "None"}
                        </strong>
                    </div>

                    <div className="spec-preview-metrics">
                        {[
                            [
                                "Affected products",
                                plan.impactSummary.affectedProductCount
                            ],
                            [
                                "Label reviews",
                                plan.impactSummary.productsRequiringLabelReview
                            ],
                            [
                                "QA actions",
                                plan.impactSummary.openQAActionCount
                            ]
                        ].map(([label, value]) => (
                            <div key={label}>
                                <small>{label}</small>
                                <strong>{value}</strong>
                            </div>
                        ))}
                    </div>

                    <h4>Affected products</h4>

                    {plan.affectedProducts.map(product => (
                        <div
                            className="detail-row"
                            key={product.productId}
                        >
                            <span>{product.productName}</span>
                            <strong>
                                {product.labelReviewRequired
                                    ? "Label review required"
                                    : "No label mismatch detected"}
                            </strong>
                        </div>
                    ))}

                    <div className="spec-registration-timer">
                        <Clock size={18} />
                        {remaining > 0
                            ? `Confirmation expires in ${countdown}`
                            : "Confirmation expired"}
                    </div>

                    <label className="spec-acknowledgment">
                        <input
                            type="checkbox"
                            checked={acknowledged}
                            disabled={busy || remaining === 0}
                            onChange={event =>
                                setAcknowledged(event.target.checked)
                            }
                        />
                        <span>
                            I acknowledge that this is an
                            unverified proposed specification
                            requiring human QA review.
                        </span>
                    </label>

                    <div className="spec-registration-buttons">
                        <button
                            type="button"
                            className="spec-cancel-button"
                            disabled={busy}
                            onClick={cancel}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            className="primary-button"
                            disabled={
                                busy ||
                                !acknowledged ||
                                remaining === 0
                            }
                            onClick={execute}
                        >
                            {busy
                                ? "Registering..."
                                : "Confirm registration"}
                        </button>
                    </div>

                </div>
            )}

            {result && (
                <div className="spec-registration-result">

                    <h3>
                        {result.success
                            ? <CheckCircle2 size={20} />
                            : <AlertTriangle size={20} />}
                        {result.status}
                    </h3>

                    {result.revision && (
                        <>
                            <div className="detail-row">
                                <span>Revision ID</span>
                                <strong>
                                    {result.revision.revisionId}
                                </strong>
                            </div>

                            <div className="detail-row">
                                <span>Registered version</span>
                                <strong>
                                    {result.revision.proposedVersion}
                                </strong>
                            </div>
                        </>
                    )}

                    <div className="detail-row">
                        <span>Records written</span>
                        <strong>
                            {result.recordsWritten === true
                                ? "Yes"
                                : result.recordsWritten === false
                                    ? "No"
                                    : "Unknown"}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Audit recorded</span>
                        <strong>
                            {result.audit?.recorded
                                ? "Yes"
                                : "Not confirmed"}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Registry lock released</span>
                        <strong>
                            {result.registryLockReleased
                                ? "Yes"
                                : "Not confirmed"}
                        </strong>
                    </div>

                </div>
            )}

            <div className="spec-registration-notice">
                <ShieldCheck size={20} />
                <span>
                    Registration does not activate specifications,
                    modify product labels, create Jira tasks
                    or authorize product release.
                </span>
            </div>

        </section>
    );
}
