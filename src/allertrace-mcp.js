// ALLERTRACE - Supplier Change Impact Engine
// Initial prototype uses clearly identified demo data.
// No AI is used for dependency calculations.
import api, { route } from "@forge/api";
import { createHash } from "node:crypto";
import {
    initializeDataset,
    getDatasetStatistics,
    getStoredDataset
} from "./storage.js";
const DEMO_DATA = {
  suppliers: [
    {
      id: "SUP-104",
      name: "Northstar Seasonings Ltd."
    }
  ],

  ingredients: [
    {
      id: "ING-104",
      name: "Mediterranean Seasoning Blend",
      supplierId: "SUP-104",
      currentSpecVersion: "1.2",
      currentAllergens: ["milk"],
      sourceReference: "SUPPLIER-SPEC-SUP-104-v1.2"
    }
  ],

  recipes: [
    {
      id: "REC-201",
      name: "Spiced Tomato Chips",
      ingredientIds: ["ING-104", "ING-201"]
    },
    {
      id: "REC-202",
      name: "Garden Crackers",
      ingredientIds: ["ING-104", "ING-202"]
    },
    {
      id: "REC-203",
      name: "Herb Dip Mix",
      ingredientIds: ["ING-104", "ING-203"]
    },
    {
      id: "REC-204",
      name: "Smoky Corn Puffs",
      ingredientIds: ["ING-204"]
    }
  ],

  products: [
    {
      id: "SKU-301",
      name: "Spiced Tomato Chips",
      recipeId: "REC-201",
      labelVersion: "LBL-301-v2",
      declaredAllergens: ["milk"]
    },
    {
      id: "SKU-302",
      name: "Garden Crackers",
      recipeId: "REC-202",
      labelVersion: "LBL-302-v3",
      declaredAllergens: ["milk", "wheat"]
    },
    {
      id: "SKU-303",
      name: "Herb Dip Mix",
      recipeId: "REC-203",
      labelVersion: "LBL-303-v1",
      declaredAllergens: ["milk", "sesame"]
    },
    {
      id: "SKU-304",
      name: "Smoky Corn Puffs",
      recipeId: "REC-204",
      labelVersion: "LBL-304-v1",
      declaredAllergens: ["soy"]
    }
  ]
};


// Convert the supplied allergen string into a normalized list.
export function parseAllergens(value) {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 500
    ) {
        throw new Error(
            "Enter a valid comma-separated allergen declaration."
        );
    }

    const raw = value.trim().toLowerCase();

    if (/^(none|no allergens)$/.test(raw)) {
        return [];
    }

    const parts = raw.split(",").map(
        item => item.trim()
    );

    if (parts.length > 30) {
        throw new Error(
            "A maximum of 30 allergens is supported."
        );
    }

    for (const item of parts) {
        if (
            !item ||
            item === "none" ||
            item === "no allergens" ||
            /\b(and|or)\b/i.test(item) ||
            !/^[a-z][a-z0-9 -]{0,59}$/.test(item)
        ) {
            throw new Error(
                "Invalid or ambiguous allergen declaration. " +
                "Separate individual allergens with commas. " +
                "Example: milk, sesame, peanuts. " +
                "Use 'none' only as a standalone declaration."
            );
        }
    }

    return [...new Set(parts)];
}


// Main deterministic impact-analysis function.
async function loadManufacturingDataset() {
    const record = await getStoredDataset();

    if (!record) {
        throw new Error(
            "Manufacturing database is not initialized. Run initialize-dataset first."
        );
    }

    return record;
}

