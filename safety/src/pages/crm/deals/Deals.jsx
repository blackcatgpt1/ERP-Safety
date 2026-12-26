
import DataTable from "../components/DataTable";

function formatMoney(value, currency) {
    if (value === null || value === undefined || value === "") {
        return "-";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "-";
    }

    try {
        return new Intl.NumberFormat("th-TH", {
            style: "currency",
            currency: currency || "THB",
            maximumFractionDigits: 2
        }).format(amount);
    } catch {
        return amount.toLocaleString("th-TH");
    }
}

function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

const columns = [
    { key: "deal_name", label: "Deal Name" },
    {
        key: "amount",
        label: "Amount",
        render: (value, record) =>
            formatMoney(value, record.currency_code)
    },
    {
        key: "stage",
        label: "Stage",
        render: value => (
            <span className="crm-record-badge">
                {value || "Not specified"}
            </span>
        )
    },
    {
        key: "probability",
        label: "Probability",
        render: value =>
            value === null || value === undefined
                ? "-"
                : `${value}%`
    },
    {
        key: "expected_revenue",
        label: "Expected Revenue",
        render: (value, record) =>
            formatMoney(value, record.currency_code)
    },
    {
        key: "closing_date",
        label: "Closing Date",
        render: formatDate
    },
    { key: "next_step", label: "Next Step" },
    { key: "owner_name", label: "Deal Owner" }
];

export default function Deals() {
    return (
        <DataTable
            moduleName="deals"
            title="Deals"
            description="จัดการโอกาสทางการขาย มูลค่าการขาย และสถานะการเจรจา"
            columns={columns}
        />
    );
}
