import { useState, useEffect } from "react";
import { invoke } from "@forge/bridge";
import {
    Upload,
    Download,
    FileCheck,
    ShieldCheck,
    AlertTriangle
} from "lucide-react";

const TEMPLATES = [
    {
        key: "suppliers",
        name: "suppliers.csv",
        label: "Suppliers",
        content: "id,name\nSUP-205,Example Food Ingredients"
    },
    {
        key: "ingredients",
        name: "ingredients.csv",
        label: "Ingredients",
        content:
            "id,name,supplierId,currentSpecVersion,currentAllergens,sourceReference\n" +
            "ING-205,Example Seasoning,SUP-205,1.0,milk,DEMO-SPEC-205"
    },
    {
        key: "recipes",
        name: "recipes.csv",
        label: "Recipes",
        content: "id,name\nREC-205,Example Crackers"
    },
    {
        key: "recipeIngredients",
        name: "recipe-ingredients.csv",
        label: "Recipe dependencies",
        content: "recipeId,ingredientId\nREC-205,ING-205"
    },
    {
        key: "products",
        name: "products.csv",
        label: "Products and labels",
        content:
            "id,name,recipeId,labelVersion,declaredAllergens\n" +
            "SKU-405,Example Crackers,REC-205,LBL-405-v1,milk"
    }
];

function downloadTemplate(template) {
    const blob = new Blob(
        [template.content],
        { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = template.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ManufacturingImport() {
    const [files, setFiles] = useState({});
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [access, setAccess] = useState(null);

    useEffect(() => {
        invoke("getUserCapabilities")
            .then(setAccess)
            .catch(() => setAccess({ success: false }));
    }, []);

    const allowed =
        access?.success === true &&
        access?.authenticated === true &&
        access?.canInitializeDataset === true;

    const ready = TEMPLATES.every(
        template => files[template.key]
    );

    function selectFile(key, file) {
        setResult(null);
        setError("");

        setFiles(previous => {
            const next = { ...previous };
            delete next[key];

            if (
                file &&
                file.name.toLowerCase().endsWith(".csv") &&
                file.size <= 250000
            ) {
                next[key] = file;
            }

            return next;
        });

        if (
            file &&
            (
                !file.name.toLowerCase().endsWith(".csv") ||
                file.size > 250000
            )
        ) {
            setError(
                "Select a CSV file smaller than 250 KB."
            );
        }
    }

    async function preview() {
        if (!allowed || !ready || busy) return;

        setBusy(true);
        setResult(null);
        setError("");

        try {
            const payload = Object.fromEntries(
                await Promise.all(
                    TEMPLATES.map(async template => [
                        template.key,
                        await files[template.key].text()
                    ])
                )
            );

            const response = await invoke(
                "previewManufacturingImport",
                payload
            );

            setResult(response);

        } catch {
            setError("Unable to validate the uploaded files.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="panel manufacturing-import">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">DATA INGESTION</p>
                    <h2>CSV Import Centre</h2>
                    <p>
                        Validate a manufacturing dataset before
                        importing it into AllerTrace.
                    </p>
                </div>
                <Upload size={24} />
            </div>

            <div className="manufacturing-import-notice">
                <ShieldCheck size={20} />
                <div>
                    <strong>Preview-only mode</strong>
                    <p>
                        Existing manufacturing records will not
                        be modified. Use fictional data for this
                        demonstration.
                    </p>
                </div>
            </div>

            {access === null ? (
                <p>Checking import permissions...</p>
            ) : !allowed ? (
                <div className="manufacturing-warning">
                    <AlertTriangle size={20} />
                    Import preview requires verified project
                    administrator permissions.
                </div>
            ) : (
                <>
                    <div className="manufacturing-upload-grid">
                        {TEMPLATES.map(template => (
                            <article
                                className="manufacturing-upload-card"
                                key={template.key}
                            >
                                <div className="upload-card-heading">
                                    <FileCheck size={20} />
                                    <strong>{template.label}</strong>
                                </div>

                                <p>{template.name}</p>

                                <button
                                    className="text-button"
                                    onClick={() =>
                                        downloadTemplate(template)
                                    }
                                >
                                    <Download size={15} />
                                    Download sample
                                </button>

                                <input
                                    type="file"
                                    accept=".csv,text/csv"
                                    aria-label={template.label}
                                    disabled={busy}
                                    onChange={event => {
                                        selectFile(
                                            template.key,
                                            event.target.files?.[0]
                                        );
                                        event.target.value = "";
                                    }}
                                />

                                <span className="upload-file-status">
                                    {files[template.key]
                                        ? files[template.key].name
                                        : "No file selected"}
                                </span>
                            </article>
                        ))}
                    </div>

                    <button
                        className="primary-button"
                        disabled={!ready || busy}
                        onClick={preview}
                    >
                        <ShieldCheck size={17} />
                        {busy
                            ? "Validating dataset..."
                            : "Validate and preview dataset"}
                    </button>
                </>
            )}

            {error && (
                <div className="error-banner" role="alert">
                    {error}
                </div>
            )}

            {result && (
                <div className="manufacturing-import-result">
                    <div className={
                        result.success
                            ? "manufacturing-valid"
                            : "manufacturing-warning"
                    }>
                        {result.success
                            ? <FileCheck size={22} />
                            : <AlertTriangle size={22} />}

                        <div>
                            <strong>
                                {result.success
                                    ? "Import preview ready"
                                    : "Import validation failed"}
                            </strong>
                            <p>
                                {result.message ||
                                    result.status}
                            </p>
                        </div>
                    </div>

                    {result.success && (
                        <>
                            <div className="import-counts">
                                {Object.entries(
                                    result.recordCounts
                                ).map(([key, value]) => (
                                    <article key={key}>
                                        <span>{key}</span>
                                        <strong>{value}</strong>
                                    </article>
                                ))}
                            </div>

                            {Object.entries(result.dataset)
                                .map(([collection, records]) => (
                                    <details key={collection}>
                                        <summary>
                                            {collection} ({records.length})
                                        </summary>

                                        <div className="manufacturing-table-wrap">
                                            <table className="manufacturing-table">
                                                <thead>
                                                    <tr>
                                                        {Object.keys(records[0] || {})
                                                            .map(key => (
                                                                <th key={key}>{key}</th>
                                                            ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {records.slice(0, 100)
                                                        .map(record => (
                                                            <tr key={record.id}>
                                                                {Object.keys(records[0] || {})
                                                                    .map(key => (
                                                                        <td key={key}>
                                                                            {Array.isArray(record[key])
                                                                                ? record[key].join(", ") || "None"
                                                                                : record[key]}
                                                                        </td>
                                                                    ))}
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {records.length > 100 && (
                                            <p>Showing first 100 records.</p>
                                        )}
                                    </details>
                                ))}
                        </>
                    )}

                    {result.validation?.errors?.map(
                        (issue, index) => (
                            <div
                                className="manufacturing-issue"
                                key={index}
                            >
                                <AlertTriangle size={16} />
                                <div>
                                    <strong>
                                        {issue.recordId || issue.collection}
                                    </strong>
                                    <p>{issue.message}</p>
                                </div>
                            </div>
                        )
                    )}

                    <div className="manufacturing-import-notice">
                        <ShieldCheck size={18} />
                        No persistent writes performed.
                        Structural validation is not food safety approval.
                    </div>
                </div>
            )}
        </section>
    );
}