export function calculateSupplierImpact(supplierId, ingredientId, newAllergens, datasetRecord) {
  const dataset = datasetRecord.dataset;
  const supplier = dataset.suppliers.find(
    item => item.id === supplierId
  );

  if (!supplier) {
    throw new Error(`Unknown supplier: ${supplierId}`);
  }

  const ingredient = dataset.ingredients.find(
    item => item.id === ingredientId
  );

  if (!ingredient) {
    throw new Error(`Unknown ingredient: ${ingredientId}`);
  }

  if (ingredient.supplierId !== supplierId) {
    throw new Error(
      "The supplied ingredient does not belong to this supplier."
    );
  }

  const previousAllergens = ingredient.currentAllergens;

  const addedAllergens = newAllergens.filter(
    allergen => !previousAllergens.includes(allergen)
  );

  const removedAllergens = previousAllergens.filter(
    allergen => !newAllergens.includes(allergen)
  );

  // Find every recipe that uses the changed ingredient.
  const affectedRecipes = dataset.recipes.filter(
    recipe => recipe.ingredientIds.includes(ingredientId)
  );

  const affectedRecipeIds = new Set(
    affectedRecipes.map(recipe => recipe.id)
  );

  // Find every finished product using an affected recipe.
  const affectedProducts = dataset.products
    .filter(product => affectedRecipeIds.has(product.recipeId))
    .map(product => {
      const recipe = affectedRecipes.find(
        item => item.id === product.recipeId
      );

      const missingNewAllergens = addedAllergens.filter(
        allergen => !product.declaredAllergens.includes(allergen)
      );

      const removedAllergensStillOnLabel = removedAllergens.filter(
        allergen => product.declaredAllergens.includes(allergen)
      );

      const labelReviewRequired =
        missingNewAllergens.length > 0 ||
        removedAllergensStillOnLabel.length > 0;

      let labelReviewStatus = "NO_MISMATCH_DETECTED";

      if (
        missingNewAllergens.length > 0 &&
        removedAllergensStillOnLabel.length > 0
      ) {
        labelReviewStatus = "ADDITION_AND_REMOVAL_REVIEW";
      } else if (missingNewAllergens.length > 0) {
        labelReviewStatus = "MISSING_NEW_ALLERGEN_DECLARATION";
      } else if (removedAllergensStillOnLabel.length > 0) {
        labelReviewStatus = "VERIFY_REMOVAL_BEFORE_LABEL_CHANGE";
      }

      return {
        productId: product.id,
        productName: product.name,
        recipeId: recipe.id,
        recipeName: recipe.name,
        labelVersion: product.labelVersion,

        existingLabelAllergens: product.declaredAllergens,

        missingNewAllergens,
        removedAllergensStillOnLabel,

        labelReviewRequired,
        labelReviewStatus,

        evidence: {
          supplierSpecification: ingredient.sourceReference,
          ingredientId: ingredient.id,
          recipeId: recipe.id,
          labelReference: product.labelVersion
        }
      };
    });

  const productsRequiringLabelReview = affectedProducts.filter(
    product => product.labelReviewRequired
  );

  
const hasDeclarationChange =
    addedAllergens.length > 0 ||
    removedAllergens.length > 0;

const qaActions = [];

if (hasDeclarationChange) {
    qaActions.push({
        actionId: datasetRecord.dataMode === "STAGED_MANUFACTURING_DATA" ? `QA-${supplierId}-${ingredientId}-SPEC` : "QA-SUPPLIER-104",
        type: "SUPPLIER_SPECIFICATION_REVIEW",
        description: "Verify the revised supplier ingredient specification.",
        status: "OPEN"
    });
}


  for (const product of productsRequiringLabelReview) {
    qaActions.push({
      actionId: `QA-${product.productId}-LABEL`,
      type: "PRODUCT_LABEL_REVIEW",
      productId: product.productId,
      description: `Review label ${product.labelVersion} for ${product.productName}.`,
      status: "OPEN"
    });
  }

  let status = "NO_DECLARATION_CHANGE_DETECTED";

  if (addedAllergens.length > 0 || removedAllergens.length > 0) {
    status = "HUMAN_QA_REVIEW_REQUIRED";
  }

  return {
    success: true,

    dataMode: datasetRecord.dataMode,
    datasetVersion: datasetRecord.datasetVersion,
    storageProvider: "ATLASSIAN_FORGE_KVS",
    generatedAt: new Date().toISOString(),

    status,

    supplier: {
      id: supplier.id,
      name: supplier.name
    },

    ingredient: {
      id: ingredient.id,
      name: ingredient.name
    },

    specificationComparison: {
      previousVersion: ingredient.currentSpecVersion,
      proposedVersion: `${ingredient.currentSpecVersion}-PROPOSED`,
      previousAllergens,
      proposedAllergens: newAllergens,
      addedAllergens,
      removedAllergens
    },

    impactSummary: {
      affectedRecipeCount: affectedRecipes.length,
      affectedProductCount: affectedProducts.length,
      productsRequiringLabelReview:
        productsRequiringLabelReview.length,
      openQAActionCount: qaActions.length
    },

    affectedProducts,

    requiredQAActions: qaActions,

    safetyNotice:
      "Prototype analysis using seeded demo data. " +
      "Every result requires qualified human review. " +
      "This output is not a food-safety clearance or regulatory determination."
  };
}


