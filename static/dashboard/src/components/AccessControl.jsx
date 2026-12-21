import { useEffect, useState } from "react";
import { invoke } from "@forge/bridge";
import {
    ShieldCheck,
    ShieldAlert,
    Lock,
    RefreshCw,
    CheckCircle2
} from "lucide-react";

export default function AccessControl() {
    const [access, setAccess] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    async function verifyPermissions() {
        setLoading(true);
        setError(null);
        setAccess(null);

        try {
            const result = await invoke("getUserCapabilities");
            setAccess(result);
        } catch {
            setError("Unable to verify Jira permissions.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        verifyPermissions();
    }, []);

    const permissions = [
        {
            name: "View manufacturing intelligence",
            allowed: access?.canRead === true
        },
        {
            name: "Create Jira QA tasks",
            allowed: access?.canCreateQA === true
        },
        {
            name: "Register supplier specifications",
            allowed: access?.success === true && access?.authenticated === true && access?.canRegisterSpecification === true
        },
        {
            name: "Initialize manufacturing dataset",
            allowed: access?.success === true && access?.authenticated === true && access?.canInitializeDataset === true
        },
        {
            name: "Grant food safety approval",
            allowed: false
        },
        {
            name: "Authorize product release",
            allowed: false
        }
    ];

    return (
        <section className="access-control-panel">
            <div className="access-control-header">
                <div>
                    <div className="access-control-eyebrow">
                        SECURITY & GOVERNANCE
                    </div>
                    <h2>Access Control</h2>
                    <p>
                        Server-verified Jira project permissions
                    </p>
                </div>

                <button
                    className="access-refresh"
                    onClick={verifyPermissions}
                    disabled={loading}
                    aria-label="Refresh permissions"
                >
                    <RefreshCw
                        size={18}
                        className={loading ? "spinning" : ""}
                    />
                </button>
            </div>

            {loading ? (
                <p>Verifying your permissions...</p>
            ) : error ? (
                <div className="access-status denied">
                    <ShieldAlert size={20} />
                    {error}
                </div>
            ) : (
                <>
                    <div className={
                        "access-status " +
                        (access?.success ? "verified" : "denied")
                    }>
                        {access?.success
                            ? <ShieldCheck size={22} />
                            : <ShieldAlert size={22} />
                        }

                        <div>
                            <strong>
                                {access?.success
                                    ? "Permissions verified"
                                    : "Access verification failed"}
                            </strong>
                            <div>
                                {access?.status || "UNKNOWN"}
                            </div>
                        </div>
                    </div>

                    <div className="access-permissions">
                        {permissions.map(permission => (
                            <div
                                className="access-permission-row"
                                key={permission.name}
                            >
                                <span>{permission.name}</span>

                                <span className={
                                    permission.allowed
                                        ? "permission-granted"
                                        : "permission-denied"
                                }>
                                    {permission.allowed
                                        ? <CheckCircle2 size={15} />
                                        : <Lock size={15} />
                                    }
                                    {permission.allowed
                                        ? "Enabled"
                                        : permission.unavailable ? "Not enabled" : "Restricted"}
                                </span>
                            </div>
                        ))}
                    </div>
                </>
            )}

            <div className="access-control-notice">
                <Lock size={17} />
                QA task creation requires verified Jira permissions,
                explicit confirmation and single-use execution protection.
                Specification registration requires project administrator permissions, explicit confirmation and registry concurrency protection. Demo dataset initialization requires project administrator permissions, explicit confirmation and non-overwriting storage protection.
                External MCP tools cannot perform business-data writes.
            </div>
        </section>
    );
}
