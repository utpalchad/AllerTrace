# AllerTrace Testing and Verification

## 1. Testing Overview

AllerTrace was tested across deterministic analysis,
input validation, authorization, concurrency protection,
MCP integration and dashboard workflows.

Testing was conducted in a seeded Atlassian Forge
development environment.

## 2. Automated Testing

The recorded automated test run passed 52 of 52 tests.

Test suites cover:

- Allergen declaration parsing.
- External audit data redaction.
- QA request input validation.
- Specification input validation.
- Specification registry protection.
- Secure specification registration.

Run the automated tests:

    node --test tests/*.test.mjs

Run Forge validation:

    forge lint

Build the frontend:

    cd static/dashboard
    npm ci
    npm run build

## 3. Deterministic Impact Analysis

Baseline supplier declaration: milk.

| Proposed declaration | Affected products | Label reviews | QA actions |
| --- | ---: | ---: | ---: |
| milk | 3 | 0 | 0 |
| milk, sesame | 3 | 2 | 3 |
| milk, peanuts | 3 | 3 | 4 |
| milk, sesame, peanuts | 3 | 3 | 4 |
| none | 3 | 3 | 4 |

The results describe required review activities,
not regulatory compliance or food safety approval.

## 4. Concurrency Verification

Development-environment concurrency tests:

| Protection | Attempts | Successful claims | Rejected claims |
| --- | ---: | ---: | ---: |
| Confirmation consumption | 5 | 1 | 4 |
| QA operation lock | 10 | 1 | 9 |
| Specification registry lock | 10 | 1 | 9 |
| Total | 25 | 3 | 22 |

Registry testing also verified ownership protection,
legitimate release and subsequent lock reacquisition.

These tests do not establish correctness under every
possible distributed execution or failure condition.

## 5. Authorization Verification

A restricted Jira Viewer account was used to verify
read access and business-write restrictions.

All four direct protected resolver tests returned
WRITE_ACCESS_DENIED:

- prepareQACreation
- executeQACreation
- prepareSpecificationRegistration
- executeSpecificationRegistration

The Viewer dashboard regression checklist passed
11 of 11 manually verified checks.

These results are development verification,
not independent security certification.

## 6. External MCP Verification

All six exposed MCP tools were individually exercised:

- analyze-supplier-change
- simulate-allergen-change
- validate-qa-workflow
- get-dataset-statistics
- get-specification-history
- get-audit-history

External audit responses were verified to redact
actor account identifiers.

No business-write MCP tools are exposed.

Read-oriented operations may persist audit metadata.

Native Rovo end-to-end execution remains unverified.

## 7. Dashboard Regression Testing

The manually verified dashboard checklist passed
14 of 14 checks.

Coverage included:

- Command Centre navigation.
- Impact analysis.
- Interactive dependency graph.
- Product evidence chains.
- Secure QA creation previews.
- Specification history.
- Secure specification registration previews.
- Scenario simulation.
- QA workflow validation.
- Audit history.
- Access control.

## 8. Supporting Evidence

- [Automated test results](evidence/automated-tests.txt)
- [Forge lint results](evidence/forge-lint.txt)
- [Frontend build results](evidence/frontend-build.txt)
- [Registry concurrency results](evidence/registry-concurrency-results.json)
- [Viewer authorization results](evidence/viewer-authorization-results.json)

## 9. Testing Limitations

Current verification does not establish:

- Production-scale performance.
- Complete penetration testing coverage.
- Exactly-once distributed business execution.
- Comprehensive regulatory compliance.
- Fresh-install provisioning readiness.
- Native Rovo end-to-end functionality.

See [Limitations and Roadmap](LIMITATIONS.md)
for additional details.

AllerTrace supports qualified human QA decisions.
It does not grant food safety approval or authorize
product release.

