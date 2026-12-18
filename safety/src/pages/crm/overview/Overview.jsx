import { useEffect, useState } from "react";
import { API_BASE } from "../../../config/api";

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
    key: "accounts",
    title: "Accounts",
    subtitle: "บริษัทลูกค้า",
    icon: Building2,
    color: "blue",
  },
  {
    key: "contacts",
    title: "Contacts",
    subtitle: "ผู้ติดต่อ",
    icon: Users,
    color: "purple",
  },
  {
    key: "leads",
    title: "Leads",
    subtitle: "ลูกค้ามุ่งหวัง",
    icon: UserRoundPlus,
    color: "orange",
  },
  {
    key: "deals",
    title: "Deals",
    subtitle: "โอกาสทางการขาย",
    icon: Handshake,
    color: "green",
  },
  {
    key: "products",
    title: "Products",
    subtitle: "สินค้า",
    icon: Package,
    color: "cyan",
  },
  {
    key: "vendors",
    title: "Vendors",
    subtitle: "ผู้ขาย",
    icon: Truck,
    color: "pink",
  },
];

function formatMoney(value, currency = "THB") {
  try {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return `${Number(value).toLocaleString()} ${currency}`;
  }
}

async function fetchData(endpoint, signal) {
  const response = await fetch(
    `${API_BASE}${endpoint}`,
    {
      credentials: "include",
      signal,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      response.status === 403
        ? "คุณไม่มีสิทธิ์เข้าถึงข้อมูล CRM"
        : result.message || "ไม่สามารถโหลดข้อมูลได้"
    );
  }

  return result.data;
}

export default function Overview() {
  const [overview, setOverview] = useState({});
  const [pipeline, setPipeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCRM() {
      try {
        setLoading(true);
        setError("");

        const [overviewData, pipelineData] =
          await Promise.all([
            fetchData(
              "/crm/overview",
              controller.signal
            ),
            fetchData(
              "/crm/pipeline",
              controller.signal
            ),
          ]);

        setOverview(overviewData);

        setPipeline(
          pipelineData.map((item) => ({
            stage: item.stage,
            deals: Number(item.total_deals),
            amount: Number(item.total_amount),
            currency: item.currency_code || "Unknown",
          }))
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCRM();

    return () => controller.abort();
  }, []);

  const totalsByCurrency = pipeline.reduce(
    (totals, item) => {
      totals[item.currency] =
        (totals[item.currency] || 0) + item.amount;

      return totals;
    },
    {}
  );

  const totalDeals = pipeline.reduce(
    (sum, item) => sum + item.deals,
    0
  );

  const monthLabel = new Intl.DateTimeFormat(
    "en-US",
    {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Bangkok",
    }
  ).format(new Date());

  if (loading) {
    return (
      <div className="crm-panel">
        Loading CRM data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="crm-panel">
        <h2>Unable to load CRM</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="crm-overview">
      <div className="crm-section-heading">
        <div>
          <h2>CRM Overview</h2>
          <p>ภาพรวมข้อมูลลูกค้าและการขาย</p>
        </div>

        <span style={{ color: "#16a34a" }}>
          Live Data
        </span>
      </div>

      {/* KPI CARDS */}

      <div className="crm-kpi-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              className="crm-kpi-card"
              key={card.key}
            >
              <div
                className={`crm-kpi-icon ${card.color}`}
              >
                <Icon size={23} />
              </div>

              <div className="crm-kpi-details">
                <span>{card.title}</span>

                <h3>
                  {overview[card.key] == null
                    ? "-"
                    : Number(
                        overview[card.key]
                      ).toLocaleString()}
                </h3>

                <small>{card.subtitle}</small>
              </div>
            </article>
          );
        })}
      </div>

      {/* MONTHLY SUMMARY */}

      <div className="crm-summary-grid">
        <article className="crm-panel">
          <span>Monthly Pipeline Value</span>

          {Object.entries(totalsByCurrency).map(
            ([currency, amount]) => (
              <h2 key={currency}>
                {formatMoney(amount, currency)}
              </h2>
            )
          )}

          {pipeline.length === 0 && (
            <h2>ไม่มีรายการ</h2>
          )}

          <small>{monthLabel}</small>
        </article>

        <article className="crm-panel">
          <span>Monthly Deals</span>
          <h2>{totalDeals}</h2>
          <small>จำนวน Deals ตามวันที่ปิด</small>
        </article>
      </div>

      {/* SALES PIPELINE */}

      <article className="crm-panel">
        <div className="crm-section-heading">
          <div>
            <h2>Sales Pipeline</h2>
            <p>สรุปมูลค่าแยกตามขั้นตอนการขาย</p>
          </div>

          <span>{monthLabel}</span>
        </div>

        <div className="crm-pipeline">
          {pipeline.map((item) => {
            const total =
              totalsByCurrency[item.currency];

            const percentage =
              total > 0
                ? Math.max(
                    0,
                    Math.min(
                      100,
                      (item.amount / total) * 100
                    )
                  )
                : 0;

            return (
              <div
                className="crm-pipeline-row"
                key={`${item.stage}-${item.currency}`}
              >
                <div className="crm-pipeline-label">
                  <strong>{item.stage}</strong>

                  <span>
                    {item.deals} Deals ·{" "}
                    {formatMoney(
                      item.amount,
                      item.currency
                    )}
                  </span>
                </div>

                <div className="crm-progress-track">
                  <div
                    className="crm-progress-value"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* PIPELINE TABLE */}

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
                <tr
                  key={`${item.stage}-${item.currency}`}
                >
                  <td>{item.stage}</td>
                  <td>{item.deals}</td>
                  <td>
                    {formatMoney(
                      item.amount,
                      item.currency
                    )}
                  </td>
                </tr>
              ))}

              {pipeline.length === 0 && (
                <tr>
                  <td colSpan="3">
                    ไม่มีข้อมูลในเดือนนี้
                  </td>
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr>
                <td>Total</td>
                <td>{totalDeals}</td>

                <td>
                  {Object.entries(
                    totalsByCurrency
                  ).map(([currency, amount]) => (
                    <div key={currency}>
                      {formatMoney(amount, currency)}
                    </div>
                  ))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </article>
    </div>
  );
}