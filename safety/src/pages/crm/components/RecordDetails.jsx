
import { useEffect, useState } from "react";
import {
    X,
    Pencil,
    Trash2,
    UserRound,
    Building2,
    Handshake,
    LoaderCircle,
    AlertCircle
} from "lucide-react";

import crmApi from "../../../services/crmApi";
import { useAuth } from "../../../contexts/AuthContext";
import "./RecordDetails.css";

const MODULE_CONFIG = {
    leads: {
        title: "Lead Details",
        name: "full_name",
        icon: UserRound,
        sections: {
            "Lead Information": {
                first_name: "First Name",
                last_name: "Last Name",
                company_name: "Company",
                job_title: "Job Title",
                email: "Email",
                phone: "Phone",
                mobile: "Mobile",
                industry: "Industry",
                lead_status: "Lead Status",
                lead_source: "Lead Source",
                owner_name: "Lead Owner"
            }
        }
    },

    contacts: {
        title: "Contact Details",
        name: "full_name",
        icon: UserRound,
        sections: {
            "Contact Information": {
                first_name: "First Name",
                last_name: "Last Name",
                email: "Email",
                secondary_email: "Secondary Email",
                phone: "Phone",
                mobile: "Mobile",
                department: "Department",
                line_id: "LINE ID",
                lead_source: "Lead Source",
                account_id: "Account ID",
                owner_name: "Contact Owner"
            }
        }
    },

    accounts: {
        title: "Account Details",
        name: "account_name",
        icon: Building2,
        sections: {
            "Account Information": {
                account_name: "Account Name",
                account_type: "Account Type",
                industry: "Industry",
                business_type: "Business Type",
                customer_type: "Customer Type",
                tax_id: "Tax ID",
                phone: "Phone",
                email: "Email",
                website: "Website",
                owner_name: "Account Owner"
            },
            "Address Information": {
                billing_address: "Billing Address",
                shipping_address: "Shipping Address"
            }
        }
    },

    deals: {
        title: "Deal Details",
        name: "deal_name",
        icon: Handshake,
        sections: {
            "Deal Information": {
                deal_name: "Deal Name",
                amount: "Amount",
                stage: "Stage",
                probability: "Probability",
                expected_revenue: "Expected Revenue",
                closing_date: "Closing Date",
                currency_code: "Currency",
                deal_type: "Deal Type",
                lead_source: "Lead Source",
                next_step: "Next Step",
                account_id: "Account ID",
                contact_id: "Contact ID",
                owner_name: "Deal Owner"
            }
        }
    }
};

function hasValue(value) {
    return value !== null &&
        value !== undefined &&
        String(value).trim() !== "" &&
        String(value).trim() !== "-";
}

function formatValue(key, value, record) {
    if (!hasValue(value)) {
        return (
            <span className="crm-detail-empty">
                ยังไม่ได้กรอก
            </span>
        );
    }

    if (["amount", "expected_revenue"].includes(key)) {
        try {
            return new Intl.NumberFormat("th-TH", {
                style: "currency",
                currency: record.currency_code || "THB"
            }).format(Number(value));
        } catch {
            return String(value);
        }
    }

    if (key === "probability") {
        return `${Number(value)}%`;
    }

    if (["created_at", "updated_at", "closing_date"].includes(key)) {
        const date = new Date(value);

        if (!Number.isNaN(date.getTime())) {
            return date.toLocaleDateString("th-TH");
        }
    }

    return String(value);
}

