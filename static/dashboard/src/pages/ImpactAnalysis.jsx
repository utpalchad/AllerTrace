import SecureQACreation from "../components/SecureQACreation";

import { useState } from "react";
import { invoke } from "@forge/bridge";

import {
    Network,
    Package,
    AlertTriangle,
    ClipboardCheck,
    Play,
    ShieldCheck,
    X
} from "lucide-react";

import ImpactGraph from "../components/ImpactGraph";

import "./ImpactAnalysis.css";


export default function ImpactAnalysis({ initialAllergens = "milk, sesame" }) {
    const [allergens, setAllergens] =
        useState(initialAllergens);

    const [analysis, setAnalysis] = useState(null);
    const [selectedProduct, setSelectedProduct] =
        useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    async function runAnalysis(event) {
        event.preventDefault();

        setLoading(true);
        setError("");
        setAnalysis(null);
        setSelectedProduct(null);

        try {
            const result = await invoke(
                "analyzeSupplierChange",
                {
                    supplierId: "SUP-104",
                    ingredientId: "ING-104",
                    newAllergens: allergens.trim()
                }
            );

            if (!result.success) {
                throw new Error(
                    result.error || "Analysis failed."
                );
            }

            setAnalysis(result);

        } catch (err) {
            setError(err.message || "Analysis failed.");
        } finally {
            setLoading(false);
        }
    }


    const summary = analysis?.impactSummary;
    const comparison = analysis?.specificationComparison;

    const metrics = [
        {
            label: "Affected recipes",
            value: summary?.affectedRecipeCount,
            icon: Network
        },
        {
            label: "Affected products",
            value: summary?.affectedProductCount,
            icon: Package
        },
        {
            label: "Label reviews",
            value: summary?.productsRequiringLabelReview,
            icon: AlertTriangle
        },
        {
            label: "Required QA actions",
            value: summary?.openQAActionCount,
            icon: ClipboardCheck
        }
    ];


    return (
        <section className="impact-page">

            <div className="page-heading">
                <div>
                    <p className="eyebrow">
                        SUPPLY CHAIN INTELLIGENCE
                    </p>

                    <h1>Allergen impact analysis</h1>

                    <p>
                        Trace proposed supplier specification
                        changes through recipes, products
                        and packaging labels.
                    </p>
                </div>
            </div>

            <form
                className="panel analysis-form"
                onSubmit={runAnalysis}
            >
                <div className="panel-heading">
                    <div>
                        <h2>Supplier change configuration</h2>
                        <p>
                            Analyze a proposed allergen declaration.
                        </p>
                    </div>
                </div>

                <div className="analysis-fields">

                    <label>
                        Supplier
                        <input
                            value="Northstar Seasonings Ltd."
                            readOnly
                        />
                    </label>

                    <label>
                        Ingredient
                        <input
                            value="Mediterranean Seasoning Blend"
                            readOnly
                        />
                    </label>

                    <label>
                        Proposed allergen declaration
                        <input
                            value={allergens}
                            onChange={event =>
                                setAllergens(event.target.value)
                            }
                            placeholder="milk, sesame"
                            required
                            disabled={loading}
                        />
                    </label>

                </div>

                <p className="input-hint">
                    Separate allergens with commas.
                    Enter "none" for a proposed empty declaration.
                </p>

                <div className="scenario-presets">
                    {[
                        "milk",
                        "milk, sesame",
                        "milk, peanuts",
                        "milk, sesame, peanuts",
                        "none"
                    ].map(value => (
                        <button
                            type="button"
                            key={value}
                            disabled={loading}
                            className={
                                allergens === value
                                    ? "preset selected"
                                    : "preset"
                            }
                            onClick={() => setAllergens(value)}
                        >
                            {value}
                        </button>
                    ))}
                </div>

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading || !allergens.trim()}
                >
                    <Play size={16} />

                    {loading
                        ? "Analyzing dependencies..."
                        : "Run impact analysis"}
                </button>

            </form>

            {error && (
                <div className="error-banner">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            {analysis && (
                <>
                    <SecureQACreation
    key={JSON.stringify([
        analysis.generatedAt,
        analysis.supplier.id,
        analysis.ingredient.id,
        comparison.proposedAllergens
    ])}
    supplierId={analysis.supplier.id}
    ingredientId={analysis.ingredient.id}
    newAllergens={
        comparison.proposedAllergens.join(", ") || "none"
    }
/>

<div className="metrics-grid impact-metrics">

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

                                    <h2>{metric.value ?? "â€”"}</h2>
                                </article>
                            );
                        })}

                    </div>

                    <section className="panel impact-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Specification comparison</h2>
                                <p>
                                    Current baseline versus proposed declaration
                                </p>
                            </div>
                        </div>

                        <div className="comparison-grid">

                            <div className="comparison-card">
                                <span>
                                    Current v{comparison.previousVersion}
                                </span>

                                <strong>
                                    {comparison.previousAllergens.join(", ")
                                        || "None declared"}
                                </strong>
                            </div>

                            <div className="comparison-card">
                                <span>Proposed declaration</span>

                                <strong>
                                    {comparison.proposedAllergens.join(", ")
                                        || "None declared"}
                                </strong>
                            </div>

                            <div className="comparison-card addition">
                                <span>Added allergens</span>

                                <strong>
                                    {comparison.addedAllergens.join(", ")
                                        || "None"}
                                </strong>
                            </div>

                            <div className="comparison-card removal">
                                <span>Removed allergens</span>

                                <strong>
                                    {comparison.removedAllergens.join(", ")
                                        || "None"}
                                </strong>
                            </div>

                        </div>

                    </section>

                    <section className="panel impact-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Allergen propagation graph</h2>

                                <p>
                                    Supplier â†’ Ingredient â†’ Recipe â†’ Product
                                </p>
                            </div>

                            <Network size={22} />
                        </div>

                        <ImpactGraph
                            analysis={analysis}
                            onProductSelect={setSelectedProduct}
selectedProductId={selectedProduct?.productId}
                        />

                        <div className="graph-legend">
                            <span>
                                <i className="legend-review" />
                                Label review required
                            </span>

                            <span>
                                <i className="legend-normal" />
                                No mismatch detected
                            </span>

                            <span>
                                Click a product to inspect evidence.
                            </span>
                        </div>

                    </section>

                    {selectedProduct && (
                        <section className="panel impact-section">

                            <div className="panel-heading">
                                <div>
                                    <h2>
                                        {selectedProduct.productName}
                                    </h2>

                                    <p>Product evidence chain</p>
                                </div>

                                <button
                                    className="icon-button"
                                    aria-label="Close evidence"
                                    onClick={() =>
                                        setSelectedProduct(null)
                                    }
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {[
                                [
                                    "Product ID",
                                    selectedProduct.productId
                                ],
                                [
                                    "Recipe",
                                    selectedProduct.recipeId
                                ],
                                [
                                    "Supplier specification",
                                    selectedProduct.evidence
                                        ?.supplierSpecification
                                ],
                                [
                                    "Label reference",
                                    selectedProduct.labelVersion
                                ],
                                [
                                    "Existing label allergens",
                                    selectedProduct.existingLabelAllergens
                                        .join(", ") || "None"
                                ],
                                [
                                    "Missing new allergens",
                                    selectedProduct.missingNewAllergens
                                        .join(", ") || "None"
                                ],
                                [
                                    "Removed allergens still declared",
                                    selectedProduct.removedAllergensStillOnLabel
                                        .join(", ") || "None"
                                ],
                                [
                                    "Review status",
                                    selectedProduct.labelReviewStatus
                                        .replaceAll("_", " ")
                                ]
                            ].map(([label, value]) => (
                                <div
                                    className="detail-row"
                                    key={label}
                                >
                                    <span>{label}</span>
                                    <strong>{value || "â€”"}</strong>
                                </div>
                            ))}

                        </section>
                    )}

                    <section className="panel impact-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Affected product portfolio</h2>
                                <p>
                                    Product-level allergen declaration review
                                </p>
                            </div>
                        </div>

                        <div className="table-scroll">
                            <table className="impact-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Label</th>
                                        <th>Missing allergens</th>
                                        <th>Review status</th>
                                        <th>Evidence</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {analysis.affectedProducts.map(
                                        product => (
                                            <tr key={product.productId}>
                                                <td>
                                                    <strong>
                                                        {product.productName}
                                                    </strong>

                                                    <small>
                                                        {product.productId}
                                                    </small>
                                                </td>

                                                <td>
                                                    {product.labelVersion}
                                                </td>

                                                <td>
                                                    {product.missingNewAllergens
                                                        .join(", ") || "None"}
                                                </td>

                                                <td>
                                                    <span className={
                                                        product.labelReviewRequired
                                                            ? "review-tag"
                                                            : "normal-tag"
                                                    }>
                                                        {product.labelReviewRequired
                                                            ? "Review required"
                                                            : "No mismatch"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        className="text-button"
                                                        onClick={() =>
                                                            setSelectedProduct(product)
                                                        }
                                                    >
                                                        Inspect
                                                    </button>
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </section>

                    <section className="panel impact-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Required QA actions</h2>
                                <p>Proposed review tasks</p>
                            </div>
                        </div>

                        {analysis.requiredQAActions.length
                            ? analysis.requiredQAActions.map(action => (
                                <div
                                    className="qa-action"
                                    key={action.actionId}
                                >
                                    <ClipboardCheck size={20} />

                                    <div>
                                        <strong>
                                            {action.description}
                                        </strong>

                                        <small>
                                            {action.actionId}
                                        </small>
                                    </div>

                                    <span className="review-tag">
                                        REVIEW
                                    </span>
                                </div>
                            ))
                            : <p>No declaration-change actions required.</p>
                        }

                    </section>

                    <div className="analysis-safety">
                        <ShieldCheck size={20} />

                        <div>
                            <strong>
                                Human verification required
                            </strong>

                            <p>{analysis.safetyNotice}</p>

                            <small>
                                Audit event: {
                                    analysis.audit?.recorded
                                        ? analysis.audit.eventId
                                        : "Not recorded"
                                }
                            </small>
                        </div>
                    </div>

                </>
            )}

        </section>
    );
}

