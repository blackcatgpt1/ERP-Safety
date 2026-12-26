
import DataTable from "../components/DataTable";

const columns = [
    {
        key: "full_name",
        label: "Contact Name",
        render: (value, record) =>
            value ||
            [record.first_name, record.last_name]
                .filter(Boolean)
                .join(" ") ||
            "-"
    },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "mobile", label: "Mobile" },
    { key: "department", label: "Department" },
    { key: "line_id", label: "LINE ID" },
    { key: "lead_source", label: "Lead Source" },
    { key: "owner_name", label: "Contact Owner" }
];

export default function Contacts() {
    return (
        <DataTable
            moduleName="contacts"
            title="Contacts"
            description="จัดการข้อมูลผู้ติดต่อและความสัมพันธ์กับลูกค้า"
            columns={columns}
        />
    );
}
