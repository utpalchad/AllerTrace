import {
    Network,
    FileStack,
    FlaskConical,
    ClipboardCheck,
    ArrowUpRight,
    ArrowRight,
    Factory,
    Layers3,
    Package,
    ShieldCheck
} from "lucide-react";

import "./CommandCentre.css";

const stages = [
    {
        number: "01",
        title: "Register specification",
        description: "Record proposed supplier changes.",
        page: "specifications",
        icon: FileStack
    },
    {
        number: "02",
        title: "Analyze impact",
        description: "Trace affected products and labels.",
        page: "impact",
        icon: Network
    },
    {
        number: "03",
        title: "Compare scenarios",
        description: "Evaluate hypothetical declarations.",
        page: "simulation",
        icon: FlaskConical
    },
    {
        number: "04",
        title: "Validate QA",
        description: "Verify required Jira review tasks.",
        page: "workflow",
        icon: ClipboardCheck
    }
];

export default function CommandCentre({ onNavigate }) {
    return (
        <div className="command-centre">

            <section className="command-hero">

                <div className="command-hero-content">

                    <div className="command-kicker">
                        <ShieldCheck size={15} />
                        ALLERTRACE INTELLIGENCE
                    </div>

                    <h2>
                        Every change.<br />
                        Every dependency.
                    </h2>

                    <p>
                        Trace allergen declarations through
                        manufacturing dependencies and coordinate
                        evidence-driven quality assurance.
                    </p>

                    <button
                        className="command-action"
                        onClick={() => onNavigate("impact")}
                    >
                        Analyze a change
                        <ArrowUpRight size={17} />
                    </button>

                </div>

                <div
                    className="command-network"
                    aria-hidden="true"
                >
                    <svg
                        viewBox="0 0 420 230"
                        className="command-network-lines"
                    >
                        <path d="M55 115 H190" />
                        <path d="M190 115 C260 115 260 40 355 40" />
                        <path d="M190 115 H355" />
                        <path d="M190 115 C260 115 260 190 355 190" />
                    </svg>

                    <div className="command-node supplier-node">
                        <Factory size={25} />
                        <span>Supplier</span>
                    </div>

                    <div className="command-node ingredient-node">
                        <Layers3 size={29} />
                        <span>Ingredient</span>
                    </div>

                    {[0, 1, 2].map(index => (
                        <div
                            key={index}
                            className={
                                `command-node product-node product-${index}`
                            }
                        >
                            <Package size={21} />
                            <span>Product</span>
                        </div>
                    ))}
                </div>

                <div className="command-hero-caption">
                    Illustrative dependency model
                </div>

            </section>

            <section className="panel command-workflow">

                <div className="panel-heading">
                    <div>
                        <h2>Manufacturing intelligence workflow</h2>
                        <p>
                            From supplier specification to human QA review
                        </p>
                    </div>
                    <Network size={21} />
                </div>

                <div className="command-stage-grid">

                    {stages.map(stage => {
                        const Icon = stage.icon;

                        return (
                            <button
                                key={stage.page}
                                className="command-stage"
                                onClick={() => onNavigate(stage.page)}
                            >
                                <div className="command-stage-top">
                                    <div className="command-stage-icon">
                                        <Icon size={19} />
                                    </div>

                                    <span>{stage.number}</span>
                                </div>

                                <h3>{stage.title}</h3>
                                <p>{stage.description}</p>

                                <div className="command-stage-link">
                                    Open workspace
                                    <ArrowRight size={14} />
                                </div>
                            </button>
                        );
                    })}

                </div>

            </section>

        </div>
    );
}