// Forge MCP action handler.
export async function analyzeSupplierChange(payload = {}) {
  try {
    const supplierId =
      typeof payload.supplierId === "string"
        ? payload.supplierId.trim().toUpperCase()
        : "";

    const ingredientId =
      typeof payload.ingredientId === "string"
        ? payload.ingredientId.trim().toUpperCase()
        : "";

    if (!supplierId || !ingredientId) {
      throw new Error("Both supplierId and ingredientId are required.");
    }

    const newAllergens = parseAllergens(payload.newAllergens);

    const datasetRecord = await loadManufacturingDataset();

    return calculateSupplierImpact(
      supplierId,
      ingredientId,
      newAllergens,
      datasetRecord
    );

  } catch (error) {
    console.error("AllerTrace analysis failed:", error);

    return {
      success: false,
      error: error.message || "An unexpected analysis error occurred."
    };
  }
}

 
// ==========================================
// ALLERTRACE - Jira QA Issue Creation Engine
// ==========================================

import { getQAProjectKey } from "./project-config.js";

// Generate a stable identifier for each QA action.
function generateActionFingerprint(analysis, action) {
  const identity = JSON.stringify({
    supplierId: analysis.supplier.id,
    ingredientId: analysis.ingredient.id,
    previousVersion:
      analysis.specificationComparison.previousVersion,
    proposedAllergens: [
      ...analysis.specificationComparison.proposedAllergens
    ].sort(),
    actionId: action.actionId
  });

  return "allertrace-" + createHash("sha256")
    .update(identity)
    .digest("hex")
    .slice(0, 24);
}


// Convert plain text into Atlassian Document Format.
function createADF(lines) {
  return {
    type: "doc",
    version: 1,
    content: lines.map(line => ({
      type: "paragraph",
      content: line
        ? [{ type: "text", text: String(line) }]
        : []
    }))
  };
}


// Search Jira for an existing QA action.
async function findExistingIssue(fingerprint, jiraClient = api.asApp()) {
  const QA_PROJECT_KEY = await getQAProjectKey();
  const jql =
    `project = "${QA_PROJECT_KEY}" AND labels = "${fingerprint}"`;

  const response = await jiraClient.requestJira(
    route`/rest/api/3/search/jql`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        jql,
        maxResults: 2,
        fields: ["summary", "status", "labels", "project"]
      })
    }
  );

  if (!response.ok) {
    throw new Error(
      `Jira search failed (${response.status}): ` +
      await response.text()
    );
  }

  const data = await response.json();

  if (!Array.isArray(data.issues)) {
    throw new Error("INVALID_JIRA_SEARCH_RESPONSE");
  }

  if (
    data.issues.length > 1 ||
    data.nextPageToken ||
    data.isLast === false
  ) {
    throw new Error("AMBIGUOUS_JIRA_TASK_MATCH");
  }

  if (data.issues.length === 0) {
    return null;
  }

  const issue = data.issues[0];

  if (
    typeof issue.key !== "string" ||
    !issue.key.startsWith(QA_PROJECT_KEY + "-") ||
    issue.fields?.project?.key !== QA_PROJECT_KEY ||
    !Array.isArray(issue.fields?.labels) ||
    !issue.fields.labels.includes(fingerprint)
  ) {
    throw new Error("JIRA_TASK_IDENTITY_MISMATCH");
  }

  return issue;
}


