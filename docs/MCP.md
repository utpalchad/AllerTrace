# AllerTrace MCP Integration

> Domain intelligence for AI agents. Deterministic results.
> Human-governed business operations.

## 1. Overview

AllerTrace exposes six specialized Model Context Protocol
(MCP) tools through Atlassian Forge.

These tools allow external AI agents to investigate supplier
allergen changes, compare hypothetical scenarios, retrieve
manufacturing evidence, and verify live Jira QA workflows.

The agent interprets natural-language requests.
The backend performs deterministic dependency calculations.

No model training or LLM-based dependency calculation
is required.

## 2. Connection

Development MCP endpoint:

```
https://mcp.atlassian.com/forge/2e82c0fb-cb5b-4765-8dda-bd2dbc2aeb49
```

Transport: Streamable HTTP.

Authentication is handled through the Atlassian MCP
authentication flow supported by the client.

Access depends on installation, authentication,
environment availability, and applicable permissions.

Never commit authentication tokens or credentials.

## 3. MCP Inspector

The server can be inspected using:

```powershell
npx.cmd -y @modelcontextprotocol/inspector --server-url https://mcp.atlassian.com/forge/2e82c0fb-cb5b-4765-8dda-bd2dbc2aeb49 --transport http
```

Complete the authentication flow and discover the tools.

Actual exposed tool names may contain environment-specific
prefixes and suffixes.

Always discover the current tool schemas before invocation.

## 4. Tool Inventory

| Tool | Required arguments |
|---|---|
| analyze-supplier-change | supplierId, ingredientId, newAllergens |
| simulate-allergen-change | supplierId, ingredientId, scenarios |
| validate-qa-workflow | supplierId, ingredientId, newAllergens |
| get-dataset-statistics | None |
| get-specification-history | supplierId, ingredientId |
| get-audit-history | None; optional filters supported |

All six tools are read-oriented with respect to manufacturing
and Jira business data.

Some analysis tools persist operational audit metadata.

## 5. Analyze Supplier Change

Tool: analyze-supplier-change

Purpose:

Identify affected recipes, finished products, label
discrepancies, evidence chains, and required QA actions.

Example arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "newAllergens": "milk, sesame"
}
```

Verified demonstration results:

- Affected recipes: 3
- Affected products: 3
- Products requiring label review: 2
- Required QA actions: 3

The declaration must represent the complete proposed
allergen declaration, not only newly added allergens.

## 6. Simulate Allergen Change

Tool: simulate-allergen-change

Purpose:

Compare hypothetical supplier declarations without
modifying manufacturing records or Jira issues.

Example arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "scenarios": "milk; milk, sesame; milk, peanuts; milk, sesame, peanuts; none"
}
```

Supported format:

- Between two and ten scenarios.
- Separate scenarios using semicolons.
- Separate allergens using commas.
- Use none for an empty declaration.

Verified demonstration comparison:

| Declaration | Label reviews | QA actions |
|---|---:|---:|
| milk | 0 | 0 |
| milk, sesame | 2 | 3 |
| milk, peanuts | 3 | 4 |
| milk, sesame, peanuts | 3 | 4 |
| none | 3 | 4 |

Lower QA workload does not imply lower food safety risk.

## 7. Validate QA Workflow

Tool: validate-qa-workflow

Purpose:

Retrieve current Jira review-task statuses associated
with the exact proposed supplier change.

Example arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "newAllergens": "milk, sesame"
}
```

Results distinguish:

- Completed tasks.
- Pending tasks.
- In-progress tasks.
- Missing tasks.
- Unknown statuses.
- Verification failures.
- Outstanding blockers.
- Completion percentage.

The validator does not create or transition Jira issues.

Completed Jira tasks do not establish regulatory approval
or authorize product release.

## 8. Get Dataset Statistics

Tool: get-dataset-statistics

Example arguments:

```json
{}
```

The tool reports persistent dataset information.

The seeded demonstration dataset contains:

| Entity | Count |
|---|---:|
| Suppliers | 1 |
| Ingredients | 1 |
| Recipes | 4 |
| Finished products | 4 |

All seeded records are demonstration data.

## 9. Get Specification History

Tool: get-specification-history

Example arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104"
}
```

