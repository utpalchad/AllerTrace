
import { useState } from "react";
import { invoke } from "@forge/bridge";
import { motion } from "framer-motion";

import {
    FlaskConical,
    Plus,
    X,
    Play,
    RotateCcw,
    AlertTriangle,
    ClipboardCheck,
    Layers3,
    ShieldCheck,
    ArrowUpRight,
    BarChart3
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

import "./Simulation.css";


const DEFAULT_SCENARIOS = [
    "milk",
    "milk, sesame",
    "milk, peanuts",
    "milk, sesame, peanuts",
    "none"
];


export default function Simulation({ onAnalyze }) {

    const [scenarios, setScenarios] = useState(
        DEFAULT_SCENARIOS.map((value, index) => ({
            id: index + 1,
            value
        }))
    );

    const [nextId, setNextId] = useState(6);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    function updateScenario(id, value) {
        setScenarios(previous =>
            previous.map(item =>
                item.id === id
                    ? { ...item, value }
                    : item
            )
        );
    }


    function addScenario() {
        if (scenarios.length >= 10) return;

        setScenarios(previous => [
            ...previous,
            { id: nextId, value: "" }
        ]);

        setNextId(previous => previous + 1);
    }


    function removeScenario(id) {
        if (scenarios.length <= 2) return;

        setScenarios(previous =>
            previous.filter(item => item.id !== id)
        );
    }


    function resetScenarios() {
        setScenarios(
            DEFAULT_SCENARIOS.map((value, index) => ({
                id: index + 1,
                value
            }))
        );

        setNextId(6);
        setResult(null);
        setError("");
    }


    async function runSimulation(event) {
        event.preventDefault();

        setError("");
        setResult(null);

        const declarations = scenarios.map(
            item => item.value.trim()
        );

        if (declarations.some(value => !value)) {
            setError("Every scenario requires a declaration.");
            return;
        }

        if (declarations.some(value => value.includes(";"))) {
            setError(
                "Enter one declaration per scenario. " +
                "Do not include semicolons."
            );
            return;
        }

        setLoading(true);

        try {
            const response = await invoke(
                "simulateAllergenChange",
                {
                    supplierId: "SUP-104",
                    ingredientId: "ING-104",
                    scenarios: declarations.join("; ")
                }
            );

            if (!response.success) {
                throw new Error(
                    response.error || "Simulation failed."
                );
            }

            setResult({
                response,
                declarations
            });

        } catch (err) {
            setError(err.message || "Simulation failed.");
        } finally {
            setLoading(false);
        }
    }


    const response = result?.response;

    // Support common response collection names.
    const rawRows =
        response?.scenarios ??
        response?.results ??
        response?.scenarioResults ??
        [];

    const rows = Array.isArray(rawRows)
        ? rawRows.map((item, index) => {

            const comparison =
                item.specificationComparison ??
                item.analysis?.specificationComparison ??
                {};

            const summary =
                item.impactSummary ??
                item.analysis?.impactSummary ??
                {};

            const declaration =
                comparison.proposedAllergens ??
                item.proposedAllergens;

            const declarationText =
                Array.isArray(declaration)
                    ? declaration.join(", ") || "none"
                    : result?.declarations[index] || "";

            return {
                id: index + 1,

                name: `Scenario ${index + 1}`,

                declaration: declarationText,

                added: comparison.addedAllergens ??
                    item.addedAllergens ?? [],

                removed: comparison.removedAllergens ??
                    item.removedAllergens ?? [],

                products: summary.affectedProductCount ??
                    item.affectedProductCount ?? null,

                reviews:
                    summary.productsRequiringLabelReview ??
                    item.productsRequiringLabelReview ??
                    item.labelReviewsRequired ??
                    null,

                tasks:
                    item.estimatedQATasks ??
                    summary.openQAActionCount ??
                    null
            };
        })
        : [];


    const validMetrics =
        rows.length > 0 &&
        rows.every(item =>
            Number.isFinite(item.reviews) &&
            Number.isFinite(item.tasks)
        );

    const maxReviews = validMetrics
        ? Math.max(...rows.map(item => item.reviews))
        : null;

    const maxTasks = validMetrics
        ? Math.max(...rows.map(item => item.tasks))
        : null;

    const ranked = validMetrics
        ? [...rows].sort((a, b) =>
            a.tasks - b.tasks ||
            a.reviews - b.reviews
        )
        : rows;


    return (
        <section className="simulation-page">

            <div className="page-heading">
                <div>
                    <p className="eyebrow">
                        PREDICTIVE SCENARIO INTELLIGENCE
                    </p>

                    <h1>What-if simulator</h1>

                    <p>
                        Compare hypothetical supplier changes
                        before modifying active specifications.
                    </p>
                </div>
            </div>


            <form
                className="panel simulator-form"
                onSubmit={runSimulation}
            >

                <div className="panel-heading">
                    <div>
                        <h2>Scenario configuration</h2>

                        <p>
                            Northstar Seasonings Ltd. /
                            Mediterranean Seasoning Blend
                        </p>
                    </div>

                    <FlaskConical size={23} />
                </div>


                <div className="scenario-list">

                    {scenarios.map((scenario, index) => (
                        <motion.div
                            key={scenario.id}
                            className="scenario-row"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                        >

                            <span className="scenario-number">
                                {String(index + 1).padStart(2, "0")}
                            </span>

                            <input
                                aria-label={`Scenario ${index + 1}`}
                                value={scenario.value}
                                placeholder="e.g. milk, soy"
                                onChange={event =>
                                    updateScenario(
                                        scenario.id,
                                        event.target.value
                                    )
                                }
                                disabled={loading}
                                required
                            />

                            <button
                                type="button"
                                className="scenario-remove"
                                disabled={
                                    loading ||
                                    scenarios.length <= 2
                                }
                                onClick={() =>
                                    removeScenario(scenario.id)
                                }
                                aria-label={
                                    `Remove scenario ${index + 1}`
                                }
                            >
                                <X size={18} />
                            </button>

                        </motion.div>
                    ))}

                </div>

                <p className="input-hint">
                    Compare between 2 and 10 scenarios.
                    Separate allergens with commas.
                    Use "none" for an empty declaration.
                </p>

                <div className="simulation-actions">

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={addScenario}
                        disabled={
                            loading || scenarios.length >= 10
                        }
                    >
                        <Plus size={16} />
                        Add scenario
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={resetScenarios}
                        disabled={loading}
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={loading}
                    >
                        <Play size={16} />

                        {loading
                            ? "Simulating scenarios..."
                            : "Run simulation"}
                    </button>

                </div>

            </form>


            {error && (
                <div className="error-banner">
                    <AlertTriangle size={19} />
                    {error}
                </div>
            )}


            {result && !validMetrics && (
                <section className="panel simulation-section">

                    <div className="warning-banner">
                        <AlertTriangle size={18} />
                        Simulation completed, but its response
                        requires field mapping before charting.
                    </div>

                    <details>
                        <summary>Inspect backend response</summary>

                        <pre className="simulation-json">
                            {JSON.stringify(response, null, 2)}
                        </pre>
                    </details>

                </section>
            )}


            {result && validMetrics && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >

                    <div className="simulation-metrics">

                        {[
                            [
                                "Scenarios evaluated",
                                rows.length,
                                Layers3
                            ],
                            [
                                "Maximum label reviews",
                                maxReviews,
                                AlertTriangle
                            ],
                            [
                                "Maximum QA tasks",
                                maxTasks,
                                ClipboardCheck
                            ]
                        ].map(([label, value, Icon]) => (
                            <article
                                className="metric-card"
                                key={label}
                            >
                                <div className="metric-top">
                                    {label}

                                    <div className="metric-icon">
                                        <Icon size={19} />
                                    </div>
                                </div>

                                <h2>{value}</h2>
                            </article>
                        ))}

                    </div>


                    <section className="panel simulation-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Comparative QA workload</h2>

                                <p>
                                    Estimated label review and
                                    quality assurance requirements.
                                </p>
                            </div>

                            <BarChart3 size={22} />
                        </div>

                        <div className="simulation-chart">

                            <ResponsiveContainer
                                width="100%"
                                height="100%"
                            >
                                <BarChart
                                    data={rows}
                                    margin={{
                                        top: 15,
                                        right: 15,
                                        bottom: 15,
                                        left: -15
                                    }}
                                >

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="#e2e8f0"
                                    />

                                    <XAxis
                                        dataKey="name"
                                        tick={{
                                            fontSize: 11,
                                            fill: "#64748b"
                                        }}
                                        axisLine={false}
                                        tickLine={false}
                                    />

                                    <YAxis
                                        allowDecimals={false}
                                        tick={{
                                            fontSize: 11,
                                            fill: "#64748b"
                                        }}
                                        axisLine={false}
                                        tickLine={false}
                                    />

                                    <Tooltip
                                        labelFormatter={(label, payload) =>
                                            payload?.[0]?.payload
                                                ?.declaration || label
                                        }
                                        contentStyle={{
                                            borderRadius: 10,
                                            border: "1px solid #e2e8f0",
                                            fontSize: 12
                                        }}
                                    />

                                    <Legend
                                        wrapperStyle={{
                                            fontSize: 12
                                        }}
                                    />

                                    <Bar
                                        dataKey="reviews"
                                        name="Label reviews"
                                        fill="#d97706"
                                        radius={[5, 5, 0, 0]}
                                        maxBarSize={45}
                                    />

                                    <Bar
                                        dataKey="tasks"
                                        name="QA tasks"
                                        fill="#0f766e"
                                        radius={[5, 5, 0, 0]}
                                        maxBarSize={45}
                                    />

                                </BarChart>
                            </ResponsiveContainer>

                        </div>

                    </section>


                    <section className="panel simulation-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Scenario comparison matrix</h2>

                                <p>
                                    Sorted by estimated QA workload,
                                    not food safety or supplier suitability.
                                </p>
                            </div>
                        </div>

                        <div className="table-scroll">

                            <table className="impact-table">
                                <thead>
                                    <tr>
                                        <th>Scenario</th>
                                        <th>Declaration</th>
                                        <th>Added</th>
                                        <th>Removed</th>
                                        <th>Label reviews</th>
                                        <th>QA tasks</th>
                                        <th>Explore</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {ranked.map(item => (
                                        <tr key={item.id}>

                                            <td>
                                                <strong>
                                                    {item.name}
                                                </strong>
                                            </td>

                                            <td>
                                                {item.declaration}
                                            </td>

                                            <td>
                                                {item.added.join(", ")
                                                    || "None"}
                                            </td>

                                            <td>
                                                {item.removed.join(", ")
                                                    || "None"}
                                            </td>

                                            <td>{item.reviews}</td>

                                            <td>
                                                <span className={
                                                    item.tasks > 0
                                                        ? "review-tag"
                                                        : "normal-tag"
                                                }>
                                                    {item.tasks}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="text-button"
                                                    onClick={() =>
                                                        onAnalyze(
                                                            item.declaration
                                                        )
                                                    }
                                                >
                                                    Analyze
                                                    <ArrowUpRight size={14} />
                                                </button>
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                        </div>

                    </section>


                    <section className="panel simulation-section">

                        <div className="panel-heading">
                            <div>
                                <h2>Simulation integrity</h2>

                                <p>
                                    Operational side-effect verification
                                </p>
                            </div>

                            <ShieldCheck size={22} />
                        </div>

                        <div className="detail-row">
                            <span>Jira issues created</span>

                            <strong>
                                {response.jiraIssuesCreated ??
                                    "Not reported"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Supplier records modified</span>

                            <strong>
                                {response.supplierRecordsModified === false
                                    ? "No"
                                    : response.supplierRecordsModified === true
                                        ? "Yes"
                                        : "Not reported"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Audit event recorded</span>

                            <strong>
                                {response.audit?.recorded
                                    ? "Yes"
                                    : "Not recorded"}
                            </strong>
                        </div>

                        <div className="detail-row">
                            <span>Dataset version</span>

                            <strong>
                                {response.datasetVersion ??
                                    "Not reported"}
                            </strong>
                        </div>

                    </section>


                    <div className="analysis-safety">
                        <ShieldCheck size={20} />

                        <div>
                            <strong>
                                Hypothetical analysis only
                            </strong>

                            <p>
                                {response.safetyNotice ||
                                    "QA workload does not measure food safety."}
                            </p>

                            <small>
                                No scenario constitutes food safety
                                approval or product release authorization.
                            </small>
                        </div>
                    </div>

                </motion.div>
            )}

        </section>
    );
}
