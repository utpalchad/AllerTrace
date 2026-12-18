# AllerTrace System Architecture

> Every change. Every dependency.

## 1. Architectural Philosophy

AllerTrace separates conversational intelligence,
deterministic manufacturing analysis, persistent state,
and authorized business operations.

AI interprets requests and presents evidence.
Deterministic backend functions calculate dependencies.
Authorized humans control business-data writes.

The system does not grant food safety approval or
authorize product release.

## 2. High-Level Architecture

```mermaid
flowchart TD
    A[External MCP Client] --> B[Forge MCP Gateway]
    C[Jira Custom UI] --> D[Dashboard Resolver]
    R[Declared Native Rovo Agent] --> B
    D --> E[Server-Side Authorization]
    B --> F[Read-Oriented Handlers]
    E --> F
    F --> G[Deterministic Impact Engine]
    G --> H[(Forge KVS Dataset)]
    F --> I[QA Workflow Validator]
    I --> J[Jira REST API]
    E --> K[Secure Write Preparation]
    K --> L[Confirmation Token]
    L --> M[Secure Write Execution]
    M --> N[Concurrency Protection]
    N --> J
    N --> O[(Proposed Specification Registry)]
    F --> P[(Operational Audit Store)]
    M --> P
```

The native Rovo agent is declared in the Forge manifest.
External MCP operation has been demonstrated.
Native Rovo end-to-end execution remains unverified.

## 3. Manufacturing Dependency Model

```mermaid
flowchart LR
    A[Supplier] --> B[Ingredient Specification]
    B --> C[Ingredient]
    C --> D[Recipe]
    D --> E[Finished Product]
    E --> F[Allergen Label]
    F --> G[Required QA Review]
```

The impact engine compares the current allergen declaration
with the complete proposed declaration.

It identifies added and removed allergens, traverses recipe
dependencies, maps recipes to finished products, and checks
existing label declarations.

Removed allergens require human review before label changes.

Dependency calculations do not rely on an LLM.

## 4. Demonstration Scenario

Supplier: Northstar Seasonings Ltd.
Supplier ID: SUP-104

Ingredient: Mediterranean Seasoning Blend
Ingredient ID: ING-104

Current specification: 1.2
Current declaration: milk
Proposed declaration: milk, sesame

| Product | Label reference | Review required |
|---|---|---|
| Spiced Tomato Chips | LBL-301-v2 | Yes |
| Garden Crackers | LBL-302-v3 | Yes |
| Herb Dip Mix | LBL-303-v1 | No detected new mismatch |

Results:

- Three affected recipes.
- Three affected finished products.
- Two required label reviews.
- Three required QA actions.

A missing mismatch does not establish food safety.

## 5. Backend Components

| Component | Responsibility |
|---|---|
| allertrace-mcp.js | Deterministic analysis and QA workflows |
| dashboard-resolver.js | Dashboard request routing |
| storage.js | Persistent manufacturing dataset |
| specifications.js | Proposed specification registry |
| authorization.js | Jira permission verification |
| authorization-guard.js | Protected dashboard reads |
| write-authorization.js | Business-write authorization |
| confirmation.js | Account-bound confirmation tokens |
| secure-qa.js | QA preview and execution |
| qa-operation-lock.js | QA concurrency protection |
| secure-specification.js | Specification preview and execution |
| specification-lock.js | Registry concurrency protection |
| qa-input.js | QA request validation |
| specification-input.js | Specification request validation |
| audit.js | Persistent operational audit events |
| external-audit.js | External audit response redaction |
| audited-handlers.js | Audited analysis handlers |
| security.js | Legacy write restrictions |

## 6. Secure Write Lifecycle

```mermaid
sequenceDiagram
    actor U as Authorized User
    participant UI as Jira Dashboard
    participant B as Forge Backend
    participant K as Forge KVS
    participant J as Jira API

    U->>UI: Request QA creation
    UI->>B: Prepare request
    B->>B: Verify permissions and validate input
    B->>B: Calculate deterministic plan
    B->>K: Store confirmation record
    B-->>UI: Preview and confirmation token
    U->>UI: Explicit confirmation
    UI->>B: Execute with token
    B->>B: Recheck permissions
    B->>K: Claim confirmation token
    B->>B: Recalculate and verify plan
    B->>K: Acquire operation lock
    B->>B: Recheck write permission
    B->>J: Search and create required QA tasks
    J-->>B: Issue results
    B->>K: Finalize operation and record audit
    B-->>UI: Execution result
```

Confirmation tokens expire after five minutes.
Tokens are bound to an account and operation.
Atomic claims protect against token replay.

QA task fingerprints support duplicate detection.
Concurrency locks protect competing executions.

These controls reduce duplicate execution risk but do
not provide a distributed exactly-once guarantee.

## 7. MCP Trust Boundary

Six MCP tools are exposed:

- analyze-supplier-change
- simulate-allergen-change
- validate-qa-workflow
- get-dataset-statistics
- get-specification-history
- get-audit-history

External MCP tools cannot create Jira issues, register
supplier specifications, or initialize manufacturing data.

Read-oriented tools may persist operational audit metadata.

External audit responses redact actor account identifiers.

Conversational approval does not authorize a business write.

## 8. Persistent Storage

Forge KVS stores:

- Versioned manufacturing dataset.
- Proposed supplier specification revisions.
- Operational audit events.
- Temporary confirmation records.
- Confirmation consumption claims.
- QA operation locks.
- Specification registry locks.

Proposed revisions remain inactive and pending human review.

Registering a revision does not modify the active baseline,
automatically change labels, or authorize product release.

## 9. Frontend Architecture

The Jira dashboard uses React, Vite, Forge Bridge,
React Flow, Recharts, Framer Motion and Lucide icons.

Dashboard modules:

1. Command Centre
2. Impact Analysis
3. Specification History
4. Scenario Simulation
5. QA Workflow
6. Audit Intelligence
7. Access Control

Feature pages are loaded lazily.

The dependency graph visualizes backend-generated evidence
rather than inventing relationships in the browser.

## 10. Security Verification

Development verification included:

- 52 passing automated tests.
- Confirmation concurrency and replay checks.
- QA operation lock concurrency checks.
- Specification registry concurrency checks.
- Restricted Viewer authorization checks.
- External MCP tool inventory verification.
- External audit identifier redaction verification.

These are development verification results, not an
independent security certification or penetration test.

## 11. Deployment Architecture

Atlassian Forge hosts the backend functions and Custom UI.

The manifest declares:

- Jira global page.
- Six MCP tools.
- Native Rovo agent configuration.
- Node.js 26 runtime.
- ARM64 architecture.
- 256 MB function memory.
- Jira read and write scopes.
- Forge app storage scope.

The current development environment uses a seeded dataset
and the ATQA Jira project.

## 12. Known Architectural Limitations

- Manufacturing records are demonstration data.
- Fresh-install dataset initialization is not enabled.
- The dataset uses a bounded snapshot storage model.
- QA operation locks lack automated crash recovery.
- Registry lock release is not an atomic compare-and-delete.
- Jira issue creation is not a distributed transaction.
- Audit history is bounded and is not tamper-proof.
- Full issue-level authorization and production security
  requirements need further review.
- Native Rovo end-to-end operation remains unverified.
- No regulatory compliance certification is claimed.

All food safety decisions require qualified human QA review.

