import { useMemo } from "react";

import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position,
    MarkerType
} from "@xyflow/react";

import {
    Factory,
    Layers3,
    Network,
    Package,
    AlertTriangle,
    CheckCircle2,
    ArrowUpRight
} from "lucide-react";

import "@xyflow/react/dist/style.css";
import "./ImpactGraph.css";

const entityIcons = {
    supplier: Factory,
    ingredient: Layers3,
    recipe: Network,
    product: Package
};

function IntelligenceNode({ data }) {
    const Icon = entityIcons[data.kind] || Package;

    return (
        <div className={[
            "intelligence-node",
            `entity-${data.kind}`,
            data.review ? "requires-review" : "",
            data.active ? "entity-selected" : ""
        ].join(" ")}>

            {data.kind !== "supplier" && (
                <Handle
                    type="target"
                    position={Position.Left}
                    isConnectable={false}
                />
            )}

            <div className="entity-header">

                <div className="entity-icon">
                    <Icon size={19} />
                </div>

                <div className="entity-identity">
                    <span>{data.kind}</span>
                    <small>{data.entityId}</small>
                </div>

                {data.kind === "product" && (
                    <ArrowUpRight size={14} />
                )}

            </div>

            <div className="entity-name">
                {data.name}
            </div>

            {data.kind === "ingredient" && (
                <div className="entity-allergens">

                    {data.added.map(value => (
                        <span
                            key={`added-${value}`}
                            className="entity-added"
                        >
                            + {value}
                        </span>
                    ))}

                    {data.removed.map(value => (
                        <span
                            key={`removed-${value}`}
                            className="entity-removed"
                        >
                            - {value}
                        </span>
                    ))}

                    {!data.added.length &&
                        !data.removed.length && (
                            <small>No declaration change</small>
                        )}

                </div>
            )}

            {data.kind === "product" && (
                <>
                    <div className="entity-label">
                        Label: {data.labelVersion || "N/A"}
                    </div>

                    <div className={
                        data.review
                            ? "entity-status status-review"
                            : "entity-status status-normal"
                    }>
                        {data.review
                            ? <AlertTriangle size={12} />
                            : <CheckCircle2 size={12} />}

                        {data.review
                            ? "Label review required"
                            : "No mismatch detected"}
                    </div>
                </>
            )}

            {data.kind !== "product" && (
                <Handle
                    type="source"
                    position={Position.Right}
                    isConnectable={false}
                />
            )}

        </div>
    );
}

const nodeTypes = {
    intelligence: IntelligenceNode
};

function makeNode(id, kind, name, entityId, x, y, extra = {}) {
    return {
        id,
        type: "intelligence",
        position: { x, y },
        draggable: false,
        connectable: false,
        selectable: kind === "product",
        ariaLabel: `${kind}: ${name}, ${entityId}`,
        data: {
            kind,
            name,
            entityId,
            ...extra
        }
    };
}

function makeEdge(id, source, target, review = false) {
    const color = review ? "#dc2626" : "#94a3b8";

    return {
        id,
        source,
        target,
        type: "smoothstep",
        animated: review,
        markerEnd: {
            type: MarkerType.ArrowClosed,
            color
        },
        style: {
            stroke: color,
            strokeWidth: review ? 2.5 : 1.8
        }
    };
}

export default function ImpactGraph({
    analysis,
    onProductSelect,
    selectedProductId
}) {
    const { nodes, edges } = useMemo(() => {
        if (!analysis?.success) {
            return { nodes: [], edges: [] };
        }

        const products = analysis.affectedProducts || [];

        const recipes = [
            ...new Map(
                products.map(product => [
                    product.recipeId,
                    product.recipeName
                ])
            ).entries()
        ];

        const rowHeight = 210;

        const centerY = Math.max(
            0,
            (products.length - 1) * rowHeight / 2
        );

        const comparison =
            analysis.specificationComparison || {};

        const nodes = [
            makeNode(
                "supplier",
                "supplier",
                analysis.supplier.name,
                analysis.supplier.id,
                0,
                centerY
            ),
            makeNode(
                "ingredient",
                "ingredient",
                analysis.ingredient.name,
                analysis.ingredient.id,
                290,
                centerY,
                {
                    added: comparison.addedAllergens || [],
                    removed: comparison.removedAllergens || []
                }
            )
        ];

        const edges = [
            makeEdge(
                "supplier-ingredient",
                "supplier",
                "ingredient"
            )
        ];

        recipes.forEach(([recipeId, name]) => {
            const relatedProducts = products
                .map((product, index) => ({ product, index }))
                .filter(item =>
                    item.product.recipeId === recipeId
                );

            const recipeY =
                relatedProducts.reduce(
                    (sum, item) =>
                        sum + item.index * rowHeight,
                    0
                ) / relatedProducts.length;

            const review = relatedProducts.some(
                item => item.product.labelReviewRequired
            );

            nodes.push(
                makeNode(
                    recipeId,
                    "recipe",
                    name,
                    recipeId,
                    580,
                    recipeY,
                    { review }
                )
            );

            edges.push(
                makeEdge(
                    `ingredient-${recipeId}`,
                    "ingredient",
                    recipeId,
                    review
                )
            );
        });

        products.forEach((product, index) => {
            const review = product.labelReviewRequired;

            nodes.push(
                makeNode(
                    product.productId,
                    "product",
                    product.productName,
                    product.productId,
                    870,
                    index * rowHeight,
                    {
                        review,
                        labelVersion: product.labelVersion,
                        active:
                            selectedProductId === product.productId
                    }
                )
            );

            edges.push(
                makeEdge(
                    `${product.recipeId}-${product.productId}`,
                    product.recipeId,
                    product.productId,
                    review
                )
            );
        });

        return { nodes, edges };

    }, [analysis, selectedProductId]);

    return (
        <div className="intelligence-graph">

            <div className="intelligence-graph-toolbar">

                <div>
                    <Network size={17} />
                    <strong>Dependency explorer</strong>
                </div>

                <span>
                    {analysis?.impactSummary
                        ?.productsRequiringLabelReview ?? 0}
                    {" label reviews required"}
                </span>

            </div>

            <div className="intelligence-graph-columns">
                {["Supplier", "Ingredient", "Recipes", "Products"]
                    .map(label => (
                        <span key={label}>{label}</span>
                    ))}
            </div>

            <div className="impact-graph">

                <ReactFlow
                    key={analysis?.generatedAt}
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.15 }}
                    minZoom={0.2}
                    maxZoom={2}
                    nodesDraggable={false}
                    nodesConnectable={false}
                    deleteKeyCode={null}
                    onNodeClick={(_, node) => {
                        const product =
                            analysis?.affectedProducts?.find(
                                item => item.productId === node.id
                            );

                        if (product) {
                            onProductSelect?.(product);
                        }
                    }}
                >

                    <Background
                        color="#cbd5e1"
                        gap={20}
                        size={1}
                    />

                    <Controls showInteractive={false} />

                    <MiniMap
                        pannable
                        zoomable
                        nodeColor={node =>
                            node.data?.review
                                ? "#fecaca"
                                : "#d1fae5"
                        }
                        nodeStrokeColor={node =>
                            node.data?.review
                                ? "#dc2626"
                                : "#0f766e"
                        }
                    />

                </ReactFlow>

            </div>

        </div>
    );
}
