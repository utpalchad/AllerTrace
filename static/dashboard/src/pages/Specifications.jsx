import SecureSpecificationRegistration from "../components/SecureSpecificationRegistration.jsx";


import { useState, useEffect } from "react";
import { invoke } from "@forge/bridge";
import { motion } from "framer-motion";

import {
    Factory,
    FileStack,
    FileClock,
    Database,
    RefreshCw,
    AlertTriangle,
    ShieldCheck,
    ChevronRight,
    PlusCircle,
    MinusCircle,
    GitCompare
} from "lucide-react";

import "./Specifications.css";


function AllergenTags({ values = [], type = "" }) {
    if (!values.length) {
        return <span className="spec-muted">None</span>;
    }

    return (
        <div className="spec-tags">
            {values.map(value => (
                <span
                    key={value}
                    className={`spec-tag ${type}`}
                >
                    {type === "added" && "+ "}
                    {type === "removed" && "- "}
                    {value}
                </span>
            ))}
        </div>
    );
}


export default function Specifications({
    onAnalyze
}) {
    const [history, setHistory] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    async function loadHistory() {
        setLoading(true);
        setError("");

        try {
            const result = await invoke(
                "getSpecificationHistory",
                {
                    supplierId: "SUP-104",
                    ingredientId: "ING-104"
                }
            );

            if (!result.success) {
                throw new Error(
                    result.error ||
                    "Unable to load specifications."
                );
            }

            setHistory(result);

            setSelectedId(
                result.proposedRevisions?.[0]?.revisionId
                    || null
            );

        } catch (err) {
            setError(
                err.message || "Specification retrieval failed."
            );
        } finally {
            setLoading(false);
        }
    }


    useEffect(() => {
        loadHistory();
    }, []);


    const baseline = history?.currentSpecification;
    const revisions = history?.proposedRevisions || [];

    const selected = revisions.find(
        revision => revision.revisionId === selectedId
    );

    const metrics = [
        {
            label: "Current baseline",
            value: baseline?.version
                ? `v${baseline.version}`
                : null,
            icon: Database
        },
        {
            label: "Proposed revisions",
            value: history?.totalProposedRevisions,
            icon: FileStack
        },
        {
            label: "Active proposed revisions",
            value: history
                ? revisions.filter(item => item.active).length
                : null,
            icon: FileClock
        }
    ];


    return (
        <section className="specification-page">

            <div className="page-heading">

                <div>
                    <p className="eyebrow">
                        SUPPLIER DOCUMENT INTELLIGENCE
                    </p>

                    <h1>Specification registry</h1>

                    <p>
                        Track supplier declarations,
                        compare proposed revisions and
                        preserve specification traceability.
                    </p>
                </div>

                <button
                    className="primary-button"
                    onClick={loadHistory}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "spinning" : ""}
                    />

                    {loading ? "Loading..." : "Refresh history"}
                </button>

            </div>

            {error && (
                <div className="error-banner">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            <div className="spec-metrics">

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

                            <h2>{metric.value ?? "—"}</h2>
                        </article>
                    );
                })}

            </div>

            {history && (
                <>
                    <section className="panel">

                        <div className="supplier-card">

                            <div className="supplier-avatar">
                                <Factory size={27} />
                            </div>

                            <div>
                                <h3>{history.supplier.name}</h3>

                                <p>
                                    {history.ingredient.name}
                                    {" · "}
                                    {history.ingredient.id}
                                </p>
                            </div>

                        </div>

                        <div className="detail-row">
                            <span>Supplier ID</span>
                            <strong>{history.supplier.id}</strong>
                        </div>

                        <div className="detail-row">
                            <span>Dataset version</span>
                            <strong>{history.datasetVersion}</strong>
                        </div>

                    </section>

                    <SecureSpecificationRegistration
    supplierId={history.supplier.id}
    ingredientId={history.ingredient.id}
    baseline={baseline}
    onRegistered={loadHistory}
/>

<div className="spec-workspace">

                        <section className="panel">

                            <div className="panel-heading">
                                <div>
                                    <h2>Version history</h2>

                                    <p>
                                        Select a proposed revision
                                        to inspect its changes.
                                    </p>
                                </div>

                                <FileStack size={22} />
                            </div>

                            <div className="version-timeline">

                                {revisions.map(revision => (
                                    <motion.button
                                        whileHover={{ x: 3 }}
                                        key={revision.revisionId}
                                        className={
                                            selectedId === revision.revisionId
                                                ? "version-card selected"
                                                : "version-card"
                                        }
                                        onClick={() =>
                                            setSelectedId(
                                                revision.revisionId
                                            )
                                        }
                                    >

                                        <div className="version-header">
                                            <FileClock size={20} />

                                            <strong>
                                                Version {
                                                    revision.proposedVersion
                                                }
                                            </strong>

                                            <span className="pending-tag">
                                                PENDING QA
                                            </span>
                                        </div>

                                        <AllergenTags
                                            values={
                                                revision.proposedAllergens
                                            }
                                        />

                                        <div className="version-source">
                                            {revision.sourceReference}
                                        </div>

                                        <div className="version-date">
                                            {
                                                new Date(
                                                    revision.registeredAt
                                                ).toLocaleString("en-IN")
                                            }

                                            <ChevronRight size={16} />
                                        </div>

                                    </motion.button>
                                ))}

                                {!revisions.length && (
                                    <p className="spec-muted">
                                        No proposed revisions registered.
                                    </p>
                                )}

                                {baseline && (
                                    <div className="version-card baseline">

                                        <div className="version-header">
                                            <Database size={20} />

                                            <strong>
                                                Version {baseline.version}
                                            </strong>

                                            <span className="normal-tag">
                                                CURRENT BASELINE
                                            </span>
                                        </div>

                                        <AllergenTags
                                            values={baseline.allergens}
                                        />

                                        <div className="version-source">
                                            {baseline.sourceReference}
                                        </div>

                                    </div>
                                )}

                            </div>

                        </section>

                        <section className="panel">

                            <div className="panel-heading">
                                <div>
                                    <h2>Version comparison</h2>
                                    <p>Allergen declaration differences</p>
                                </div>

                                <GitCompare size={22} />
                            </div>

                            {selected ? (
                                <motion.div
                                    key={selected.revisionId}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >

                                    <div className="spec-comparison">

                                        <div>
                                            <span>
                                                Recorded baseline v{
                                                    selected.previousVersion
                                                }
                                            </span>

                                            <AllergenTags
                                                values={
                                                    selected.previousAllergens
                                                }
                                            />
                                        </div>

                                        <div>
                                            <span>
                                                Proposed v{
                                                    selected.proposedVersion
                                                }
                                            </span>

                                            <AllergenTags
                                                values={
                                                    selected.proposedAllergens
                                                }
                                            />
                                        </div>

                                    </div>

                                    <div className="spec-difference">
                                        <PlusCircle size={19} />

                                        <div>
                                            <strong>Added allergens</strong>

                                            <AllergenTags
                                                values={
                                                    selected.addedAllergens
                                                }
                                                type="added"
                                            />
                                        </div>
                                    </div>

                                    <div className="spec-difference">
                                        <MinusCircle size={19} />

                                        <div>
                                            <strong>Removed allergens</strong>

                                            <AllergenTags
                                                values={
                                                    selected.removedAllergens
                                                }
                                                type="removed"
                                            />
                                        </div>
                                    </div>

                                    {[
                                        [
                                            "Revision ID",
                                            selected.revisionId
                                        ],
                                        [
                                            "Source reference",
                                            selected.sourceReference
                                        ],
                                        [
                                            "Source verified",
                                            selected.sourceVerified
                                                ? "Yes"
                                                : "No"
                                        ],
                                        [
                                            "Active specification",
                                            selected.active ? "Yes" : "No"
                                        ],
                                        [
                                            "Food safety approval",
                                            selected.foodSafetyApproval
                                                ? "Yes"
                                                : "No"
                                        ]
                                    ].map(([label, value]) => (
                                        <div
                                            className="detail-row"
                                            key={label}
                                        >
                                            <span>{label}</span>
                                            <strong>{value}</strong>
                                        </div>
                                    ))}

                                    <button
                                        className="primary-button spec-analyze"
                                        onClick={() =>
                                            onAnalyze(
                                                selected.proposedAllergens
                                                    .join(", ") || "none"
                                            )
                                        }
                                    >
                                        Analyze this revision
                                        <ChevronRight size={17} />
                                    </button>

                                </motion.div>
                            ) : (
                                <div className="empty-state">
                                    Select a proposed revision.
                                </div>
                            )}

                        </section>

                    </div>

                    <div className="analysis-safety">
                        <ShieldCheck size={20} />

                        <div>
                            <strong>
                                Specification governance
                            </strong>

                            <p>
                                {history.safetyNotice}
                            </p>

                            <small>
                                This interface does not activate
                                proposed revisions or approve
                                supplier specifications.
                            </small>
                        </div>
                    </div>

                </>
            )}

        </section>
    );
}
