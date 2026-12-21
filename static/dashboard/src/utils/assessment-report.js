function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}

function list(values) {
    return escapeHTML(values?.join(", ") || "None");
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function filenameFor(result) {
    const ingredient = String(result.ingredient?.id || "assessment")
        .replace(/[^a-zA-Z0-9_-]/g, "_");

    const timestamp = new Date().toISOString()
        .replace(/[:.]/g, "-");

    return `AllerTrace-${ingredient}-${timestamp}`;
}

export function downloadAssessmentJSON(result) {
    downloadFile(
        JSON.stringify({
            reportType: "ALLERTRACE_MANUFACTURING_ASSESSMENT",
            exportedAt: new Date().toISOString(),
            assessment: result
        }, null, 2),
        `${filenameFor(result)}.json`,
        "application/json"
    );
}

export function buildAssessmentHTML(result, totalProducts) {
    const e = escapeHTML;
    const summary = result.impactSummary;
    const comparison = result.specificationComparison;

    const retainedCount = result.affectedProducts.filter(
        product =>
            product.retainedAllergensFromOtherIngredients?.length > 0
    ).length;

    const metrics = [
        ["Affected recipes", summary.affectedRecipeCount],
        ["Affected products", summary.affectedProductCount],
        ["Label reviews", summary.productsRequiringLabelReview],
        ["Proposed QA actions", summary.proposedQAActionCount],
        ["Unaffected products", totalProducts - summary.affectedProductCount],
        ["Products retaining allergens", retainedCount]
    ];

    const metricHTML = metrics.map(([label, value]) => `
        <div class="metric">
            <span>${e(label)}</span>
            <strong>${e(value)}</strong>
        </div>
    `).join("");

    const productHTML = result.affectedProducts.map(product => {
        const retained = (
            product.retainedAllergensFromOtherIngredients || []
        ).map(item => `
            <div class="warning">
                <strong>${e(item.allergen)} remains through another ingredient</strong>
                ${item.sources.map(source => `
                    <p>
                        ${e(source.ingredientName)}
                        (${e(source.ingredientId)})
                        | ${e(source.sourceReference)}
                    </p>
                `).join("")}
                <p>Do not remove this allergen based on this change alone.</p>
            </div>
        `).join("");

        return `
            <article class="product">
                <h3>${e(product.productName)}</h3>
                <p>${e(product.productId)} | ${e(product.labelVersion)}</p>
                <strong class="${product.labelReviewRequired ? "review" : "clear"}">
                    ${product.labelReviewRequired
                        ? "Review required"
                        : "No change-related mismatch detected"}
                </strong>

                <div class="chain">
                    ${[
                        result.supplier.id,
                        result.ingredient.id,
                        product.recipeId,
                        product.productId,
                        product.labelVersion
                    ].map(e).join(" &rarr; ")}
                </div>

                <p>Source: ${e(product.evidence.supplierSpecification)}</p>
                <p>Missing new allergens: ${list(product.missingNewAllergens)}</p>
                <p>Supplier-removed allergens still on label:
                    ${list(product.removedAllergensStillOnLabel)}
                </p>

                ${retained}
            </article>
        `;
    }).join("");

    const actionsHTML = result.requiredQAActions.map(action => `
        <tr>
            <td>${e(action.actionId)}</td>
            <td>${e(action.description)}</td>
            <td>PROPOSED</td>
        </tr>
    `).join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AllerTrace | Manufacturing Impact Assessment</title>
<style>
    * { box-sizing: border-box; }

    body {
        font-family: Arial, sans-serif;
        color: #172033;
        background: #f1f5f9;
        margin: 0;
        line-height: 1.6;
    }

    main {
        max-width: 1050px;
        margin: 30px auto;
        background: white;
        padding: 42px;
    }

    header {
        background: #0f172a;
        color: white;
        padding: 36px;
        border-radius: 12px;
    }

    h1 { font-size: 32px; margin: 12px 0; }
    h2 { margin-top: 36px; color: #1e3a5f; }
    h3 { margin: 0 0 8px; }
    p { margin: 8px 0; }

    .brand {
        font-size: 24px;
        font-weight: bold;
        letter-spacing: 1px;
        color: #93c5fd;
    }

    .eyebrow {
        font-size: 11px;
        letter-spacing: 2px;
        font-weight: bold;
    }

    .status {
        padding: 14px;
        background: #eff6ff;
        border-left: 4px solid #2563eb;
        margin: 20px 0;
        overflow-wrap: anywhere;
    }

    .metrics {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
    }

    .metric {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-top: 3px solid #2563eb;
        padding: 18px;
        border-radius: 8px;
    }

    .metric span {
        display: block;
        font-size: 12px;
        color: #475569;
    }

    .metric strong {
        display: block;
        font-size: 30px;
    }

    .product {
        border: 1px solid #cbd5e1;
        padding: 20px;
        margin: 14px 0;
        border-radius: 8px;
        break-inside: avoid;
    }

    .chain {
        background: #eff6ff;
        color: #1e40af;
        padding: 12px;
        margin: 14px 0;
        font-size: 12px;
        overflow-wrap: anywhere;
    }

    .review { color: #92400e; }
    .clear { color: #065f46; }

    .warning {
        background: #fffbeb;
        color: #92400e;
        border-left: 4px solid #d97706;
        padding: 14px;
        margin: 14px 0;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
    }

    th, td {
        text-align: left;
        padding: 12px;
        border-bottom: 1px solid #e2e8f0;
        overflow-wrap: anywhere;
    }

    th {
        background: #0f172a;
        color: white;
    }

    tr { break-inside: avoid; }

    .notice {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        padding: 20px;
        margin-top: 28px;
        border-radius: 8px;
    }

    .fingerprint {
        font-family: monospace;
        font-size: 11px;
        overflow-wrap: anywhere;
    }

    footer {
        border-top: 1px solid #cbd5e1;
        margin-top: 32px;
        padding-top: 18px;
        color: #64748b;
        font-size: 12px;
    }

    @media (max-width: 600px) {
        main { margin: 0; padding: 16px; }
        header { padding: 20px; }
        .metrics { grid-template-columns: repeat(2, 1fr); }
    }

    @media print {
        body { background: white; }
        main { margin: 0; padding: 0; max-width: none; }
        header, .metric, .warning, th {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
        }
        h2 { break-after: avoid; }
    }

    @page { size: A4; margin: 15mm; }
</style>
</head>
<body>
<main>

<header>
    <div class="brand">AllerTrace</div>
    <p class="eyebrow">MANUFACTURING INTELLIGENCE</p>
    <h1>Supplier Change Impact Assessment</h1>
    <p>Every change. Every dependency.</p>
    <p>Generated: ${e(new Date().toISOString())}</p>
</header>

<div class="status">
    <strong>${e(result.status)}</strong>
    <p>Isolated manufacturing dataset | Human QA verification required</p>
</div>

<h2>01. Assessment summary</h2>

<div class="metrics">${metricHTML}</div>

<h2>02. Supplier specification change</h2>

<p>Supplier: ${e(result.supplier.id)}</p>
<p>Ingredient: ${e(result.ingredient.id)}</p>
<p>Added allergens: ${list(comparison.addedAllergens)}</p>
<p>Removed allergens: ${list(comparison.removedAllergens)}</p>

<h2>03. Product-level evidence</h2>

${productHTML || "<p>No affected products identified.</p>"}

<h2>04. Proposed QA action register</h2>

<table>
    <thead>
        <tr>
            <th>Action identifier</th>
            <th>Description</th>
            <th>Status</th>
        </tr>
    </thead>
    <tbody>
        ${actionsHTML || '<tr><td colspan="3">No change-related QA actions proposed.</td></tr>'}
    </tbody>
</table>

<h2>05. Dataset traceability</h2>

<p>Dataset identifier:</p>
<p class="fingerprint">${e(result.datasetId)}</p>

<p>Dataset fingerprint:</p>
<p class="fingerprint">${e(result.datasetFingerprint)}</p>

<div class="notice">
    <strong>Safety and governance</strong>
    <p>${e(result.safetyNotice)}</p>
    <p>This report is a change-related assessment, not a comprehensive
    allergen compliance audit or food safety certification.</p>
    <p>Proposed actions are not created Jira issues.</p>
</div>

<footer>
    AllerTrace | Manufacturing change intelligence<br>
    Decision support only. Qualified human review remains mandatory.
</footer>

</main>
</body>
</html>`;
}

export function downloadAssessmentReport(result, totalProducts) {
    downloadFile(
        buildAssessmentHTML(result, totalProducts),
        `${filenameFor(result)}.html`,
        "text/html;charset=utf-8"
    );
}