// Generate the evidence-rich Jira description.
function buildQADescription(analysis, action) {
  const comparison = analysis.specificationComparison;

  const formatList = items =>
    items.length ? items.join(", ") : "None";

  const lines = [
    "ALLERTRACE | FOOD SAFETY QA REVIEW",
    "",
    "ACTION REQUIRED",
    action.description,
    "",
    "SUPPLIER SPECIFICATION CHANGE",
    `Supplier: ${analysis.supplier.name}`,
    `Supplier ID: ${analysis.supplier.id}`,
    `Ingredient: ${analysis.ingredient.name}`,
    `Ingredient ID: ${analysis.ingredient.id}`,
    `Previous version: ${comparison.previousVersion}`,
    `Proposed version: ${comparison.proposedVersion}`,
    "",
    `Previous allergens: ${formatList(comparison.previousAllergens)}`,
    `Proposed allergens: ${formatList(comparison.proposedAllergens)}`,
    `Added allergens: ${formatList(comparison.addedAllergens)}`,
    `Removed allergens: ${formatList(comparison.removedAllergens)}`,
    "",
    "IMPACT SUMMARY",
    `Affected recipes: ${analysis.impactSummary.affectedRecipeCount}`,
    `Affected products: ${analysis.impactSummary.affectedProductCount}`,
    `Labels requiring review: ${analysis.impactSummary.productsRequiringLabelReview}`
  ];

  const products = action.productId
    ? analysis.affectedProducts.filter(
        product => product.productId === action.productId
      )
    : analysis.affectedProducts;

  for (const product of products) {
    lines.push(
      "",
      "PRODUCT TRACEABILITY",
      `Product: ${product.productName}`,
      `SKU: ${product.productId}`,
      `Recipe: ${product.recipeId}`,
      `Label version: ${product.labelVersion}`,
      `Existing label allergens: ${formatList(product.existingLabelAllergens)}`,
      `Missing allergens: ${formatList(product.missingNewAllergens)}`,
      `Removed allergens still declared: ${formatList(product.removedAllergensStillOnLabel)}`,
      `Review status: ${product.labelReviewStatus}`,
      "",
      "EVIDENCE CHAIN",
      `${product.evidence.supplierSpecification} -> ` +
      `${product.evidence.ingredientId} -> ` +
      `${product.evidence.recipeId} -> ` +
      `${product.productId} -> ` +
      `${product.evidence.labelReference}`
    );
  }

  lines.push(
    "",
    "QA ACCEPTANCE CRITERIA",
    "1. Verify the revised supplier specification.",
    "2. Confirm allergen information against approved records.",
    "3. Assess affected recipes and finished products.",
    "4. Verify whether label amendments are required.",
    "5. Record the qualified QA reviewer's decision.",
    "",
    `Data mode: ${analysis.dataMode}`,
    `Analysis generated: ${analysis.generatedAt}`,
    "",
    analysis.safetyNotice
  );

  return createADF(lines);
}


