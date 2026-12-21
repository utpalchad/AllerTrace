import { useEffect, useState } from "react";
import { invoke } from "@forge/bridge";
import {
    Database,
    ShieldCheck,
    CheckCircle2,
    AlertTriangle,
    Factory,
    ArrowRight
} from "lucide-react";

import "./SetupWizard.css";

export default function SetupWizard({ onComplete }) {
    const [phase, setPhase] = useState("checking");
    const [access, setAccess] = useState(null);
    const [confirmation, setConfirmation] = useState(null);
    const [error, setError] = useState("");
    const [projectKey, setProjectKey] = useState("");
    const [projectSetup, setProjectSetup] = useState(null);
    const [configuring, setConfiguring] = useState(false);

    async function checkWorkspace() {
        setPhase("checking");
        setError("");
        setConfirmation(null);

        try {
            const setup = await invoke("getProjectSetupStatus");

            if (setup.success !== true) {
                throw new Error(
                    setup.status || "Project verification failed."
                );
            }

            setProjectSetup(setup);

            if (!setup.configured) {
                setPhase("project");
                return;
            }

            const permissions = await invoke("getUserCapabilities");

            setAccess(permissions);

            if (
                permissions.success !== true ||
                permissions.canRead !== true
            ) {
                setPhase("restricted");
                return;
            }

            const stats = await invoke("getDatasetStatistics");

            if (stats.success !== true) {
                throw new Error("Unable to verify dataset status.");
            }

            if (stats.initialized === true) {
                setPhase("ready");
                return;
            }

            if (
                stats.initialized === false &&
                stats.storageStatus === "NOT_INITIALIZED"
            ) {
                setPhase("setup");
                return;
            }

            throw new Error(
                "Unexpected dataset status: " +
                JSON.stringify({
                    initialized: stats.initialized ?? null,
                    storageStatus: stats.storageStatus ?? null,
                    status: stats.status ?? null
                })
            );

        } catch (err) {
            setError(err.message || "Workspace verification failed.");
            setPhase("error");
        }
    }

    useEffect(() => {
        checkWorkspace();
    }, []);

    async function saveProjectConfiguration() {
        const normalized = projectKey.trim().toUpperCase();

        if (!/^[A-Z][A-Z0-9_]{1,29}$/.test(normalized)) {
            setError("Enter a valid Jira project key.");
            return;
        }

        if (!window.confirm(
            `Permanently configure ${normalized} as the AllerTrace QA project?`
        )) {
            return;
        }

        setConfiguring(true);
        setError("");

        try {
            const result = await invoke(
                "configureQAProject",
                { projectKey: normalized }
            );

            if (!result.success) {
                throw new Error(
                    result.status || "Project configuration failed."
                );
            }

            await checkWorkspace();
            onComplete?.();

        } catch (err) {
            setError(err.message);
        } finally {
            setConfiguring(false);
        }
    }

    async function prepareInitialization() {
        setPhase("preparing");
        setError("");

        try {
            const result = await invoke(
                "prepareDatasetInitialization",
                {}
            );

            if (!result.success) {
                throw new Error(result.status || "Preparation failed.");
            }

            if (result.status === "DATASET_ALREADY_EXISTS") {
                setPhase("ready");
                onComplete?.();
                return;
            }

            if (!result.confirmationToken) {
                throw new Error("Confirmation token unavailable.");
            }

            setConfirmation(result);
            setPhase("confirm");

        } catch (err) {
            setError(err.message);
            setPhase("setup");
        }
    }

    async function executeInitialization() {
        setPhase("initializing");
        setError("");

        try {
            const result = await invoke(
                "executeDatasetInitialization",
                {
                    confirmationToken:
                        confirmation.confirmationToken
                }
            );

            setConfirmation(null);

            if (!result.success) {
                throw new Error(result.status || "Initialization failed.");
            }

            setPhase("completed");
            onComplete?.();

        } catch (err) {
            setConfirmation(null);
            setError(err.message);
            setPhase("setup");
        }
    }

    if (phase === "ready") return null;

    if (phase === "project") {
        return (
            <section className="setup-wizard">
                <div className="setup-eyebrow">
                    <ShieldCheck size={16} />
                    FIRST-TIME WORKSPACE SETUP
                </div>

                <div className="setup-icon">
                    <Factory size={34} />
                </div>

                <h2>Connect your Jira project</h2>

                <p className="setup-description">
                    Choose a dedicated Jira project where AllerTrace
                    will create and track manufacturing QA review tasks.
                </p>

                <div className="setup-steps">
                    <span className="setup-step active">
                        01 Project configuration
                    </span>
                    <span className="setup-step">
                        02 Manufacturing dataset
                    </span>
                    <span className="setup-step">
                        03 Workspace ready
                    </span>
                </div>

                {error && (
                    <div className="setup-error" role="alert">
                        <AlertTriangle size={18} />
                        {error}
                    </div>
                )}

                {projectSetup?.canConfigure === true ? (
                    <>
                        <div className="setup-project-form">
                            <label htmlFor="qa-project-key">
                                Jira project key
                            </label>

                            <input
                                id="qa-project-key"
                                value={projectKey}
                                onChange={event =>
                                    setProjectKey(
                                        event.target.value.toUpperCase()
                                    )
                                }
                                placeholder="e.g. FOODQA"
                                maxLength={30}
                                disabled={configuring}
                            />

                            <small>
                                Create a dedicated Jira project with
                                the Task issue type before continuing.
                            </small>
                        </div>

                        <div className="setup-notice">
                            <ShieldCheck size={20} />
                            <span>
                                Project configuration is permanent
                                for this installation. Verify your
                                project key before continuing.
                            </span>
                        </div>

                        <button
                            className="primary-button"
                            disabled={
                                configuring ||
                                !projectKey.trim()
                            }
                            onClick={saveProjectConfiguration}
                        >
                            {configuring
                                ? "Verifying project..."
                                : "Verify and connect project"}
                            <ArrowRight size={17} />
                        </button>
                    </>
                ) : (
                    <div className="setup-error">
                        A global Jira administrator must complete
                        the initial project configuration.
                    </div>
                )}

                <p className="setup-footer">
                    Project configuration does not create Jira
                    issues or authorize product release.
                </p>
            </section>
        );
    }

    if (phase === "checking") {
        return (
            <section className="setup-wizard">
                <p>Verifying workspace readiness...</p>
            </section>
        );
    }

    return (
        <section className="setup-wizard">
            <div className="setup-eyebrow">
                <ShieldCheck size={16} />
                SECURE WORKSPACE PROVISIONING
            </div>

            <div className="setup-icon">
                <Factory size={34} />
            </div>

            <h2>
                {phase === "completed"
                    ? "Your workspace is ready"
                    : "Welcome to AllerTrace"}
            </h2>

            <p className="setup-description">
                Initialize a fictional manufacturing environment
                to explore supplier changes, allergen dependencies
                and connected Jira QA workflows.
            </p>

            {error && (
                <div className="setup-error">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            {phase === "restricted" ? (
                <div className="setup-error">
                    Jira project access could not be verified.
                    Ensure the configured Jira project exists and that
                    you have the required permissions.
                </div>
            ) : phase === "completed" ? (
                <div className="setup-success">
                    <CheckCircle2 size={22} />
                    Manufacturing demo dataset is available.
                </div>
            ) : phase === "error" ? (
                <button
                    className="primary-button"
                    onClick={checkWorkspace}
                >
                    Retry workspace verification
                </button>
            ) : (
                <>
                    <div className="setup-metrics">
                        {[
                            ["1", "Supplier"],
                            ["1", "Defined ingredient"],
                            ["4", "Recipes"],
                            ["4", "Products"]
                        ].map(([value, label]) => (
                            <div key={label}>
                                <strong>{value}</strong>
                                <span>{label}</span>
                            </div>
                        ))}
                    </div>

                    <div className="setup-notice">
                        <Database size={20} />
                        <span>
                            Existing datasets will not be overwritten.
                            All records are demonstration data only.
                        </span>
                    </div>

                    {access?.canInitializeDataset !== true ? (
                        <div className="setup-error">
                            A Jira project administrator must
                            initialize this workspace.
                        </div>
                    ) : phase === "confirm" ? (
                        <div className="setup-confirmation">
                            <h3>Confirm initialization</h3>

                            <p>
                                Create the fictional manufacturing
                                dataset in this installation?
                            </p>

                            <button
                                className="primary-button"
                                onClick={executeInitialization}
                            >
                                Confirm and initialize
                                <ArrowRight size={17} />
                            </button>

                            <button
                                className="text-button"
                                onClick={() => {
                                    setConfirmation(null);
                                    setPhase("setup");
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            className="primary-button"
                            disabled={phase !== "setup"}
                            onClick={prepareInitialization}
                        >
                            {phase === "preparing"
                                ? "Preparing secure request..."
                                : phase === "initializing"
                                    ? "Initializing workspace..."
                                    : "Initialize demo workspace"}
                            <ArrowRight size={17} />
                        </button>
                    )}
                </>
            )}

            <p className="setup-footer">
                Human QA approval remains mandatory.
                Product release is not authorized.
            </p>
        </section>
    );
}
