# AllerTrace | Judge Evaluation Guide

> Every change. Every dependency.

Evidence-driven allergen change intelligence for food manufacturing.

## Evaluation overview

| Experience | Estimated time |
| --- | --- |
| Core impact analysis | 2 minutes |
| Native Rovo AI | 2 minutes |
| Jira QA workflow | 2 minutes |
| Advanced manufacturing sandbox | 3 minutes |
| External MCP | 2 minutes |
| Total | Approximately 11 minutes |

## 1. First-time setup

Open AllerTrace from the Jira Apps menu.

If the application is not initialized:

1. Configure an existing Jira QA project.
2. Use an authorized administrator account.
3. Initialize the synthetic demonstration dataset.
4. Open the Command Centre.

The configured Jira project should support Task issue creation.

## 2. Core manufacturing intelligence

Open Impact Analysis.

Enter:

- Supplier: SUP-104
- Ingredient: ING-104
- Proposed declaration: milk, sesame

Expected results:

| Metric | Expected |
| --- | ---: |
| Affected recipes | 3 |
| Affected products | 3 |
| Label reviews | 2 |
| Required QA actions | 3 |

Inspect the interactive dependency graph.

Expected product findings:

- SKU-301: Spiced Tomato Chips requires label review.
- SKU-302: Garden Crackers requires label review.
- SKU-303: Herb Dip Mix already declares sesame.

No detected mismatch does not establish food safety.

## 3. Native Rovo AI

Open Rovo and select AllerTrace AI.

### Test R1: Deterministic impact analysis

Enter:

> Analyze supplier SUP-104 and ingredient ING-104 with the proposed allergen declaration milk, sesame. Explain affected products, label discrepancies and supporting evidence.

Expected: Three affected products, two label reviews and three required QA actions.

### Test R2: Scenario comparison

Enter:

> Compare the complete allergen declarations milk; milk, sesame; milk, peanuts; milk, sesame, peanuts for supplier SUP-104 and ingredient ING-104.

Expected:

| Declaration | Label reviews | Required QA actions |
| --- | ---: | ---: |
| Milk | 0 | 0 |
| Milk, sesame | 2 | 3 |
| Milk, peanuts | 3 | 4 |
| Milk, sesame, peanuts | 3 | 4 |

### Test R3: Live Jira intelligence

Enter:

> Validate the current Jira QA workflow for SUP-104 and ING-104 with the proposed declaration milk, sesame. Distinguish completed, pending and missing tasks.

Expected: Live Jira task statuses for the exact proposed change.

Results depend on the tasks created in the evaluation environment.

Rovo requires access to an enabled tenant.

## 4. Human-supervised Jira automation

Return to Impact Analysis.

Analyze milk, sesame.

Prepare the QA creation plan.

Review the proposed actions and explicitly confirm creation.

On a fresh initialized environment with sufficient permissions,
three Jira tasks should be created.

If the same operation was already completed, the application
should identify the existing operation rather than create a
second set of tasks.

Open the Jira project and inspect the issues.

Move one issue to Done and return to QA Workflow.

Verify that the workflow reflects the current Jira statuses.

Completed tasks do not authorize product release.

## 5. Advanced manufacturing sandbox

Open Manufacturing Data.

Upload the five files from demo-data/everfield:

- suppliers.csv
- ingredients.csv
- recipes.csv
- recipeIngredients.csv
- products.csv

Preview the dataset.

Expected:

| Record type | Count |
| --- | ---: |
| Suppliers | 5 |
| Ingredients | 15 |
| Recipes | 10 |
| Products | 20 |
| Relationships | 29 |

Prepare secure import and confirm isolated storage.

Copy the returned dataset identifier.

Load it in Dataset Sandbox.

Select:

- Supplier: SUP-501
- Ingredient: ING-501

### Test S1: Allergen introduction

Proposed declaration: milk, sesame

Expected:

- Five affected recipes.
- Ten affected products.
- Eight label reviews.
- Nine proposed QA actions.

### Test S2: Allergen removal

Proposed declaration: none

Expected:

- Five affected recipes.
- Ten affected products.
- Ten unaffected products.
- Ten label reviews.
- Eleven proposed QA actions.
- Four products retaining milk through alternative ingredients.

Inspect retained milk evidence from milk powder and cheese powder.

### Test S3: No declaration change

Proposed declaration: milk

Expected:

- Zero change-related label reviews.
- Zero proposed QA actions.

### Test S4: Invalid input

Proposed declaration: milk and sesame

Expected: Validation rejection.

### Test S5: Evidence export

Run the removal scenario again.

Download the HTML assessment report and JSON evidence.

Open the HTML file in a browser.

Use the browser Print function to save it as PDF if desired.

Staged analysis must not create live Jira tasks or replace the
active manufacturing dataset.

## 6. External Atlassian MCP

AllerTrace exposes six read-oriented tools:

- analyze-supplier-change
- simulate-allergen-change
- validate-qa-workflow
- get-dataset-statistics
- get-specification-history
- get-audit-history

Connect a compatible authenticated MCP client to the
application's Forge MCP endpoint.

Discover the available tool schemas before invocation.

Example analysis arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "newAllergens": "milk, sesame"
}
```

Expected: The same deterministic manufacturing impact
as the dashboard and native Rovo agent.

The tools do not expose business-write operations.

## 7. Governance

Open Access Control and Audit Intelligence.

Inspect the server-verified permission information
and recorded operational evidence.

The application uses:

- Server-side authorization.
- Explicit confirmation for business writes.
- Account-bound confirmation tokens.
- Single-use token consumption.
- Plan fingerprints.
- Atomic operation claims.
- Redacted external audit responses.

## 8. Verification summary

- 161 automated tests passed.
- Zero automated test failures.
- Frontend production build successful.
- Forge lint reported no issues.
- Native Rovo workflows exercised.
- Six external MCP tools verified.
- HTML and JSON downloads verified.
- Two development installations exercised.

## 9. Safety boundaries

AllerTrace is a human-supervised QA decision-support prototype.

It does not establish regulatory compliance, automatically
approve allergen label removal, authorize product release
or replace qualified food safety professionals.

All demonstration manufacturing records are fictional.

## Closing

AllerTrace connects supplier changes, manufacturing
dependencies, conversational intelligence and operational
QA workflows inside the Atlassian ecosystem.

Every change. Every dependency.
