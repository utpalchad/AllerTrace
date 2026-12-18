# AllerTrace: Limitations and Production Roadmap

> Every change. Every dependency.

## 1. Current Product Status

AllerTrace is a functional hackathon prototype built
using Atlassian Forge, Jira and Model Context Protocol.

Implemented capabilities include:

- Deterministic supplier allergen impact analysis.
- Interactive manufacturing dependency visualization.
- Product-level evidence chains.
- Hypothetical scenario simulation.
- Live Jira QA workflow validation.
- Persistent proposed specification history.
- Human-confirmed QA task creation.
- Human-confirmed specification registration.
- Server-side permission verification.
- Confirmation replay protection.
- Operation-specific concurrency protection.
- Operational audit history.
- Six external MCP tools.
- Seven dashboard modules.

These capabilities were exercised in a seeded
development environment.

## 2. Manufacturing Data Limitations

The current dataset contains:

- One supplier.
- One defined ingredient.
- Four recipes.
- Four finished products.

The manufacturing records are demonstration data.

Some recipe ingredient references do not have
corresponding complete ingredient records.

The current dataset is not a comprehensive
manufacturing bill of materials.

Production adoption requires validated supplier data,
complete ingredient records, versioned recipes,
approved labels and reliable dependency relationships.

## 3. Dataset Provisioning

The demonstrated development installation contains
a previously initialized persistent dataset.

Fresh-install dataset initialization is currently
disabled through the exposed application interfaces.

A controlled provisioning workflow is required
before general distribution.

A successful installation alone does not guarantee
that manufacturing analysis is immediately available.

## 4. Regulatory Limitations

AllerTrace does not currently implement comprehensive
jurisdiction-specific allergen regulations.

The system does not independently verify:

- Supplier document authenticity.
- Manufacturing cross-contact risks.
- Allergen concentration thresholds.
- Laboratory testing results.
- Regulatory label compliance.
- Product release eligibility.

An absence of detected label discrepancies does not
establish that a product is safe.

Qualified human QA review remains mandatory.

## 5. Security and Reliability Limitations

Remaining engineering requirements include:

- Automated abandoned-lock recovery.
- Atomic ownership-conditional registry release.
- Distributed operation reconciliation.
- Broader cross-account authorization testing.
- Comprehensive issue-level authorization review.
- External MCP authorization assessment.
- Independent penetration testing.
- Production-scale load testing.
- Dependency security assessment.

Jira issue creation and Forge KVS updates are not
a single distributed transaction.

Exactly-once business execution is not guaranteed.

## 6. Audit Limitations

Operational audit records support traceability,
investigation and development verification.

The current audit implementation:

- Uses bounded history scans.
- May return truncated results.
- Does not guarantee coverage of every early rejection.
- Is not immutable or tamper-proof.
- Does not constitute a certified compliance ledger.

Production deployment requires retention policies,
stronger audit integrity and monitoring infrastructure.

## 7. AI and MCP Limitations

External MCP operation was demonstrated using
authenticated development clients.

Six read-oriented tools are exposed.

The native Rovo agent is declared in the manifest,
but native Rovo end-to-end execution remains unverified.

Automatic agent skill discovery is client-dependent.

A fully autonomous single-prompt workflow is not
claimed to have passed without intervention.

AI-generated explanations may contain errors.

Deterministic backend results and actual evidence
references should remain the authoritative basis
for analytical conclusions.

## 8. Scalability Limitations

The current implementation uses a bounded
manufacturing dataset snapshot stored in Forge KVS.

Production-scale adoption requires evaluation of:

- Dataset partitioning.
- Efficient dependency indexing.
- Incremental manufacturing updates.
- Pagination and large result sets.
- Forge execution and storage limits.
- Graph visualization performance.
- Multi-factory manufacturing relationships.

Large-scale performance has not been established.

## 9. Production Roadmap

### Phase 1: Functional Prototype

Status: Implemented and development-tested.

- Deterministic impact analysis.
- Manufacturing evidence chains.
- Jira QA workflow integration.
- Secure business-write workflows.
- Persistent specification history.
- External MCP integration.
- Enterprise-style dashboard.

### Phase 2: Production Hardening

Status: Proposed.

- Controlled dataset provisioning.
- Automated lock recovery.
- Distributed reconciliation workflows.
- Stronger authorization boundaries.
- Improved audit integrity.
- Automated browser regression testing.
- Independent security assessment.
- Native Rovo end-to-end verification.

### Phase 3: Enterprise Integration

Status: Future development.

- ERP and manufacturing system integration.
- Supplier document ingestion.
- Human-verified document extraction.
- Versioned bills of materials.
- Multi-factory manufacturing support.
- Larger dependency datasets.
- Supplier change notifications.

### Phase 4: Regulatory Intelligence

Status: Long-term vision.

- Jurisdiction-specific allergen rules.
- Versioned regulatory knowledge.
- Cross-contact risk documentation.
- Qualified reviewer approval workflows.
- Regulatory evidence exports.
- Proactive supplier change monitoring.
- Cross-factory dependency intelligence.

These roadmap items are proposed capabilities,
not currently implemented features.

## 10. Responsible Product Positioning

AllerTrace is designed to help manufacturing teams
understand the downstream consequences of supplier
allergen specification changes.

It supports human decision-making through deterministic
analysis, evidence preservation and controlled workflows.

It does not replace qualified food safety professionals.

No regulatory compliance certification, independent
security certification or production readiness
certification is claimed.

Food safety approval and product release authorization
remain outside the application's supported capabilities.

