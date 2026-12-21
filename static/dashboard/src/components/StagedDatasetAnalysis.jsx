import { useState, useRef } from "react";
import { invoke } from "@forge/bridge";

import {
    Database,
    Search,
    ShieldCheck,
    AlertTriangle,
    Network,
    FlaskConical,
    ClipboardList
} from "lucide-react";

import {
    downloadAssessmentReport,
    downloadAssessmentJSON
} from "../utils/assessment-report";

import "./StagedDatasetAnalysis.css";

export default function StagedDatasetAnalysis() {
    const [datasetId, setDatasetId] = useState("");
    const [record, setRecord] = useState(null);
    const [supplierId, setSupplierId] = useState("");
    const [ingredientId, setIngredientId] = useState("");
    const [newAllergens, setNewAllergens] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const inFlight = useRef(false);

    const ingredients = (
        record?.dataset?.ingredients || []
    ).filter(item => item.supplierId === supplierId);

    const selectedIngredient = ingredients.find(
        item => item.id === ingredientId
    );

    async function loadDataset() {
        if (inFlight.current) return;

        inFlight.current = true;
        setBusy(true);
        setError("");
        setResult(null);
        setRecord(null);
        setSupplierId("");
        setIngredientId("");
        setNewAllergens("");

        try {
            const response = await invoke(
                "inspectStagedDataset",
                {
                    datasetId: datasetId.trim()
                }
            );

            if (response?.success !== true) {
                setError(
                    response?.status || "Dataset could not be loaded."
                );
                return;
            }

            setRecord(response);

        } catch {
            setError("Unable to retrieve the staged dataset.");
        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    async function analyze() {
        if (
            inFlight.current ||
            !record ||
            !supplierId ||
            !ingredientId ||
            !newAllergens.trim()
        ) return;

        inFlight.current = true;
        setBusy(true);
        setError("");
        setResult(null);

        try {
            const response = await invoke(
                "analyzeStagedDataset",
                {
                    datasetId: record.datasetId,
                    supplierId,
                    ingredientId,
                    newAllergens
                }
            );

            if (response?.success !== true) {
                setError(
                    response?.message ||
                    response?.status ||
                    "Analysis failed."
                );
                return;
            }

            setResult(response);

        } catch {
            setError("Unable to analyze the supplier change.");
        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    return (
        <section className="panel staged-sandbox">

            <div className="panel-heading">
                <div>
                    <p className="eyebrow">
                        MANUFACTURING INTELLIGENCE
                    </p>

                    <h2>Dataset Sandbox</h2>

                    <p>
                        Analyze supplier specification changes
                        using your imported manufacturing records.
                    </p>
                </div>

                <FlaskConical size={26} />
            </div>

            <div className="sandbox-notice">
                <ShieldCheck size={22} />
                <div>
                    <strong>Isolated, read-only analysis</strong>
                    <p>
                        No active records, Jira tasks or supplier
                        specifications will be modified.
                    </p>
                </div>
            </div>

            <label className="sandbox-label">
                Saved dataset identifier
            </label>

            <div className="sandbox-load-row">
                <input
                    value={datasetId}
                    disabled={busy}
                    placeholder="Paste your saved dataset identifier"
                    onChange={event => {
                        setDatasetId(event.target.value);
                        setRecord(null);
                        setResult(null);
                        setError("");
                    }}
                />

                <button
                    className="primary-button"
                    disabled={
                        busy ||
                        !/^[a-f0-9]{64}$/.test(datasetId.trim())
                    }
                    onClick={loadDataset}
                >
                    <Search size={17} />
                    Load dataset
                </button>
            </div>

            {error && !record && (
                <div className="error-banner" role="alert">
                    {error}
                </div>
            )}

            {record && (
                <>
                    <div className="sandbox-loaded">
                        <Database size={22} />

                        <div>
                            <strong>Manufacturing dataset loaded</strong>
                            <p>{record.dataMode}</p>
                        </div>
                    </div>

                    <div className="sandbox-metrics">
                        {Object.entries(record.dataset).map(
                            ([key, values]) => (
                                <article key={key}>
                                    <span>{key}</span>
                                    <strong>{values.length}</strong>
                                </article>
                            )
                        )}
                    </div>

                    <div className="sandbox-form">

                        <label>
                            Supplier

                            <select
                                value={supplierId}
                                disabled={busy}
                                onChange={event => {
                                    setSupplierId(event.target.value);
                                    setIngredientId("");
                                    setNewAllergens("");
                                    setResult(null);
                                    setError("");
                                }}
                            >
                                <option value="">
                                    Select supplier
                                </option>

                                {record.dataset.suppliers.map(
                                    supplier => (
                                        <option
                                            key={supplier.id}
                                            value={supplier.id}
                                        >
                                            {supplier.name} ({supplier.id})
                                        </option>
                                    )
                                )}
                            </select>
                        </label>

                        <label>
                            Ingredient

                            <select
                                value={ingredientId}
                                disabled={busy || !supplierId}
                                onChange={event => {
                                    const id = event.target.value;

                                    const item = ingredients.find(
                                        ingredient => ingredient.id === id
                                    );

                                    setIngredientId(id);

                                    setNewAllergens(
                                        item?.currentAllergens.join(", ") ||
                                        (item ? "none" : "")
                                    );

                                    setResult(null);
                                    setError("");
                                }}
                            >
                                <option value="">
                                    Select ingredient
                                </option>

                                {ingredients.map(ingredient => (
                                    <option
                                        key={ingredient.id}
                                        value={ingredient.id}
                                    >
                                        {ingredient.name} ({ingredient.id})
                                    </option>
                                ))}
                            </select>
                        </label>

                        {selectedIngredient && (
                            <div className="sandbox-baseline">
                                <strong>Current specification</strong>

                                <p>
                                    Version:{" "}
                                    {selectedIngredient.currentSpecVersion}
                                </p>

                                <p>
                                    Allergens:{" "}
                                    {selectedIngredient.currentAllergens
                                        .join(", ") || "None"}
                                </p>

                                <p>
                                    Evidence:{" "}
                                    {selectedIngredient.sourceReference}
                                </p>
                            </div>
                        )}

                        <label>
                            Proposed allergen declaration

                            <input
                                value={newAllergens}
                                disabled={busy || !ingredientId}
                                maxLength={500}
                                placeholder="milk, sesame"
                                onChange={event => {
                                    setNewAllergens(event.target.value);
                                    setResult(null);
                                    setError("");
                                }}
                            />

                            <small>
                                Separate allergens with commas.
                                Use none for an empty declaration.
                            </small>
                        </label>

                        <button
                            className="primary-button"
                            disabled={
                                busy ||
                                !supplierId ||
                                !ingredientId ||
                                !newAllergens.trim()
                            }
                            onClick={analyze}
                        >
                            <Network size={18} />

                            {busy
                                ? "Processing..."
                                : "Analyze supplier change"}
                        </button>

                        {error && (
                            <div
                                className="sandbox-analysis-error"
                                role="alert"
                            >
                                <AlertTriangle size={20} />
                                <div>
                                    <strong>Analysis could not be completed</strong>
                                    <p>{error}</p>
                                    <small>
                                        Use comma-separated allergens,
                                        or enter none.
                                    </small>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}

            {result && (
                <div className="sandbox-results">

                    <div className="sandbox-assessment-header">
                        <div>
                            <p className="eyebrow">
                                SUPPLIER CHANGE INTELLIGENCE
                            </p>
                            <h2>Manufacturing impact assessment</h2>
                            <p>
                                {selectedIngredient?.name} | Isolated dataset
                            </p>
                        </div>

                        <span className={
                            result.status === "NO_DECLARATION_CHANGE_DETECTED"
                                ? "sandbox-status sandbox-status-clear"
                                : "sandbox-status sandbox-status-review"
                        }>
                            {result.status === "NO_DECLARATION_CHANGE_DETECTED"
                                ? "No declaration change"
                                : "Human QA review required"}
                        </span>
                    </div>

                    <p className="sandbox-status-code">{result.status}</p>

                    <div className="sandbox-export-panel">
                        <div>
                            <strong>Export assessment evidence</strong>
                            <p>
                                Share this assessment with your QA team.
                                Reports are generated from the current
                                isolated analysis.
                            </p>
                        </div>

                        <div className="sandbox-export-buttons">
                            <button
                                type="button"
                                className="sandbox-export-primary"
                                onClick={() =>
                                    downloadAssessmentReport(
                                        result,
                                        record.dataset.products.length
                                    )
                                }
                            >
                                <ClipboardList size={18} />
                                Download assessment report
                            </button>

                            <button
                                type="button"
                                className="sandbox-export-secondary"
                                onClick={() =>
                                    downloadAssessmentJSON(result)
                                }
                            >
                                <Database size={18} />
                                Export JSON evidence
                            </button>
                        </div>

                        <small>
                            Open the HTML report in your browser and
                            use Print to save it as PDF.
                            Exported reports do not authorize product release.
                        </small>
                    </div>

                    <div className="sandbox-metrics">
                        {[
                            [
                                "Affected recipes",
                                result.impactSummary.affectedRecipeCount
                            ],
                            [
                                "Affected products",
                                result.impactSummary.affectedProductCount
                            ],
                            [
                                "Label reviews",
                                result.impactSummary.productsRequiringLabelReview
                            ],
                            [
                                "Proposed QA actions",
                                result.impactSummary.proposedQAActionCount
                            ],
                            [
                                "Unaffected products",
                                record.dataset.products.length -
                                    result.impactSummary.affectedProductCount
                            ],
                            [
                                "Products retaining allergens",
                                result.affectedProducts.filter(
                                    product =>
                                        product.retainedAllergensFromOtherIngredients
                                            ?.length > 0
                                ).length
                            ]
                        ].map(([label, value]) => (
                            <article key={label}>
                                <span>{label}</span>
                                <strong>{value}</strong>
                            </article>
                        ))}
                    </div>

                    <div className="sandbox-comparison">
                        <article>
                            <span>Added allergens</span>
                            <strong>
                                {result.specificationComparison
                                    .addedAllergens.join(", ") || "None"}
                            </strong>
                        </article>

                        <article>
                            <span>Removed allergens</span>
                            <strong>
                                {result.specificationComparison
                                    .removedAllergens.join(", ") || "None"}
                            </strong>
                        </article>
                    </div>

                    <h3>Affected products and evidence</h3>

                    {result.affectedProducts.map(product => (
                        <article
                            className={
                                product.labelReviewRequired
                                    ? "sandbox-product sandbox-product-review"
                                    : "sandbox-product sandbox-product-clear"
                            }
                            key={product.productId}
                        >
                            <div className="sandbox-product-heading">
                                <div>
                                    <strong>{product.productName}</strong>
                                    <p>{product.productId}</p>
                                </div>

                                <span className={
                                    product.labelReviewRequired
                                        ? "sandbox-review"
                                        : "sandbox-clear"
                                }>
                                    {product.labelReviewRequired
                                        ? "Review required"
                                        : "No change-related mismatch detected"}
                                </span>
                            </div>

                            <div className="sandbox-evidence">
                                <span>
                                    {result.supplier.id}
                                </span>
                                <span>â†’</span>
                                <span>
                                    {result.ingredient.id}
                                </span>
                                <span>â†’</span>
                                <span>{product.recipeId}</span>
                                <span>â†’</span>
                                <span>{product.productId}</span>
                                <span>â†’</span>
                                <span>{product.labelVersion}</span>
                            </div>

                            <p>
                                Source:{" "}
                                {product.evidence.supplierSpecification}
                            </p>

                            <p>
                                Missing new allergens:{" "}
                                {product.missingNewAllergens
                                    .join(", ") || "None"}
                            </p>

                            <p>
                                Supplier-removed allergens still on label:{" "}
                                {product.removedAllergensStillOnLabel
                                    .join(", ") || "None"}
                            </p>

                            {product.retainedAllergensFromOtherIngredients
                                ?.map(item => (
                                    <div
                                        className="sandbox-retained"
                                        key={item.allergen}
                                    >
                                        <AlertTriangle size={20} />

                                        <div>
                                            <strong>
                                                {item.allergen} remains
                                                through another ingredient
                                            </strong>

                                            <p className="sandbox-retained-warning">
                                                Do not remove this allergen
                                                from the label based on this
                                                supplier change alone.
                                            </p>

                                            {item.sources.map(source => (
                                                <p key={source.ingredientId}>
                                                    {source.ingredientName}
                                                    {" ("}
                                                    {source.ingredientId}
                                                    {") - "}
                                                    {source.sourceReference}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                        </article>
                    ))}

                    <h3>Proposed QA actions</h3>

                    {result.requiredQAActions.map(action => (
                        <div
                            className="sandbox-action"
                            key={action.actionId}
                        >
                            <ClipboardList size={20} />

                            <div>
                                <strong>{action.description}</strong>
                                <p>{action.actionId} | PROPOSED</p>
                            </div>
                        </div>
                    ))}

                    {!result.requiredQAActions.length && (
                        <p>No change-related QA actions proposed.</p>
                    )}

                    <div className="sandbox-notice">
                        <ShieldCheck size={22} />
                        <p>{result.safetyNotice}</p>
                    </div>
                </div>
            )}
        </section>
    );
}
