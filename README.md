<div align="center">

# AllerTrace

### Every change. Every dependency.

**Evidence-driven allergen change intelligence for food manufacturing.**

![Forge](https://img.shields.io/badge/Atlassian-Forge-0052CC) ![MCP](https://img.shields.io/badge/MCP-6_tools-0F766E) ![React](https://img.shields.io/badge/React-19-149ECA) ![Tests](https://img.shields.io/badge/Automated_tests-52_passed-15803D)

Built for Codegeist 2026 · Human-supervised QA intelligence

</div>

## The problem

A supplier changes the allergen declaration of an ingredient. That ingredient appears in multiple recipes, finished products and packaging labels. Quality assurance teams must determine which records are affected, which labels require review and whether the necessary review tasks have been completed.

AllerTrace connects these dependencies and brings the resulting evidence and review workflow into Jira. Instead of asking an AI model to guess manufacturing relationships, it uses deterministic analysis over stored records and exposes the results through MCP.

## See AllerTrace in action

In the seeded demonstration, Northstar Seasonings Ltd. proposes adding sesame to its Mediterranean Seasoning Blend, whose current declaration is milk.

| Affected recipes | Affected products | Label reviews | Required QA actions |
| ---: | ---: | ---: | ---: |
| 3 | 3 | 2 | 3 |

```mermaid
flowchart TD
    S[Supplier specification: milk + sesame] --> I[Mediterranean Seasoning Blend]
    I --> R1[Spiced Tomato Chips recipe]
    I --> R2[Garden Crackers recipe]
    I --> R3[Herb Dip Mix recipe]
    R1 --> P1[SKU-301: label review]
    R2 --> P2[SKU-302: label review]
    R3 --> P3[SKU-303: no detected mismatch]
    S --> Q[Jira QA review plan]
    P1 --> Q
    P2 --> Q
    classDef review fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class P1,P2 review
```

The third product already declares sesame in the demonstration data. No detected mismatch is not a finding of food safety.

## Product capabilities

| Dashboard module | Capability |
| --- | --- |
| Command Centre | Manufacturing overview and operational shortcuts |
| Impact Analysis | Deterministic dependency traversal, label discrepancies and interactive evidence graph |
| Specifications | Active baseline and inactive proposed supplier revisions |
| Simulation | Compare two to ten hypothetical declarations without business-data writes |
| QA Workflow | Live Jira task status, missing reviews and blockers |
| Audit Intelligence | Filterable operational events and traceability |
| Access Control | Server-verified Jira permissions and governance boundaries |

Authorized dashboard users can prepare and explicitly confirm QA task creation and proposed specification registration. Proposed revisions never automatically replace the active baseline.

## Architecture

```mermaid
flowchart LR
    U[Jira user] --> UI[React Custom UI]
    UI --> B[Forge Bridge and resolver]
    A[External AI client] --> M[Forge MCP tools]
    B --> G[Server authorization]
    G --> E[Deterministic impact engine]
    M --> E
    G --> W[Confirmation and operation locks]
    W --> J[Jira QA tasks]
    W --> K[Forge KVS]
    E --> K
    E --> J
    E --> L[Operational audit]
    L --> K
```

**Stack:** Atlassian Forge, Forge KVS, Jira REST API, React 19, Vite 8, React Flow, Recharts, Framer Motion and Lucide.

## MCP: intelligence beyond the dashboard

AllerTrace exposes six read-oriented MCP tools. Actual client-visible names may include environment-specific prefixes or suffixes; discover the tool schema before calling it.

| Tool | Inputs | Purpose |
| --- | --- | --- |
| `analyze-supplier-change` | `supplierId`, `ingredientId`, `newAllergens` | Calculate downstream impact and review actions |
| `simulate-allergen-change` | `supplierId`, `ingredientId`, `scenarios` | Compare hypothetical declarations |
| `validate-qa-workflow` | `supplierId`, `ingredientId`, `newAllergens` | Verify live Jira QA task status |
| `get-dataset-statistics` | None | Inspect persistent dataset statistics |
| `get-specification-history` | `supplierId`, `ingredientId` | Retrieve baseline and proposed revisions |
| `get-audit-history` | Optional `supplierId`, `ingredientId`, `operation`, `limit` | Retrieve redacted operational audit evidence |

All declared inputs are strings except the optional integer audit limit (1–100). Allergen declarations must be complete comma-separated strings; use `none` for an empty declaration. Simulation scenarios are separated by semicolons, not supplied as arrays.

Example analysis arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "newAllergens": "milk, sesame"
}
```

Example simulation arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "scenarios": "milk; milk, sesame; milk, peanuts; milk, sesame, peanuts; none"
}
```

External MCP integration has been exercised using an authenticated GitHub Copilot client. See [skill.md](skill.md) for agent instructions; provide it to the client as context where necessary. Automatic skill discovery is not assumed.

Example prompt:

> Retrieve the current specification for SUP-104 / ING-104. Analyze the complete proposed declaration milk, sesame. Explain affected products, label discrepancies, evidence chains and required QA actions. Verify existing Jira tasks for that exact declaration. Do not approve product release.

MCP does not expose business-write tools. Read-oriented analysis may persist operational audit metadata. The manifest also declares a native Rovo agent, but its availability in the demonstration tenant has not been verified.

## Security and governance

- Dashboard write permissions are checked server-side against Jira project capabilities.
- Write preparation and execution are separate; execution requires a short-lived, account-bound, single-use confirmation token.
- Plan fingerprints detect changes between preparation and execution.
- Atomic lock acquisition protects confirmation consumption, QA operation claims and specification registry claims.
- External audit responses redact actor account identifiers.
- Food safety approval and product release authorization are outside the application's capabilities.

| Capability | Authorized administrator | Tested Viewer | External MCP |
| --- | --- | --- | --- |
| Read manufacturing intelligence | Yes | Yes | Supported read tools |
| Create QA tasks | Yes, with confirmation | Denied | Not exposed |
| Register proposed specifications | Yes, with confirmation | Denied | Not exposed |
| Initialize dataset | Disabled | Disabled | Not exposed |
| Approve food safety or release | No | No | No |

## Verification evidence

The following results were recorded during development and live testing of the demonstration environment:

| Verification | Result |
| --- | --- |
| Automated regression suite | 52 passed, 0 failed |
| Live dashboard regression | 14/14 passed |
| Restricted Viewer regression | 11/11 passed |
| Direct backend write authorization | 4/4 rejected with `WRITE_ACCESS_DENIED` |
| Confirmation concurrency | 1 of 5 claims succeeded |
| QA operation concurrency | 1 of 10 claims succeeded |
| Registry concurrency | 1 of 10 claims succeeded |
| External MCP inventory | Six read-oriented tools verified |

Evidence: [registry concurrency](docs/evidence/registry-concurrency-results.json) · [Viewer authorization](docs/evidence/viewer-authorization-results.json).

These are development test results, not independent certification or a comprehensive penetration test.

## Build and deployment

### Prerequisites

- Node.js and npm compatible with the project dependencies and your Forge CLI version. Development used Node.js 26; the CLI emitted a local Node support warning. Follow the CLI's supported local Node version guidance if needed.
- Atlassian Forge CLI and an authenticated Atlassian developer account.
- A Jira site with installation permission and a QA project using the key `ATQA` (currently hardcoded).

From the repository root:

```bash
npm ci
cd static/dashboard
npm ci
npm run build
cd ../..
node --test tests/*.test.mjs
forge lint
```

On Windows PowerShell, use `npm.cmd` and `forge.cmd` if script execution policy blocks the corresponding wrappers.

For an independent deployment, register the app under your own Forge developer account using `forge register` and review the resulting manifest app ID. Do not attempt to deploy using another developer's app registration.

```bash
forge login
forge deploy -e development
forge install -e development --site YOUR-SITE.atlassian.net --product Jira
```

For an existing installation, use `forge install --upgrade` when required. The manifest requests `read:jira-work`, `write:jira-work` and `storage:app` scopes.

**Important:** A fresh installation has its own storage. Dataset initialization is disabled in the frozen release, and a supported fresh-install seeding procedure has not yet been documented. Building and deploying the source does not reproduce the seeded demonstration automatically. The verified demonstration uses an existing seeded installation. Do not enable an unrestricted initialization endpoint to work around this limitation.

### Run the demonstration

In the seeded installation, open Jira → Apps → AllerTrace. Select Impact Analysis, use supplier `SUP-104`, ingredient `ING-104` and declaration `milk, sesame`. Inspect the dependency graph and label evidence, compare scenarios, then open QA Workflow to inspect existing review tasks. Review Specifications and Audit Intelligence to distinguish proposed changes from the active baseline and examine operational history.

## Repository layout

```text
src/                 Forge backend, engine, storage and governance
static/dashboard/    React Custom UI
tests/               Automated regression tests
docs/evidence/       Recorded security test evidence
manifest.yml         Forge modules, MCP actions and scopes
skill.md             External agent instructions
```

## Limitations and future work

- Seeded demonstration data is small and synthetic; real manufacturing integration and full allergen taxonomy validation are future work.
- Label comparison does not establish cross-contact risk, document authenticity, regulatory compliance or product safety.
- Lock acquisition is atomic, but crash recovery and atomic registry lock release are not implemented. Jira issue creation is not guaranteed exactly once under all failure conditions.
- Audit storage is not tamper-proof; bounded scans may be incomplete.
- External QA validation uses app-context Jira access; production deployment requires further caller-level access review.
- Native Rovo agent availability and fresh-install dataset provisioning remain unresolved.

## Safety statement

AllerTrace is a human-supervised food manufacturing QA intelligence prototype. It does not grant food safety approval, authorize product release, automatically remove allergen declarations or replace qualified human QA review.

---

Built for Codegeist 2026 by Utpal Raj Singh.
