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
    const [sourceFiles, setSourceFiles] = useState(null);
    const [prepared, setPrepared] = useState(null);
    const [acknowledged, setAcknowledged] = useState(false);
    const [saved, setSaved] = useState(null);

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

    function clearImportState() {
        setSourceFiles(null);
        setPrepared(null);
        setAcknowledged(false);
        setSaved(null);
    }

    function selectFile(key, file) {
        if (busy) return;

        clearImportState();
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
        clearImportState();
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

            if (response?.success === true) {
                setSourceFiles(payload);
            }

        } catch {
            setError("Unable to validate the uploaded files.");
        } finally {
            setBusy(false);
        }
    }

    async function prepareImport() {
        if (!allowed || !sourceFiles || busy) return;

        setBusy(true);
        setError("");
        setPrepared(null);
        setAcknowledged(false);
        setSaved(null);

        try {
            const response = await invoke(
                "prepareManufacturingImport",
                sourceFiles
            );

            if (
                response?.success === true &&
                response.status === "STAGED_DATASET_ALREADY_EXISTS"
            ) {
                setSaved(response);
                return;
            }

            if (
                response?.success !== true ||
                response.status !== "STAGED_IMPORT_PREPARED" ||
                !response.confirmationToken ||
                !response.datasetId
            ) {
                setError(
                    response?.status || "Import preparation failed."
                );
                return;
            }

            setPrepared(response);

        } catch {
            setError("Unable to prepare the secure import.");
        } finally {
            setBusy(false);
        }
    }

    async function confirmImport() {
        if (
            !allowed ||
            !prepared ||
            !sourceFiles ||
            !acknowledged ||
            busy
        ) return;

        setBusy(true);
        setError("");

        try {
            const response = await invoke(
                "executeManufacturingImport",
                {
                    confirmationToken: prepared.confirmationToken,
                    files: sourceFiles
                }
            );

            if (
                response?.success === true &&
                [
                    "STAGED_DATASET_SAVED",
                    "STAGED_DATASET_ALREADY_EXISTS"
                ].includes(response.status)
            ) {
                setSaved(response);
            } else {
                setError(
                    response?.status || "Secure import failed."
                );
            }

        } catch {
            setError(
                "Import result could not be verified. Prepare a new import to check its status."
            );
        } finally {
            setPrepared(null);
            setAcknowledged(false);
            setBusy(false);
        }
    }

    function cancelImport() {
        setPrepared(null);
        setAcknowledged(false);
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
                    <strong>Isolated dataset storage</strong>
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
                    Manufacturing import requires verified project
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
                            ? "Processing request..."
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

                    {result.success && allowed && sourceFiles && !prepared && !saved && (
                        <button
                            className="primary-button"
                            disabled={busy}
                            onClick={prepareImport}
                        >
                            <ShieldCheck size={18} />
                            Prepare secure import
                        </button>
                    )}

                    {prepared && (
                        <section className="panel staged-import-confirmation">
                            <div className="panel-heading">
                                <div>
                                    <p className="eyebrow">
                                        CONTROLLED EXECUTION
                                    </p>
                                    <h2>Confirm dataset storage</h2>
                                    <p>
                                        Save an isolated manufacturing dataset
                                        without replacing active records.
                                    </p>
                                </div>
                                <ShieldCheck size={24} />
                            </div>

                            <div className="manufacturing-import-notice">
                                <AlertTriangle size={20} />
                                <div>
                                    <strong>Human confirmation required</strong>
                                    <p>
                                        This dataset will be staged.
                                        Existing manufacturing records and
                                        Jira tasks will remain unchanged.
                                    </p>
                                </div>
                            </div>

                            <p>
                                <strong>Dataset identifier:</strong>
                            </p>

                            <code style={{ overflowWrap: "anywhere" }}>
                                {prepared.datasetId}
                            </code>

                            {prepared.expiresAt && (
                                <p>
                                    Confirmation expires:{" "}
                                    {new Date(prepared.expiresAt).toLocaleString()}
                                </p>
                            )}

                            <div className="import-counts">
                                {Object.entries(
                                    prepared.recordCounts || {}
                                ).map(([key, value]) => (
                                    <article key={key}>
                                        <span>{key}</span>
                                        <strong>{value}</strong>
                                    </article>
                                ))}
                            </div>

                            <label className="staged-import-acknowledgment">
                                <input
                                    type="checkbox"
                                    checked={acknowledged}
                                    disabled={busy}
                                    onChange={event =>
                                        setAcknowledged(event.target.checked)
                                    }
                                />
                                <span>
                                    I have reviewed these records and
                                    authorize storage as an isolated dataset.
                                    This is not food safety approval.
                                </span>
                            </label>

                            <div className="staged-import-actions">
                                <button
                                    className="primary-button"
                                    disabled={!acknowledged || busy}
                                    onClick={confirmImport}
                                >
                                    <ShieldCheck size={18} />
                                    {busy
                                        ? "Saving dataset..."
                                        : "Confirm and save dataset"}
                                </button>

                                <button
                                    className="text-button"
                                    disabled={busy}
                                    onClick={cancelImport}
                                >
                                    Cancel
                                </button>
                            </div>
                        </section>
                    )}

                    {saved && (
                        <div className="manufacturing-valid">
                            <FileCheck size={24} />
                            <div>
                                <strong>
                                    {saved.status === "STAGED_DATASET_ALREADY_EXISTS"
                                        ? "Dataset already saved"
                                        : "Manufacturing dataset saved"}
                                </strong>

                                <p>{saved.status}</p>

                                <p style={{ overflowWrap: "anywhere" }}>
                                    Dataset: {saved.datasetId}
                                </p>

                                <p>
                                    Active manufacturing records remain unchanged.
                                    Human QA review remains mandatory.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="manufacturing-import-notice">
                        <ShieldCheck size={18} />
                        Preview does not write records.
                        Saved datasets remain isolated.
                        Structural validation is not food safety approval.
                    </div>
                </div>
            )}
        </section>
    );
}
