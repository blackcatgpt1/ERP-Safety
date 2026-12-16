import {
  Building2,
  Users,
  UserRoundPlus,
  Handshake,
  Package,
  Truck,
} from "lucide-react";

const cards = [
  {
    title: "Accounts",
    subtitle: "บริษัทลูกค้า",
    value: 431,
    icon: Building2,
    color: "blue",
  },
  {
    title: "Contacts",
    subtitle: "ผู้ติดต่อ",
    value: 509,
    icon: Users,
    color: "purple",
  },
  {
    title: "Leads",
    subtitle: "ลูกค้ามุ่งหวัง",
    value: 640,
    icon: UserRoundPlus,
    color: "orange",
  },
  {
    title: "Deals",
    subtitle: "โอกาสทางการขาย",
    value: 279,
    icon: Handshake,
    color: "green",
  },
  {
    title: "Products",
    subtitle: "สินค้า",
    value: 63,
    icon: Package,
    color: "cyan",
  },
  {
    title: "Vendors",
    subtitle: "ผู้ขาย",
    value: 2,
    icon: Truck,
    color: "pink",
  },
];

const pipeline = [
  {
    stage: "ปิดการขายได้",
    deals: 5,
    amount: 71155,
  },
  {
    stage: "การผลิตชิ้นส่วน Supplier",
    deals: 2,
    amount: 163710,
  },
];

const formatMoney = (value) =>
  new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
  }).format(value);

export default function Overview() {
  const totalAmount = pipeline.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalDeals = pipeline.reduce(
    (sum, item) => sum + item.deals,
    0
  );

  return (
    <div className="crm-overview">
      <div className="crm-section-heading">
        <div>
          <h2>CRM Overview</h2>
          <p>ภาพรวมข้อมูลลูกค้าและการขาย</p>
        </div>

        <span className="crm-demo-badge">Preview Mode</span>
      </div>

      <div className="crm-kpi-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article className="crm-kpi-card" key={card.title}>
              <div className={`crm-kpi-icon ${card.color}`}>
                <Icon size={23} />
              </div>

              <div className="crm-kpi-details">
                <span>{card.title}</span>
                <h3>{card.value.toLocaleString()}</h3>
                <small>{card.subtitle}</small>
              </div>
            </article>
          );
        })}
      </div>

      <div className="crm-summary-grid">
        <article className="crm-panel">
          <span>Monthly Pipeline Value</span>
          <h2>{formatMoney(totalAmount)}</h2>
          <small>ข้อมูลเดือนธันวาคม 2026</small>
        </article>

        <article className="crm-panel">
          <span>Monthly Deals</span>
          <h2>{totalDeals}</h2>
          <small>จำนวน Deals ตามวันที่ปิด</small>
        </article>
      </div>

      <article className="crm-panel">
        <div className="crm-section-heading">
          <div>
            <h2>Sales Pipeline</h2>
            <p>สรุปมูลค่าแยกตามขั้นตอนการขาย</p>
          </div>

          <span>December 2026</span>
        </div>

        <div className="crm-pipeline">
          {pipeline.map((item) => (
            <div className="crm-pipeline-row" key={item.stage}>
              <div className="crm-pipeline-label">
                <strong>{item.stage}</strong>
                <span>
                  {item.deals} Deals · {formatMoney(item.amount)}
                </span>
              </div>

              <div className="crm-progress-track">
                <div
                  className="crm-progress-value"
                  style={{
                    width: `${(item.amount / totalAmount) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="crm-table-wrapper">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Stage</th>
                <th>Deals</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              {pipeline.map((item) => (
                <tr key={item.stage}>
                  <td>{item.stage}</td>
                  <td>{item.deals}</td>
                  <td>{formatMoney(item.amount)}</td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr>
                <td>Total</td>
                <td>{totalDeals}</td>
                <td>{formatMoney(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </article>
    </div>
  );
}