export default function RecordDetails({
    moduleName,
    recordId,
    onClose,
    onEdit,
    onDelete
}) {
    const config = MODULE_CONFIG[moduleName];
    const { hasPermission } = useAuth();
    const canEdit = hasPermission("crm.view") &&
        hasPermission(`${moduleName}.view`) && hasPermission(`${moduleName}.edit`);

    const canDelete = hasPermission("crm.view") &&
        hasPermission(`${moduleName}.view`) && hasPermission(`${moduleName}.delete`);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadDetails() {
            setLoading(true);
            setError("");
            setRecord(null);

            try {
                const data = await crmApi.getRecord(
                    moduleName,
                    recordId
                );

                if (active) {
                    if (!data) {
                        throw new Error("Record not found");
                    }

                    setRecord(data);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.message || "Unable to load record"
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadDetails();

        return () => {
            active = false;
        };

    }, [moduleName, recordId]);

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape" && !deleting) {
                if (confirmDelete) {
                    setConfirmDelete(false);
                    setDeleteError("");
                } else onClose();
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [onClose, confirmDelete, deleting]);

    async function handleDelete() {
        if (deleting || !confirmDelete || !canDelete || !record || !onDelete) return;
        setDeleting(true);
        setDeleteError("");
        try {
            await crmApi.deleteRecord(moduleName, record.id);
            onDelete();
        } catch (err) {
            setDeleteError(err.message || "Unable to delete record");
        } finally {
            setDeleting(false);
        }
    }

    if (!config) return null;

    const Icon = config.icon;

    const fields = Object.values(config.sections)
        .flatMap(section => Object.keys(section));

    const completed = record
        ? fields.filter(key => hasValue(record[key])).length
        : 0;

    const missing = fields.length - completed;

    const percentage = fields.length
        ? Math.round(completed / fields.length * 100)
        : 0;

    return (
        <div className="crm-detail-overlay">

            <aside
                className="crm-detail-drawer"
                role="dialog"
                aria-modal="true"
                aria-labelledby="crm-detail-title"
            >

                <header className="crm-detail-header">
                    <div>
                        <h2 id="crm-detail-title">
                            {config.title}
                        </h2>
                        <p>View record information</p>
                    </div>

                    <button
                        type="button"
                        className="crm-detail-close"
                        aria-label="Close details"
                        disabled={deleting}
                        onClick={onClose}
                    >
                        <X size={22} />
                    </button>
                </header>

                {loading ? (
                    <div className="crm-detail-state">
                        <LoaderCircle
                            size={32}
                            className="crm-detail-spinner"
                        />
                        <p>Loading details...</p>
                    </div>
                ) : error ? (
                    <div className="crm-detail-state">
                        <AlertCircle size={32} />
                        <p>{error}</p>
                    </div>
                ) : record && (
                    <div className="crm-detail-body">

                        <div className="crm-detail-profile">

                            <div className="crm-detail-avatar">
                                <Icon size={30} />
                            </div>

                            <div>
                                <h2>
                                    {record[config.name] ||
                                        "Unnamed Record"}
                                </h2>

                                <p>
                                    Record ID: {record.id}
                                </p>
                            </div>

                        </div>

                        <section className="crm-detail-completion">

                            <div className="crm-detail-completion-heading">
                                <strong>Data Completeness</strong>
                                <strong>{percentage}%</strong>
                            </div>

                            <div
                                className="crm-detail-progress"
                                role="progressbar"
                                aria-label="Data completeness"
                                aria-valuenow={percentage}
                                aria-valuemin={0}
                                aria-valuemax={100}
                            >
                                <div
                                    style={{
                                        width: `${percentage}%`
                                    }}
                                />
                            </div>

                            <div className="crm-detail-completion-summary">
                                <span>
                                    กรอกแล้ว {completed} ช่อง
                                </span>

                                <span>
                                    ยังไม่ได้กรอก {missing} ช่อง
                                </span>
                            </div>

                        </section>

                        {Object.entries(config.sections).map(
                            ([sectionTitle, sectionFields]) => (
                                <section
                                    className="crm-detail-section"
                                    key={sectionTitle}
                                >
                                    <h3>{sectionTitle}</h3>

                                    <div className="crm-detail-grid">

                                        {Object.entries(sectionFields)
                                            .map(([key, label]) => (
                                                <div
                                                    className="crm-detail-field"
                                                    key={key}
                                                >
                                                    <span>{label}</span>

                                                    <div>
                                                        {formatValue(
                                                            key,
                                                            record[key],
                                                            record
                                                        )}
                                                    </div>
                                                </div>
                                            ))}

                                    </div>
                                </section>
                            )
                        )}

                        <section className="crm-detail-section">
                            <h3>Description Information</h3>

                            <div className="crm-detail-description">
                                {formatValue(
                                    "description",
                                    record.description,
                                    record
                                )}
                            </div>
                        </section>

                        <section className="crm-detail-section">
                            <h3>System Information</h3>

                            <div className="crm-detail-grid">
                                <div className="crm-detail-field">
                                    <span>Created Time</span>
                                    <div>
                                        {formatValue(
                                            "created_at",
                                            record.created_at,
                                            record
                                        )}
                                    </div>
                                </div>

                                <div className="crm-detail-field">
                                    <span>Modified Time</span>
                                    <div>
                                        {formatValue(
                                            "updated_at",
                                            record.updated_at,
                                            record
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>

                    </div>
                )}

                {confirmDelete && record && (
                    <div className="crm-detail-delete-confirm" role="group" aria-labelledby="crm-delete-title">
                        <strong id="crm-delete-title">Delete {record[config.name] || "this record"}?</strong>
                        <p>This record will be removed from active CRM lists and reports. It will not be permanently erased.</p>
                        {deleteError && <p className="crm-detail-delete-error" role="alert">{deleteError}</p>}
                    </div>
                )}
                <footer className="crm-detail-footer">
                    {confirmDelete ? (
                        <>
                            <button type="button" autoFocus disabled={deleting} onClick={() => { setConfirmDelete(false); setDeleteError(""); }}>Cancel</button>
                            <button type="button" className="crm-detail-delete-solid" disabled={deleting} onClick={handleDelete}>
                                {deleting ? <LoaderCircle size={16} className="crm-detail-spinner" /> : <Trash2 size={16} />}
                                {deleting ? "Deleting..." : "Confirm Delete"}
                            </button>
                        </>
                    ) : (
                        <>
                            {record && !loading && !error && canDelete && onDelete && (
                                <button type="button" className="crm-detail-delete" onClick={() => setConfirmDelete(true)}>
                                    <Trash2 size={16} /> Delete
                                </button>
                            )}
                            <button type="button" onClick={onClose}>Close</button>
                            {record && !loading && !error && canEdit && onEdit && (
                                <button type="button" className="crm-detail-edit" onClick={() => onEdit(record)}>
                                    <Pencil size={16} /> Edit Record
                                </button>
                            )}
                        </>
                    )}
                </footer>

            </aside>

        </div>
    );
}
