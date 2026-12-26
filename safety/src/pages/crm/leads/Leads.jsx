import DataTable from "../components/DataTable";

const columns = [
  { key: "full_name", label: "Lead Name" },
  { key: "company_name", label: "Company" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "mobile", label: "Mobile" },
  {
    key: "lead_status",
    label: "Lead Status",
    render: (value) => (
      <span className="crm-record-badge">{value || "Not specified"}</span>
    ),
  },
  { key: "lead_source", label: "Lead Source" },
  { key: "owner_name", label: "Lead Owner" },
];

export default function Leads() {
  return (
    <DataTable
      moduleName="leads"
      title="Leads"
      description="จัดการลูกค้ามุ่งหวังและติดตามโอกาสทางการขาย"
      columns={columns}
    />
  );
}