// Create an individual Jira issue.
async function resolveTaskIssueTypeId(projectKey, jiraClient) {
  let startAt = 0;

  for (let page = 0; page < 20; page++) {
    const response = await jiraClient.requestJira(
      route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes?startAt=${startAt}&maxResults=50`,
      {
        headers: {
          Accept: "application/json"
        }
      }
    );

    if (!response.ok) {
      throw new Error(
        `Jira issue type lookup failed (${response.status})`
      );
    }

    const data = await response.json();

    if (!Array.isArray(data.issueTypes)) {
      throw new Error("Invalid Jira issue type metadata.");
    }

    const task = data.issueTypes.find(
      item =>
        (item.untranslatedName || item.name) === "Task" &&
        item.subtask === false &&
        item.hierarchyLevel === 0
    );

    if (task && typeof task.id === "string" && /^\d+$/.test(task.id)) {
      return task.id;
    }

    startAt += data.issueTypes.length;

    if (
      data.issueTypes.length === 0 ||
      startAt >= data.total
    ) {
      break;
    }
  }

  throw new Error("Task issue type unavailable in configured project.");
}

async function createJiraQAIssue(analysis, action, fingerprint, jiraClient) {
  const QA_PROJECT_KEY = await getQAProjectKey();

  const taskIssueTypeId = await resolveTaskIssueTypeId(
    QA_PROJECT_KEY,
    jiraClient
  );
  const product = analysis.affectedProducts.find(
    item => item.productId === action.productId
  );

  const summary = product
    ? `[AllerTrace] Label review: ${product.productName}`
    : `[AllerTrace] Supplier specification review: ${analysis.supplier.id}`;

  const response = await jiraClient.requestJira(
    route`/rest/api/3/issue`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fields: {
          project: {
            key: QA_PROJECT_KEY
          },
          issuetype: {
            id: taskIssueTypeId
          },
          summary,
          description: buildQADescription(analysis, action),
          labels: [
            "allertrace",
            "allergen-review",
            "human-qa-required",
            "demo-data",
            fingerprint
          ]
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(
      `Jira creation failed (${response.status}): ` +
      await response.text()
    );
  }

  return await response.json();
}


// Second MCP tool: create actual QA issues.
export async function createQAIssues(payload = {}, verifyPlan = null) {
  const QA_PROJECT_KEY = await getQAProjectKey();
  const jiraClient = api.asUser();
  const createdIssues = [];
  const existingIssues = [];
  const failedActions = [];

  try {
    const analysis = await analyzeSupplierChange(payload);

    if (!analysis.success) {
      return analysis;
    }

    if (
      typeof verifyPlan !== "function" ||
      verifyPlan(analysis) !== true
    ) {
      return {
        success: false,
        status: "QA_PLAN_VERIFICATION_FAILED",
        createdIssueCount: 0
      };
    }

if (analysis.status === "NO_DECLARATION_CHANGE_DETECTED") {
      return {
        success: true,
        status: "NO_CHANGE",
        createdIssueCount: 0,
        message: "No allergen declaration change detected."
      };
    }

    // Explicit confirmation is required before writing to Jira.
    if (payload.confirmCreation !== true) {
      return {
        success: true,
        status: "CONFIRMATION_REQUIRED",
        projectKey: QA_PROJECT_KEY,
        proposedIssueCount: analysis.requiredQAActions.length,
        proposedActions: analysis.requiredQAActions,
        message:
          "Review the proposed actions and obtain user confirmation before creating Jira issues."
      };
    }

    for (const action of analysis.requiredQAActions) {
      try {
        const fingerprint =
          generateActionFingerprint(analysis, action);

        const existing =
          await findExistingIssue(fingerprint, jiraClient);

        if (existing) {
          existingIssues.push({
            actionId: action.actionId,
            issueKey: existing.key,
            status: "ALREADY_EXISTS"
          });

          continue;
        }

        const issue = await createJiraQAIssue(
          analysis,
          action,
          fingerprint, jiraClient
        );

        createdIssues.push({
          actionId: action.actionId,
          issueKey: issue.key,
          issueId: issue.id,
          status: "CREATED"
        });

      } catch (error) {
        console.error("QA action failed", {
          actionId: action.actionId,
          projectKey: QA_PROJECT_KEY,
          errorCategory: String(error?.message || "")
            .match(/^Jira (search|creation) failed \(\d{3}\)/)?.[0]
            || "INTERNAL_QA_ACTION_ERROR"
        });

        failedActions.push({
          actionId: action.actionId,
          error: error.message
        });
      }
    }

    return {
      success: failedActions.length === 0,

      status: failedActions.length
        ? "QA_ISSUE_CREATION_INCOMPLETE"
        : "QA_WORKFLOW_READY",

      dataMode: analysis.dataMode,
      projectKey: QA_PROJECT_KEY,

      supplier: analysis.supplier,
      ingredient: analysis.ingredient,

      createdIssueCount: createdIssues.length,
      existingIssueCount: existingIssues.length,
      failedActionCount: failedActions.length,

      createdIssues,
      existingIssues,
      failedActions,

      safetyNotice:
        "Jira issue creation does not constitute food safety approval. " +
        "Qualified human QA review remains mandatory."
    };

  } catch (error) {
    console.error("AllerTrace Jira integration failed:", error);

    return {
      success: false,
      error: error.message,
      createdIssues,
      existingIssues,
      failedActions
    };
  }
}

export async function simulateAllergenChange(payload = {}) {
    try {
        const supplierId = String(
            payload.supplierId || ""
        ).trim().toUpperCase();

        const ingredientId = String(
            payload.ingredientId || ""
        ).trim().toUpperCase();

        if (typeof payload.scenarios !== "string") {
            throw new Error(
                "Scenarios must be a semicolon-separated string."
            );
        }

        const scenarios = payload.scenarios
            .split(";")
            .map(scenario => scenario.trim())
            .filter(Boolean);

        if (scenarios.length < 2 || scenarios.length > 10) {
            throw new Error(
                "Provide between 2 and 10 scenarios."
            );
        }

        const datasetRecord = await loadManufacturingDataset();
        const results = [];

        for (let i = 0; i < scenarios.length; i++) {
            const allergens = parseAllergens(scenarios[i]);

            const analysis = calculateSupplierImpact(
                supplierId,
                ingredientId,
                allergens,
                datasetRecord
            );

            if (analysis.success === false) {
                throw new Error(
                    analysis.error || "Impact analysis failed."
                );
            }

            const noChange =
                analysis.status ===
                "NO_DECLARATION_CHANGE_DETECTED";

            results.push({
                scenarioId: `SCENARIO-${i + 1}`,
                proposedDeclaration: scenarios[i],
                proposedAllergens: allergens,
                status: analysis.status,
                specificationComparison:
                    analysis.specificationComparison,
                impactSummary: analysis.impactSummary,
                affectedProducts: analysis.affectedProducts,
                estimatedQATasks: noChange
                    ? 0
                    : analysis.requiredQAActions.length,
                requiredQAActions: noChange
                    ? []
                    : analysis.requiredQAActions
            });
        }

        const rankedByQAWorkload = [...results]
            .sort(
                (a, b) =>
                    a.estimatedQATasks - b.estimatedQATasks
            )
            .map((scenario, index) => ({
                rank: index + 1,
                scenarioId: scenario.scenarioId,
                proposedDeclaration:
                    scenario.proposedDeclaration,
                estimatedQATasks:
                    scenario.estimatedQATasks
            }));

        return {
            success: true,
            tool: "simulate-allergen-change",
            mode: "READ_ONLY_SIMULATION",
            dataMode: datasetRecord.dataMode,
    datasetVersion: datasetRecord.datasetVersion,
    storageProvider: "ATLASSIAN_FORGE_KVS",
            supplierId,
            ingredientId,
            scenariosAnalyzed: results.length,
            jiraIssuesCreated: 0,
            supplierRecordsModified: false,
            scenarioResults: results,
            rankedByQAWorkload,
            safetyNotice:
                "QA workload is not a measure of food safety. " +
                "All proposed declarations require verification " +
                "against authentic supplier specifications. " +
                "This simulation does not approve products, " +
                "labels, or allergen declarations."
        };

    } catch (error) {
        return {
            success: false,
            tool: "simulate-allergen-change",
            error: error.message
        };
    }
}

export async function validateQAWorkflow(payload = {}) {
    try {
        const analysis = await analyzeSupplierChange({
            supplierId: payload.supplierId,
            ingredientId: payload.ingredientId,
            newAllergens: payload.newAllergens
        });

        if (!analysis.success) {
            return {
                success: false,
                tool: "validate-qa-workflow",
                error: analysis.error || "Analysis failed."
            };
        }

        const requiredActions =
            analysis.requiredQAActions || [];

        const actionResults = [];

        for (const action of requiredActions) {
            const fingerprint =
                generateActionFingerprint(analysis, action);

            try {
                const issue =
                    await findExistingIssue(fingerprint);

                if (!issue) {
                    actionResults.push({
                        actionId: action.actionId,
                        actionType: action.type,
                        description: action.description,
                        fingerprint,
                        workflowStatus: "MISSING",
                        jiraIssue: null,
                        blocker: "Required Jira QA task not found."
                    });

                    continue;
                }

                const jiraStatus =
                    issue.fields?.status?.name || "Unknown";

                const statusCategory =
                    issue.fields?.status?.statusCategory?.key
                    || "unknown";

                let workflowStatus = "UNKNOWN";

                if (statusCategory === "done") {
                    workflowStatus = "COMPLETED";
                } else if (statusCategory === "indeterminate") {
                    workflowStatus = "IN_PROGRESS";
                } else if (statusCategory === "new") {
                    workflowStatus = "PENDING";
                }

                actionResults.push({
                    actionId: action.actionId,
                    actionType: action.type,
                    description: action.description,
                    fingerprint,
                    workflowStatus,

                    jiraIssue: {
                        id: issue.id,
                        key: issue.key,
                        summary: issue.fields?.summary,
                        status: jiraStatus,
                        statusCategory
                    },

                    blocker:
                        workflowStatus === "COMPLETED"
                            ? null
                            : `QA task status: ${jiraStatus}`
                });

            } catch (error) {
                actionResults.push({
                    actionId: action.actionId,
                    actionType: action.type,
                    description: action.description,
                    fingerprint,
                    workflowStatus: "VERIFICATION_FAILED",
                    jiraIssue: null,
                    blocker: "Unable to verify Jira task status."
                });
            }
        }

        const countStatus = status =>
            actionResults.filter(
                action => action.workflowStatus === status
            ).length;

        const total = requiredActions.length;
        const completed = countStatus("COMPLETED");
        const pending = countStatus("PENDING");
        const inProgress = countStatus("IN_PROGRESS");
        const missing = countStatus("MISSING");
        const unknown = countStatus("UNKNOWN");
        const verificationFailed =
            countStatus("VERIFICATION_FAILED");

        const completionPercentage = total === 0
            ? null
            : Math.round((completed / total) * 100);

        let workflowStatus;

        if (total === 0) {
            workflowStatus = "NO_CHANGE_REVIEW_REQUIRED";
        } else if (verificationFailed > 0 || unknown > 0) {
            workflowStatus = "VERIFICATION_INCOMPLETE";
        } else if (missing > 0) {
            workflowStatus = "REQUIRED_TASKS_MISSING";
        } else if (completed === total) {
            workflowStatus = "QA_REVIEW_TASKS_COMPLETED";
        } else {
            workflowStatus = "QA_REVIEW_PENDING";
        }

        const outstandingBlockers = actionResults
            .filter(
                action =>
                    action.workflowStatus !== "COMPLETED"
            )
            .map(action => ({
                actionId: action.actionId,
                description: action.description,
                issueKey: action.jiraIssue?.key || null,
                workflowStatus: action.workflowStatus,
                reason: action.blocker
            }));

        return {
            success: true,
            tool: "validate-qa-workflow",
            mode: "READ_ONLY_VALIDATION",
            dataMode: `${analysis.dataMode}_WITH_LIVE_JIRA`,
            generatedAt: new Date().toISOString(),

            supplier: analysis.supplier,
            ingredient: analysis.ingredient,

            specificationComparison:
                analysis.specificationComparison,

            workflowStatus,

            workflowSummary: {
                totalRequiredActions: total,
                completedActions: completed,
                pendingActions: pending,
                inProgressActions: inProgress,
                missingActions: missing,
                unknownStatusActions: unknown,
                verificationFailedActions: verificationFailed,
                completionPercentage
            },

            actionResults,
            outstandingBlockers,

            jiraIssuesCreated: 0,
            jiraIssuesModified: 0,

            foodSafetyApproval: false,
            productReleaseAuthorized: false,

            safetyNotice:
                "Jira task completion indicates workflow status " +
                "only. It does not establish regulatory compliance, " +
                "verify the quality of review evidence, approve " +
                "allergen declarations, or authorize product release. " +
                "Qualified human QA approval remains necessary."
        };

    } catch (error) {
        return {
            success: false,
            tool: "validate-qa-workflow",
            error: error.message
        };
    }
}

// ==================================================
// ALLERTRACE - DATASET MANAGEMENT
// ==================================================

export async function initializeManufacturingDataset(
    payload = {}
) {
    try {
        if (payload.confirmInitialization !== true) {
            return {
                success: false,
                tool: "initialize-dataset",
                status: "CONFIRMATION_REQUIRED",
                message:
                    "Explicit confirmation is required to initialize demo data.",
                recordsWritten: false
            };
        }

        const result = await initializeDataset(DEMO_DATA);

        const statistics = await getDatasetStatistics();

        return {
            success: true,
            tool: "initialize-dataset",

            status: result.initialized
                ? "DATASET_INITIALIZED"
                : "DATASET_ALREADY_EXISTS",

            initialized: result.initialized,
            alreadyExists: result.alreadyExists,
            recordsWritten: result.initialized,

            storageProvider: "ATLASSIAN_FORGE_KVS",

            statistics,

            message: result.initialized
                ? "Manufacturing demo dataset initialized successfully."
                : "Existing dataset preserved.",

            safetyNotice:
                "This dataset contains demonstration records only. It must not be used for real food safety decisions."
        };

    } catch (error) {
        return {
            success: false,
            tool: "initialize-dataset",
            status: "INITIALIZATION_FAILED",
            error: error.message
        };
    }
}


// Retrieve persistent manufacturing database statistics.

export async function inspectManufacturingDataset(
    payload = {}
) {
    try {
        const statistics = await getDatasetStatistics();

        return {
            success: true,
            tool: "get-dataset-statistics",
            mode: "READ_ONLY",

            ...statistics,

            recordsModified: false,
            jiraIssuesCreated: 0
        };

    } catch (error) {
        return {
            success: false,
            tool: "get-dataset-statistics",
            status: "STORAGE_READ_FAILED",
            error: error.message
        };
    }
}
