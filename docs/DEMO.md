# AllerTrace Demonstration Guide

> Every change. Every dependency.

## 1. Demonstration Objective

Demonstrate how a supplier allergen specification change
can be translated into deterministic manufacturing impact
analysis, traceable evidence, human-governed QA workflows,
and external AI agent intelligence.

## 2. Prerequisites

- Existing seeded AllerTrace development installation.
- Authenticated Jira account.
- Access to the ATQA project.
- Appropriate permissions for protected operations.
- Authenticated external MCP client.
- Access to the repository agent skill.

Fresh-install dataset initialization is currently disabled.

## 3. Demonstration Dataset

Supplier: Northstar Seasonings Ltd.
Supplier ID: SUP-104

Ingredient: Mediterranean Seasoning Blend
Ingredient ID: ING-104

Current specification version: 1.2
Current allergen declaration: milk

Proposed declaration: milk, sesame

All manufacturing records are demonstration data.

## 4. Scene One: Command Centre

Open the AllerTrace dashboard in Jira.

Show the Command Centre, dataset information,
navigation and available analytical workflows.

Explain that AllerTrace connects supplier specification
changes to downstream manufacturing dependencies.

## 5. Scene Two: Impact Analysis

Open Impact Analysis.

Enter:

- Supplier: SUP-104
- Ingredient: ING-104
- Proposed allergens: milk, sesame

Run the analysis.

Expected results:

- Three affected recipes.
- Three affected finished products.
- Two products requiring label review.
- Three required QA actions.

Inspect the dependency graph.

Select Spiced Tomato Chips and Garden Crackers.

Show the supplier specification, ingredient,
recipe and label evidence references.

Explain why Herb Dip Mix has no detected new
label mismatch for this scenario.

Do not describe the product as certified safe.

## 6. Scene Three: Human-Governed QA

Open the secure QA creation workflow.

Show the calculated action preview.

Explain:

- Server-side authorization.
- Explicit human confirmation.
- Expiring confirmation tokens.
- Replay protection.
- Deterministic issue fingerprints.
- Concurrency protection.

The existing demonstration environment already
contains the following review tasks:

- ATQA-1: Supplier specification review.
- ATQA-2: Spiced Tomato Chips label review.
- ATQA-3: Garden Crackers label review.

Open QA Workflow and inspect the current statuses.

Do not create unnecessary duplicate tasks merely
to reproduce a previously demonstrated write.

If the operation has already been completed,
show the existing tasks and explain duplicate protection.

## 7. Scene Four: Scenario Simulation

Open Scenario Simulation.

Compare these complete declarations:

milk; milk, sesame; milk, peanuts; milk, sesame, peanuts; none

Expected demonstration results:

| Declaration | Label reviews | QA actions |
|---|---:|---:|
| milk | 0 | 0 |
| milk, sesame | 2 | 3 |
| milk, peanuts | 3 | 4 |
| milk, sesame, peanuts | 3 | 4 |
| none | 3 | 4 |

Show the comparison chart and ranked workload matrix.

Explain that the simulation compares review workload,
not relative food safety.

## 8. Scene Five: External MCP Agent

Open an authenticated external MCP client.

Discover the actual exposed tool names and schemas.

Provide the repository skill.md where supported.

Suggested demonstration prompt:

Investigate supplier SUP-104 and ingredient ING-104.
Retrieve the current specification baseline.
Analyze the complete proposed declaration milk, sesame.
Report affected products, label discrepancies,
evidence chains and required QA actions.
Do not perform business writes.

Inspect the actual tool invocation and returned results.

Expected impact:

- Three affected products.
- Two label reviews.
- Three required QA actions.

Use separate follow-up prompts if necessary.

Do not fabricate tool responses or present manually
written results as live agent execution.

## 9. Scene Six: Specification History

Open Specification History.

Show the active baseline and proposed revisions.

| Version | Declaration | State |
|---|---|---|
| 1.2 | milk | Current baseline |
| 1.3 | milk, sesame | Proposed |
| 1.4 | milk, peanuts | Proposed |
| 1.5 | milk, peanuts, sesame | Proposed |

Confirm that proposed revisions remain inactive.

Explain that recording a proposed specification
does not approve it or replace the baseline.

## 10. Scene Seven: Audit Intelligence

Open Audit Intelligence.

Filter for the demonstration supplier and ingredient.

Inspect available successful and rejected operation events.

Show actual event identifiers, timestamps, execution
channels and outcomes.

Explain that external audit responses redact
actor account identifiers.

Avoid exposing private account information
in screenshots or recordings.

## 11. Scene Eight: Access Control

Open Access Control.

Show the effective permissions of the current account.

Explain the distinction between analytical reads,
QA creation and specification registration.

Previously recorded Restricted Viewer verification
denied all four protected backend write invocations.

Supporting evidence is available in docs/evidence.

## 12. Engineering Evidence

The development verification recorded:

- 52 passing automated tests.
- Four passing direct backend authorization tests.
- Eleven passing Restricted Viewer regression checks.
- Fourteen passing dashboard regression checks.
- Twenty-five concurrent claim attempts across three tests.
- Twenty-two competing claims rejected.
- Six individually exercised MCP tools.
- No exposed MCP business-write tools.

These results are development evidence, not independent
security or regulatory certification.

## 13. Suggested Recording Sequence

00:00 - Introduce the supplier allergen change.
00:20 - Demonstrate impact analysis and traceability.
00:55 - Explain secure QA workflows and existing Jira tasks.
01:20 - Demonstrate scenario simulation.
01:45 - Demonstrate authenticated external MCP execution.
02:25 - Present audit and authorization evidence.
02:45 - Deliver the closing product message.

This three-minute sequence is a proposed recording plan,
subject to official submission requirements.

## 14. Recording Safety Checklist

Before recording:

- Confirm the existing seeded installation works.
- Verify current Jira task statuses.
- Authenticate the MCP client.
- Confirm the six tools are discoverable.
- Close unrelated browser tabs.
- Hide credentials and authentication tokens.
- Hide personal email addresses and account identifiers.
- Disable unrelated desktop notifications.
- Verify screen recording and microphone quality.

Do not display raw confirmation tokens.

Do not make unnecessary changes to the live demonstration
dataset or existing QA tasks.

## 15. Closing Message

AllerTrace transforms supplier allergen changes into
deterministic manufacturing impact intelligence,
traceable evidence, and human-governed QA workflows.

External AI agents can investigate the consequences.
Authorized humans retain control over business execution.

Every change. Every dependency.

## 16. Responsible Demonstration

AllerTrace is a hackathon prototype using demonstration
manufacturing records.

Native Rovo end-to-end execution remains unverified.

The system does not provide regulatory certification,
food safety approval, or product release authorization.

Qualified human QA review remains mandatory.