The tool distinguishes the current baseline from
registered proposed revisions.

Demonstrated specification history:

| Version | Declaration | State |
|---|---|---|
| 1.2 | milk | Current baseline |
| 1.3 | milk, sesame | Proposed |
| 1.4 | milk, peanuts | Proposed |
| 1.5 | milk, peanuts, sesame | Proposed |

Proposed revisions remain inactive and pending review.

Source references do not prove document authenticity.

## 10. Get Audit History

Tool: get-audit-history

Optional arguments:

| Parameter | Type |
|---|---|
| supplierId | string |
| ingredientId | string |
| operation | string |
| limit | integer, 1 to 100 |

Example arguments:

```json
{
  "supplierId": "SUP-104",
  "ingredientId": "ING-104",
  "limit": 20
}
```

The tool retrieves persistent operational evidence.

External responses redact actor account identifiers.

Agents must preserve exact event identifiers,
timestamps, execution identifiers and outcomes.

Incomplete scans and truncated results must be disclosed.

Audit records are not a tamper-proof compliance ledger.

## 11. Agent Skill

The repository includes skill.md, a domain-specific
instruction file for compatible AI agent workflows.

The skill defines:

- Tool discovery requirements.
- Manufacturing investigation workflows.
- Strict argument formatting.
- Evidence preservation rules.
- Scenario comparison instructions.
- Write-operation boundaries.
- Food safety limitations.

The skill was supplied explicitly to an external agent
during development verification.

Automatic skill discovery is client-dependent and is
not claimed to have been verified.

## 12. Example Agent Prompts

### Supplier change investigation

Investigate supplier SUP-104 and ingredient ING-104.
Retrieve the current specification baseline and analyze
a proposed complete declaration of milk and sesame.
Report affected products, label discrepancies, evidence
chains and required QA actions.

### Scenario comparison

Compare milk, milk and sesame, milk and peanuts,
milk with sesame and peanuts, and an empty declaration.
Use the correct scenario argument format.
Compare QA workload without ranking food safety.

### Live QA verification

Validate the Jira QA workflow for SUP-104, ING-104,
and the exact declaration milk, sesame.
Report real issue keys, statuses and outstanding blockers.

### Specification audit investigation

Retrieve the specification history for SUP-104 and ING-104.
Retrieve associated audit events.
Distinguish the active baseline from proposed revisions.
Preserve exact event identifiers and disclose incomplete
or truncated results.

## 13. Business Write Governance

External MCP tools cannot:

- Create Jira QA issues.
- Register proposed specifications.
- Initialize the manufacturing dataset.
- Activate supplier specifications.
- Modify allergen labels.
- Approve food safety decisions.
- Authorize product release.

Authorized dashboard users can prepare and explicitly
confirm supported business-write operations.

Conversational approval does not authorize a write.

## 14. Development Verification

External MCP operation was demonstrated using MCP Inspector
and an authenticated GitHub Copilot workflow.

Verification included:

- Six exposed read-oriented tools.
- Deterministic supplier impact results.
- Hypothetical scenario comparison.
- Live Jira workflow verification.
- Persistent specification history.
- External audit actor identifier redaction.
- Absence of exposed business-write tools.

Individual tools were exercised during development.
A complete single-prompt autonomous workflow is not
claimed to have passed without intervention.

The native Rovo agent is declared in manifest.yml.
Native Rovo end-to-end execution remains unverified.

## 15. Safety and Deployment Limitations

AllerTrace is a hackathon prototype using seeded
manufacturing demonstration data.

Fresh-install dataset initialization is currently disabled.
The existing seeded development installation is required
for the demonstrated manufacturing workflows.

MCP responses are decision-support information, not
regulatory certification or food safety approval.

Qualified human QA review remains mandatory.

