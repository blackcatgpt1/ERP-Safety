
import { useEffect, useState } from "react";
import { X, Save, LoaderCircle, AlertCircle } from "lucide-react";
import crmApi from "../../../services/crmApi";
import "./RecordForm.css";

function normalizeOptions(values) {
    if (!Array.isArray(values)) throw new Error("Invalid dropdown response");
    return [...new Set(values.filter(value => typeof value === "string" && value.trim()).map(value => value.trim()))]
        .sort((a, b) => a.localeCompare(b, "th", { sensitivity: "base" }));
}

const MODULE_CONFIG = {
    leads: {
        title: "Create Lead",
        sections: [
            {
                title: "Lead Information",
                fields: [
                    { key: "first_name", label: "First Name" },
                    { key: "last_name", label: "Last Name", required: true },
                    { key: "company_name", label: "Company" },
                    { key: "job_title", label: "Job Title" },
                    { key: "email", label: "Email", type: "email" },
                    { key: "phone", label: "Phone", type: "tel" },
                    { key: "mobile", label: "Mobile", type: "tel" },
                    { key: "industry", label: "Industry", type: "select" },
                    { key: "lead_status", label: "Lead Status", type: "select" },
                    { key: "lead_source", label: "Lead Source", type: "select" }
                ]
            }
        ]
    },

    contacts: {
        title: "Create Contact",
        sections: [
            {
                title: "Contact Information",
                fields: [
                    { key: "first_name", label: "First Name" },
                    { key: "last_name", label: "Last Name", required: true },
                    { key: "email", label: "Email", type: "email" },
                    { key: "secondary_email", label: "Secondary Email", type: "email" },
                    { key: "phone", label: "Phone", type: "tel" },
                    { key: "mobile", label: "Mobile", type: "tel" },
                    { key: "department", label: "Department", type: "select" },
                    { key: "line_id", label: "LINE ID" },
                    { key: "lead_source", label: "Lead Source", type: "select" }
                ]
            }
        ]
    },

    accounts: {
        title: "Create Account",
        sections: [
            {
                title: "Account Information",
                fields: [
                    { key: "account_name", label: "Account Name", required: true },
                    { key: "account_type", label: "Account Type", type: "select" },
                    { key: "industry", label: "Industry", type: "select" },
                    { key: "business_type", label: "Business Type", type: "select" },
                    { key: "customer_type", label: "Customer Type", type: "select" },
                    { key: "tax_id", label: "Tax ID" },
                    { key: "phone", label: "Phone", type: "tel" },
                    { key: "email", label: "Email", type: "email" },
                    { key: "website", label: "Website" }
                ]
            },
            {
                title: "Address Information",
                fields: [
                    {
                        key: "billing_address",
                        label: "Billing Address",
                        type: "textarea",
                        fullWidth: true
                    },
                    {
                        key: "shipping_address",
                        label: "Shipping Address",
                        type: "textarea",
                        fullWidth: true
                    }
                ]
            }
        ]
    },

    deals: {
        title: "Create Deal",
        sections: [
            {
                title: "Deal Information",
                fields: [
                    { key: "deal_name", label: "Deal Name", required: true },
                    {
                        key: "amount",
                        label: "Amount",
                        type: "number",
                        min: 0,
                        step: "0.01"
                    },
                    { key: "stage", label: "Stage", type: "select" },
                    {
                        key: "probability",
                        label: "Probability (%)",
                        type: "number",
                        min: 0,
                        max: 100,
                        step: "0.01"
                    },
                    { key: "closing_date", label: "Closing Date", type: "date" },
                    { key: "deal_type", label: "Deal Type", type: "select" },
                    { key: "lead_source", label: "Lead Source", type: "select" },
                    { key: "next_step", label: "Next Step" }
                ]
            }
        ]
    }
};

