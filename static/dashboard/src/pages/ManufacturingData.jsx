import StagedDatasetAnalysis from "../components/StagedDatasetAnalysis";
import { useEffect, useState } from "react";
import { invoke } from "@forge/bridge";

import {
    Database,
    Factory,
    Layers3,
    Network,
    Package,
    ShieldCheck,
    AlertTriangle,
    RefreshCw,
    Search
} from "lucide-react";

import ManufacturingImport from "../components/ManufacturingImport";
import "./ManufacturingData.css";

const COLLECTIONS = [
    { id: "suppliers", label: "Suppliers", icon: Factory },
    { id: "ingredients", label: "Ingredients", icon: Layers3 },
    { id: "recipes", label: "Recipes", icon: Network },
    { id: "products", label: "Products", icon: Package }
];

const COLUMNS = {
    suppliers: ["id", "name"],
    ingredients: [
        "id", "name", "supplierId",
        "currentSpecVersion", "currentAllergens",
        "sourceReference"
    ],
    recipes: ["id", "name", "ingredientIds"],
    products: [
        "id", "name", "recipeId",
        "labelVersion", "declaredAllergens"
    ]
};

function displayValue(value) {
    if (Array.isArray(value)) {
        return value.length ? value.join(", ") : "None";
    }

    return value ?? "Unavailable";
}

function columnLabel(value) {
    return value
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, char => char.toUpperCase());
}

export default function ManufacturingData() {
    const [record, setRecord] = useState(null);
    const [integrity, setIntegrity] = useState(null);
    const [active, setActive] = useState("suppliers");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true);
        setError("");
        setRecord(null);
        setIntegrity(null);

        try {
            const [data, validation] = await Promise.all([
                invoke("getManufacturingDataset"),
                invoke("validateManufacturingData")
            ]);

            if (!data.success) {
                throw new Error(
                    data.status || "Unable to load manufacturing data."
                );
            }

            setRecord(data);
            setIntegrity(validation);

        } catch (err) {
            setError(err.message || "Unable to load records.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const records = record?.dataset?.[active] || [];

    const filtered = records.filter(item =>
        JSON.stringify(item)
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const verified =
        integrity?.datasetVersion === record?.datasetVersion &&
        ["DATASET_VALID", "DATASET_INVALID"]
            .includes(integrity?.status);

    return (
        <div className="manufacturing-page">
            <section className="page-heading">
                <div>
                    <p className="eyebrow">
                        MANUFACTURING INTELLIGENCE
                    </p>
                    <h1>Manufacturing Data</h1>
                    <p>
                        Explore manufacturing records and
                        verify dependency integrity.
                    </p>
                </div>

                <button
                    className="primary-button"
                    onClick={load}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh records
                </button>
            </section>

            {loading && <p role="status">Loading records...</p>}

            {error && (
                <div className="error-banner" role="alert">
                    {error}
                </div>
            )}

            {record && (
                <>
                    <div className="manufacturing-meta">
                        <Database size={18} />
                        Dataset v{record.datasetVersion}
                        <span>{record.dataMode}</span>
                    </div>

                    <div className="metrics-grid">
                        {COLLECTIONS.map(item => (
                            <article
                                className="metric-card"
                                key={item.id}
                            >
                                <div className="metric-top">
                                    <span>{item.label}</span>
                                    <item.icon size={20} />
                                </div>
                                <h2>
                                    {record.dataset[item.id].length}
                                </h2>
                                <p>Registered records</p>
                            </article>
                        ))}
                    </div>

                    <section className="panel">
                        <div className="panel-heading">
                            <div>
                                <h2>Data integrity monitor</h2>
                                <p>Structural and dependency validation</p>
                            </div>
                            <ShieldCheck size={22} />
                        </div>

                        <div className={
                            verified && integrity.success
                                ? "manufacturing-valid"
                                : "manufacturing-warning"
                        }>
                            {verified && integrity.success
                                ? <ShieldCheck size={22} />
                                : <AlertTriangle size={22} />}

                            <div>
                                <strong>
                                    {!verified
                                        ? "Integrity not verified"
                                        : integrity.success
                                            ? "Structural validation passed"
                                            : "Incomplete manufacturing data"}
                                </strong>
                                <p>
                                    {verified
                                        ? `${integrity.errorCount} errors, ${integrity.warningCount} warnings`
                                        : "Refresh to verify the current dataset."}
                                </p>
                            </div>
                        </div>

                        {verified && integrity.errors?.map(
                            (issue, index) => (
                                <div
                                    className="manufacturing-issue"
                                    key={index}
                                >
                                    <AlertTriangle size={16} />
                                    <div>
                                        <strong>{issue.recordId}</strong>
                                        <p>{issue.message}</p>
                                    </div>
                                </div>
                            )
                        )}
                    </section>

                    <section className="panel">
                        <div className="panel-heading">
                            <div>
                                <h2>Manufacturing record explorer</h2>
                                <p>Persistent dataset inventory</p>
                            </div>
                        </div>

                        <div className="manufacturing-tabs">
                            {COLLECTIONS.map(item => (
                                <button
                                    key={item.id}
                                    className={
                                        active === item.id ? "active" : ""
                                    }
                                    onClick={() => {
                                        setActive(item.id);
                                        setSearch("");
                                    }}
                                >
                                    <item.icon size={16} />
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div className="manufacturing-search">
                            <Search size={18} />
                            <input
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search records..."
                                aria-label="Search manufacturing records"
                            />
                        </div>

                        <div className="manufacturing-table-wrap">
                            <table className="manufacturing-table">
                                <thead>
                                    <tr>
                                        {COLUMNS[active].map(column => (
                                            <th key={column}>
                                                {columnLabel(column)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map(item => (
                                        <tr key={item.id}>
                                            {COLUMNS[active].map(column => (
                                                <td key={column}>
                                                    {displayValue(item[column])}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {!filtered.length && (
                                <p>No matching records.</p>
                            )}
                        </div>

                        <p className="manufacturing-caption">
                            Showing {filtered.length} of {records.length} records
                        </p>
                    </section>
                    <ManufacturingImport />
<StagedDatasetAnalysis />
                </>
            )}
        </div>
    );
}
