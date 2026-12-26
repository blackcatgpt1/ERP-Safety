import DataTable from "../components/DataTable";

const columns = [
  { key: "account_name", label: "Account Name" },
  { key: "account_type", label: "Account Type" },
  { key: "industry", label: "Industry" },
  { key: "business_type", label: "Business Type" },
  { key: "customer_type", label: "Customer Type" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "tax_id", label: "Tax ID" },
  { key: "owner_name", label: "Account Owner" },
];

export default function Accounts() {
  return (
    <DataTable
      moduleName="accounts"
      title="Accounts"
      description="จัดการข้อมูลบริษัท ลูกค้า และองค์กรธุรกิจ"
      columns={columns}
    />
  );
}