export default function RecordForm({
    moduleName,
    onClose,
    onSuccess,
    record = null
}) {
    const config = MODULE_CONFIG[moduleName];

    const isEdit = record !== null;
    const [initialData] = useState(() => {
        if (!record || !config) return {};
        const fields = [...config.sections.flatMap(section => section.fields), { key: "description" }];
        return Object.fromEntries(fields.map(field => {
            const value = record[field.key] == null ? "" : String(record[field.key]);
            return [field.key, field.type === "date" ? value.slice(0, 10) : value];
        }));
    });
    const [formData, setFormData] = useState(initialData);
    const dirty = Object.entries(formData).some(([key, value]) => value !== (initialData[key] ?? ""));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldOptions, setFieldOptions] = useState({});
    const [customFields, setCustomFields] = useState({});
    const [optionRetry, setOptionRetry] = useState(0);

    useEffect(() => {
        const fields = (MODULE_CONFIG[moduleName]?.sections || []).flatMap(section => section.fields)
            .filter(field => field.type === "select").map(field => field.key);
        if (!fields.length) return;
        let active = true;
        setFieldOptions(Object.fromEntries(fields.map(field => [field, { loading: true, values: [], error: false }])));
        crmApi.getFieldOptions(moduleName).then(result => {
            const options = Object.fromEntries(fields.map(field => [field, { loading: false, values: normalizeOptions(result?.[field]), error: false }]));
            if (active) setFieldOptions(options);
        }).catch(() => {
            if (active) setFieldOptions(Object.fromEntries(fields.map(field => [field, { loading: false, values: [], error: true }])));
        });
        return () => { active = false; };
    }, [moduleName, optionRetry]);

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape" && !saving) {
                onClose();
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose, saving]);

    function updateField(key, value) {
        setFormData(previous => ({
            ...previous,
            [key]: value
        }));

        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (saving || !config) return;

        setSaving(true);
        setError("");

        try {
            const data = Object.fromEntries(
                Object.entries(formData)
                    .filter(([key, value]) => !isEdit || value !== (initialData[key] ?? ""))
                    .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
                    .filter(([, value]) => isEdit || value !== "")
                    .map(([key, value]) => [key, isEdit && value === "" ? null : value])
            );

            for (const section of config.sections) {
                for (const field of section.fields) {
                    if (field.required && (!isEdit || Object.hasOwn(data, field.key)) && !data[field.key]) {
                        throw new Error(`${field.label} is required`);
                    }
                }
            }

            if (isEdit && !Object.keys(data).length) {
                onClose();
                return;
            }
            const savedRecord = isEdit
                ? await crmApi.updateRecord(moduleName, record.id, data)
                : await crmApi.createRecord(moduleName, data);

            onSuccess?.(savedRecord);
            onClose();

        } catch (err) {
            setError(
                err.message || "Unable to save record"
            );
        } finally {
            setSaving(false);
        }
    }

    function renderField(field) {
        const value = formData[field.key] ?? "";
        const optionState = fieldOptions[field.key] ?? { loading: true, values: [], error: false };
        // Preserve values already saved, including values not found in active records.
        const values = value && !optionState.values.includes(value)
            ? [value, ...optionState.values] : optionState.values;

        return (
            <div
                key={field.key}
                className={`crm-form-field ${
                    field.fullWidth ? "full-width" : ""
                }`}
            >
                <label className="crm-form-field-label" htmlFor={`crm-field-${field.key}`}>
                    {field.label}

                    {field.required && (
                        <span className="crm-form-required">
                            *
                        </span>
                    )}
                </label>

                {field.type === "select" ? (
                    <>
                        <select
                            id={`crm-field-${field.key}`}
                            value={customFields[field.key] ? "new" : value ? `value:${value}` : ""}
                            disabled={saving || optionState.loading || optionState.error}
                            onChange={event => {
                                const selected = event.target.value;
                                setCustomFields(previous => ({ ...previous, [field.key]: selected === "new" }));
                                if (selected !== "new") updateField(field.key, selected ? selected.slice(6) : "");
                            }}
                        >
                            <option value="">{optionState.loading ? "Loading options..." : optionState.error ? "Unable to load options" : "-- None --"}</option>
                            {values.map(option => <option key={option} value={`value:${option}`}>{option}</option>)}
                            <option value="new">+ Add new value...</option>
                        </select>
                        {customFields[field.key] && (
                            <input type="text" aria-label={`New ${field.label}`} placeholder={`Enter ${field.label.toLowerCase()}`}
                                value={value} disabled={saving || optionState.loading || optionState.error}
                                onChange={event => updateField(field.key, event.target.value)} />
                        )}
                        {!optionState.loading && !optionState.error && !optionState.values.length && !customFields[field.key] && (
                            <small className="crm-form-option-hint">No existing options. Choose Add new value to enter one.</small>
                        )}
                    </>
                ) : field.type === "textarea" ? (
                    <textarea
                        id={`crm-field-${field.key}`}
                        value={value}
                        rows={4}
                        disabled={saving}
                        required={!isEdit && field.required}
                        onChange={event =>
                            updateField(field.key, event.target.value)
                        }
                    />
                ) : (
                    <input
                        id={`crm-field-${field.key}`}
                        type={field.type || "text"}
                        value={value}
                        required={!isEdit && field.required}
                        disabled={saving}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        onChange={event =>
                            updateField(field.key, event.target.value)
                        }
                    />
                )}
            </div>
        );
    }

    if (!config) return null;

    return (
        <div className="crm-form-overlay">

            <aside
                className="crm-form-drawer"
                role="dialog"
                aria-modal="true"
                aria-labelledby="crm-form-title"
            >

                <header className="crm-form-header">

                    <div>
                        <h2 id="crm-form-title">
                            {isEdit ? config.title.replace("Create", "Edit") : config.title}
                        </h2>

                        <p>{isEdit ? "Update the existing record information." : "Enter information to create a new record."}</p>
                    </div>

                    <button
                        type="button"
                        className="crm-form-close"
                        aria-label="Close form"
                        disabled={saving}
                        onClick={onClose}
                    >
                        <X size={22} />
                    </button>

                </header>

                <form
                    className="crm-form-container"
                    onSubmit={handleSubmit}
                    noValidate={isEdit}
                >

                    <div className="crm-form-body">

                        {error && (
                            <div
                                className="crm-form-error"
                                role="alert"
                            >
                                <AlertCircle size={18} />
                                <span>{error}</span>
                            </div>
                        )}

                        {Object.values(fieldOptions).some(state => state.error) && (
                            <div className="crm-form-option-warning" role="status">
                                <span>Some dropdown options could not be loaded. Existing values are preserved.</span>
                                <button type="button" disabled={saving} onClick={() => setOptionRetry(value => value + 1)}>Retry</button>
                            </div>
                        )}
                        {config.sections.map(section => (
                            <section
                                key={section.title}
                                className="crm-form-section"
                            >
                                <h3>{section.title}</h3>

                                <div className="crm-form-grid">
                                    {section.fields.map(renderField)}
                                </div>
                            </section>
                        ))}

                        <section className="crm-form-section">

                            <h3>Description Information</h3>

                            <div className="crm-form-grid">
                                {renderField({
                                    key: "description",
                                    label: "Description",
                                    type: "textarea",
                                    fullWidth: true
                                })}
                            </div>

                        </section>

                    </div>

                    <footer className="crm-form-footer">

                        <button
                            type="button"
                            className="crm-form-cancel"
                            disabled={saving}
                            onClick={onClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="crm-form-save"
                            disabled={saving || (isEdit && !dirty)}
                        >
                            {saving ? (
                                <LoaderCircle
                                    size={17}
                                    className="crm-form-spinner"
                                />
                            ) : (
                                <Save size={17} />
                            )}

                            {saving ? "Saving..." : isEdit ? "Save Changes" : "Save Record"}

                        </button>

                    </footer>

                </form>

            </aside>

        </div>
    );
}
