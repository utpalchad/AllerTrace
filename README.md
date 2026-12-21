<div align="center">

# AllerTrace

### Every change. Every dependency.

**Evidence-driven allergen change intelligence for food manufacturing.**

*From supplier specification changes to traceable, human-supervised Jira QA workflows.*

![Forge](https://img.shields.io/badge/Atlassian-Forge-0052CC?style=for-the-badge)
![Rovo](https://img.shields.io/badge/Rovo-Native_AI_Agent-6554C0?style=for-the-badge)
![MCP](https://img.shields.io/badge/MCP-6_Tools-0F766E?style=for-the-badge)
![Tests](https://img.shields.io/badge/Tests-161_Passed-15803D?style=for-the-badge)
![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge)

**Built for Atlassian Codegeist 2026**

Specialized Industries | Native Rovo Agent | Atlassian MCP

</div>

---

## One supplier change. Multiple downstream consequences.

A supplier updates the allergen declaration of an ingredient.

That ingredient may appear in multiple recipes, finished products and packaging labels. Quality assurance teams must identify affected products, investigate label discrepancies, coordinate reviews and preserve supporting evidence.

Fragmented spreadsheets and disconnected workflows make this difficult.

**AllerTrace transforms a supplier specification change into a traceable manufacturing impact assessment and a human-supervised Jira QA workflow.**

It combines deterministic dependency analysis with native Rovo AI, external MCP tools and Atlassian Forge.

AI explains the evidence. The engine calculates the impact. Humans retain decision-making authority.

## Quick evaluation

**Judges and reviewers:** Start with the [Judge Evaluation Guide](docs/JUDGE-GUIDE.md) for reproducible demonstrations of native Rovo AI, Atlassian MCP, Jira QA automation and advanced manufacturing intelligence.

## AllerTrace at a glance

| Capability | Implementation |
| --- | --- |
| Native AI | AllerTrace AI, a custom Rovo agent |
| External AI integration | Six Atlassian MCP tools |
| Dependency intelligence | Supplier-to-ingredient-to-recipe-to-product-to-label traversal |
| Workflow automation | Human-confirmed Jira QA task creation |
| Manufacturing imports | Validated five-file CSV ingestion |
| Dataset isolation | Fingerprinted, persistent staged datasets |
| Scenario analysis | Compare hypothetical allergen declarations |
| Retained allergen detection | Identify alternative ingredient sources |
| Evidence exports | Printable HTML and structured JSON |
| Governance | Server authorization, confirmation tokens and operation locks |
| Verification | 161 passing automated tests |

## See AllerTrace in action

### Case study 1: A supplier introduces sesame

Northstar Seasonings Ltd. proposes adding sesame to Mediterranean Seasoning Blend.

| Specification | Declaration |
| --- | --- |
| Current version 1.2 | Milk |
| Proposed declaration | Milk, sesame |

AllerTrace identifies:

| Affected recipes | Affected products | Label reviews | Required QA actions |
| ---: | ---: | ---: | ---: |
| 3 | 3 | 2 | 3 |

```mermaid
flowchart TD
    S[Supplier specification change] --> I[Mediterranean Seasoning Blend]
    I --> R1[Spiced Tomato Chips recipe]
    I --> R2[Garden Crackers recipe]
    I --> R3[Herb Dip Mix recipe]
    R1 --> P1[SKU-301: Label review]
    R2 --> P2[SKU-302: Label review]
    R3 --> P3[SKU-303: No change-related mismatch]
    S --> Q[Supplier specification review]
    P1 --> J[Human-confirmed Jira QA workflow]
    P2 --> J
    Q --> J
    classDef review fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class P1,P2 review
```

The third product already declares sesame. No detected change-related mismatch does not establish food safety.

### Case study 2: Everfield Foods

A larger fictional manufacturing dataset demonstrates isolated analysis beyond the seeded scenario.

| Dataset component | Count |
| --- | ---: |
| Suppliers | 5 |
| Ingredients | 15 |
| Recipes | 10 |
| Finished products | 20 |
| Manufacturing records | 50 |
| Ingredient-recipe relationships | 29 |

The dataset is available in [demo-data/everfield](demo-data/everfield).

### Scenario comparison

| Proposed declaration | Affected products | Label reviews | Proposed QA actions |
| --- | ---: | ---: | ---: |
| Milk | 10 | 0 | 0 |
| Milk, sesame | 10 | 8 | 9 |
| Milk, sesame, peanuts | 10 | 10 | 11 |
| None | 10 | 10 | 11 |

When milk is removed from the supplier declaration, AllerTrace identifies four products that retain milk through other ingredients, including milk powder and cheese powder.

This demonstrates why a supplier removing an allergen does not automatically justify removing that allergen from a finished product label.

All staged assessments remain isolated from the active manufacturing dataset. Proposed QA actions are not automatically created in Jira.

## Native Rovo AI

### Meet AllerTrace AI

AllerTrace AI is an Atlassian-native Rovo agent registered using the Forge `rovo:agent` module.

It allows quality assurance teams to investigate supplier changes through natural language instead of manually navigating manufacturing records.

The agent invokes three deterministic actions:

| Action | Purpose |
| --- | --- |
| Analyze Supplier Change | Calculate downstream manufacturing impact |
| Simulate Allergen Change | Compare hypothetical declarations |
| Validate QA Workflow | Retrieve current Jira QA task statuses |

### Example conversations

**Impact analysis**

> Analyze supplier SUP-104 and ingredient ING-104 with the proposed allergen declaration milk, sesame. Explain affected products and required label reviews.

**Scenario intelligence**

> Compare milk, milk with sesame, milk with peanuts, and milk with sesame and peanuts for ingredient ING-104.

**Operational verification**

> Validate the current Jira QA workflow for SUP-104 and ING-104 with the proposed declaration milk, sesame. Distinguish completed, pending and missing tasks.

### Why Rovo matters

Rovo provides the conversational interface while the deterministic engine performs dependency traversal and label comparison.

The agent is instructed to:

- Use tool results rather than invent manufacturing relationships.
- Distinguish required reviews from actual Jira task statuses.
- Request clarification for ambiguous allergen declarations.
- Explain supporting evidence and traceability.
- Direct authorized users to the dashboard for business writes.
- Never authorize product release or food safety approval.

Native Rovo analysis, simulation and live Jira workflow verification have been exercised in a demonstration tenant.

Rovo currently analyzes the active demonstration dataset. Isolated imported dataset analysis is available through the dashboard.

## Atlassian MCP

AllerTrace exposes six read-oriented tools through its Forge `rovo:mcp` module.

| Tool | Capability |
| --- | --- |
| `analyze-supplier-change` | Supplier change impact assessment |
| `simulate-allergen-change` | What-if manufacturing intelligence |
| `validate-qa-workflow` | Live Jira QA verification |
| `get-dataset-statistics` | Persistent dataset statistics |
| `get-specification-history` | Baseline and proposed revisions |
| `get-audit-history` | Redacted operational audit evidence |

External MCP connectivity has been exercised using an authenticated GitHub Copilot client.

### Example tool arguments

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "newAllergens": "milk, sesame"
}
```

### Simulation arguments

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "scenarios": "milk; milk, sesame; milk, peanuts; milk, sesame, peanuts; none"
}
```

Allergen declarations are complete comma-separated strings. Use `none` for an empty declaration. Separate simulation scenarios with semicolons.

Actual client-visible tool names may vary. Discover the tool schemas before invoking them.

See [skill.md](skill.md) for external agent instructions.

MCP tools do not expose manufacturing or Jira business-write operations. Analysis may persist operational audit metadata.

## System architecture

```mermaid
flowchart TD
    U[QA professional] --> UI[React dashboard]
    U --> R[Rovo AI agent]
    X[External AI client] --> M[Atlassian MCP]
    UI --> B[Forge Bridge and resolvers]
    B --> A[Server authorization]
    R --> T[Deterministic tools]
    M --> T
    A --> E[Manufacturing impact engine]
    T --> E
    E --> K[Forge KVS]
    E --> J[Jira QA workflow]
    A --> C[Confirmation and operation locks]
    C --> J
    C --> K
    A --> V[CSV validation]
    V --> D[Isolated staged datasets]
    D --> K
    D --> E
    E --> P[Assessment evidence]
    P --> H[HTML report]
    P --> N[JSON evidence]
```

### Technology stack

| Layer | Technology |
| --- | --- |
| Application platform | Atlassian Forge |
| Conversational AI | Native Rovo |
| External AI interoperability | Atlassian MCP |
| Persistence | Forge KVS |
| Workflow | Jira REST API |
| Frontend | React 19 and Vite 8 |
| Visualization | React Flow and Recharts |
| Motion and icons | Framer Motion and Lucide |
| Testing | Node.js test runner |

No custom model training or external LLM API is required by the application.

## Product experience

| Dashboard module | Capability |
| --- | --- |
| Command Centre | Manufacturing overview and operational shortcuts |
| Impact Analysis | Interactive evidence graph and label discrepancies |
| Manufacturing Data | Record explorer, validation, CSV imports and Dataset Sandbox |
| Specifications | Active baseline and inactive proposed revisions |
| Simulation | Compare hypothetical supplier declarations |
| QA Workflow | Current Jira statuses and outstanding reviews |
| Audit Intelligence | Filterable operational evidence |
| Access Control | Server-verified Jira permissions |

## Manufacturing Data Sandbox

The sandbox supports a five-file manufacturing dataset:

1. suppliers.csv
2. ingredients.csv
3. recipes.csv
4. recipeIngredients.csv
5. products.csv

Import validation checks required columns, record identifiers, duplicate records, allergen declarations and dependency references.

Authorized administrators can preview and explicitly confirm isolated dataset storage.

Datasets receive a deterministic SHA-256 fingerprint. Stored records are checked for integrity when retrieved.

The sandbox supports:

- Supplier and ingredient selection.
- Complete proposed allergen declarations.
- Affected and unaffected product counts.
- Product-level evidence chains.
- Added and removed allergen comparison.
- Retained allergens from alternative ingredient sources.
- Proposed QA actions.
- Printable HTML and structured JSON evidence.

Staged datasets do not replace the active dataset.

## Human-supervised Jira workflow

```mermaid
flowchart LR
    A[Analyze change] --> B[Review evidence]
    B --> C[Prepare QA plan]
    C --> D[Explicit human confirmation]
    D --> E[Server reauthorization]
    E --> F[Operation claim]
    F --> G[Jira task creation]
    G --> H[Live workflow verification]
    H --> I[Qualified human QA review]
```

AllerTrace separates required QA actions from live Jira task status.

Confirmation tokens, plan fingerprints and atomic operation claims reduce duplicate execution risks.

Proposed specification revisions remain inactive. Completed Jira tasks do not constitute food safety approval.

## Security and governance

| Capability | Authorized dashboard user | Restricted Viewer | Rovo / MCP |
| --- | --- | --- | --- |
| Read active manufacturing intelligence | Yes | Yes | Supported tools |
| Create QA tasks | With permission and confirmation | Denied | Not exposed |
| Register proposed revisions | With permission and confirmation | Denied | Not exposed |
| Initialize demonstration data | Authorized administrator | Denied | Not exposed |
| Stage imported datasets | Authorized administrator | Denied | Not exposed |
| Analyze staged datasets | Authorized administrator | Denied | Not exposed |
| Approve product release | No | No | No |

Security mechanisms include server-side permission checks, account-bound confirmation tokens, single-use token consumption, plan fingerprints, atomic operation claims and redacted external audit responses.

## Verification evidence

| Verification | Recorded result |
| --- | --- |
| Automated regression suite | 161 passed, 0 failed |
| Frontend production build | Successful |
| Forge lint | No issues found |
| Restricted Viewer regression | 11/11 passed |
| Direct backend write authorization | 4/4 denied |
| Confirmation concurrency | 1 of 5 claims succeeded |
| QA operation concurrency | 1 of 10 claims succeeded |
| Registry concurrency | 1 of 10 claims succeeded |
| External MCP inventory | Six tools verified |
| Native Rovo | Analysis, simulation and workflow verification exercised |
| Everfield scenario analysis | Addition, removal and unchanged scenarios exercised |
| HTML and JSON downloads | Verified in live development environment |
| Development installations | Two sites |

Historical evidence is available in [docs/evidence](docs/evidence).

These are development verification results, not independent security certification or a comprehensive penetration test.

## Build from source

### Prerequisites

- Node.js and npm compatible with the project dependencies and Forge CLI.
- Atlassian Forge CLI.
- An authenticated Atlassian developer account.
- A Jira Cloud site with app installation permissions.
- A Jira QA project with an available Task issue type.

Development used Node.js 26. Follow the current Forge CLI compatibility guidance for your local environment.

```bash
npm ci

cd static/dashboard
npm ci
npm run build
cd ../..

node --test tests/*.test.mjs
forge lint
```

For Windows PowerShell, use `npm.cmd` and `forge.cmd` if script execution policy blocks the wrappers.

### Independent development deployment

Register an independent app under your own developer account rather than attempting to deploy using another developer's app registration.

```bash
forge login
forge register
forge deploy -e development
forge install -e development --site YOUR-SITE.atlassian.net --product Jira
```

Review the registered app ID and manifest before deployment.

Required scopes:

- read:jira-work
- write:jira-work
- storage:app

### First-time setup

1. Open AllerTrace from the Jira Apps menu.
2. Configure the Jira QA project using an authorized administrator account.
3. Initialize the synthetic demonstration dataset through the setup wizard.
4. Open Impact Analysis.
5. Select SUP-104 and ING-104.
6. Analyze the complete declaration `milk, sesame`.
7. Inspect evidence and prepare the QA workflow.

Fresh installations have independent storage.

Native Rovo evaluation requires a tenant with Rovo access.

### Evaluate the Everfield dataset

1. Open Manufacturing Data.
2. Upload the five CSV files from `demo-data/everfield`.
3. Preview and validate the import.
4. Prepare and confirm isolated dataset storage.
5. Copy the returned dataset identifier.
6. Load it in Dataset Sandbox.
7. Select SUP-501 and ING-501.
8. Analyze `milk, sesame`, followed by `none`.
9. Inspect alternative milk sources.
10. Download HTML and JSON assessment evidence.

Open the HTML report in a browser and use Print to save it as PDF.

## Repository structure

```text
src/                  Forge backend and governance
static/dashboard/     React Custom UI
demo-data/everfield/  Fictional manufacturing dataset
tests/                Automated regression suite
docs/                 Technical documentation
docs/evidence/        Historical verification evidence
manifest.yml          Forge, Rovo and MCP configuration
skill.md              External agent instructions
```

## Limitations

AllerTrace is a food manufacturing QA decision-support prototype.

- Demonstration datasets are synthetic.
- The active seeded dataset contains incomplete ingredient dependencies.
- Analysis is change-specific, not a comprehensive allergen label audit.
- Cross-contact risk and regulatory compliance are not established.
- Imported datasets remain isolated from active Rovo and MCP analysis.
- Audit storage is not tamper-proof.
- Jira issue creation is not guaranteed exactly once under all failure conditions.
- Interrupted operations may require manual reconciliation.
- External app-context Jira access requires further production security review.
- Reports are not digitally signed compliance certificates.
- No detected mismatch does not establish product safety.

## Safety statement

AllerTrace never grants food safety approval, authorizes product release, automatically removes allergen declarations or replaces qualified human QA review.

---

<div align="center">

### Every change. Every dependency.

**AllerTrace**

Built for Atlassian Codegeist 2026 by Utpal Raj Singh.

</div>

