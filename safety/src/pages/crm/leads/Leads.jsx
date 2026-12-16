import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  RefreshCw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  List,
  Users,
  X,
} from "lucide-react";

import "./Leads.css";

const columns = [
  { key: "full_name", label: "Lead Name" },
  { key: "company_name", label: "Company" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "lead_status", label: "Lead Status" },
  { key: "lead_source", label: "Lead Source" },
  { key: "owner_name", label: "Lead Owner" },
];

export default function Leads() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [limit, setLimit] = useState(25);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState([]);

  const filtered = useMemo(() => {
    return records.filter((record) => {
      const text = [
        record.full_name,
        record.company_name,
        record.email,
        record.phone,
      ].join(" ").toLowerCase();

      return (
        text.includes(search.toLowerCase()) &&
        (!status || record.lead_status === status) &&
        (!source || record.lead_source === source)
      );
    });
  }, [records, search, status, source]);

  const statuses = [
    ...new Set(records.map((r) => r.lead_status).filter(Boolean))
  ];

  const sources = [
    ...new Set(records.map((r) => r.lead_source).filter(Boolean))
  ];

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / limit)
  );

  const visibleRecords = filtered.slice(
    (page - 1) * limit,
    page * limit
  );

  function toggleRecord(id) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function resetFilters() {
    setSearch("");
    setStatus("");
    setSource("");
    setPage(1);
    setSelected([]);
  }

  return (
    <section className="crm-leads">

      {/* Header */}
      <div className="leads-heading">

        <div>
          <h1>Leads</h1>
          <p>จัดการข้อมูลลูกค้ามุ่งหวังและติดตามการขาย</p>
        </div>

        <div className="leads-actions">

          <button
            className="leads-btn"
            disabled
            title="รอเชื่อมต่อ Export API"
          >
            <Download size={16} />
            Export
          </button>

          <button
            className="leads-btn primary"
            disabled
            title="รอเปิดใช้งาน Create Lead"
          >
            <Plus size={18} />
            Create Lead
          </button>

        </div>

      </div>

      {/* Toolbar */}
      <div className="leads-toolbar">

        <div className="leads-toolbar-left">

          <div className="leads-view">
            <List size={17} />
            All Leads
          </div>

          <button
            className={`leads-btn ${showFilters ? "active" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal size={16} />
            Filters
          </button>

          <div className="leads-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="ค้นหาชื่อ บริษัท เบอร์โทร..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

          </div>

        </div>

        <div className="leads-toolbar-right">

          <span>{filtered.length} Records</span>

          <button
            className="leads-icon-btn"
            onClick={resetFilters}
            title="Reset filters"
          >
            <RefreshCw size={17} />
          </button>

        </div>

      </div>

      <div className="leads-workspace">

        {/* Filters */}
        {showFilters && (

          <aside className="leads-filter-panel">

            <div className="leads-filter-heading">
              <h3>Advanced Filters</h3>

              <button
                className="leads-icon-btn"
                onClick={() => setShowFilters(false)}
              >
                <X size={17} />
              </button>
            </div>

            <label>Lead Status</label>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>

              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label>Lead Source</label>

            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Sources</option>

              {sources.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button
              className="leads-btn"
              onClick={resetFilters}
            >
              Clear Filters
            </button>

          </aside>

        )}

        {/* Data Table */}
        <div className="leads-table-panel">

          {selected.length > 0 && (
            <div className="leads-selected">
              Selected {selected.length} records

              <button onClick={() => setSelected([])}>
                Clear
              </button>
            </div>
          )}

          <div className="leads-table-scroll">

            <table className="leads-table">

              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select all records"
                      checked={
                        visibleRecords.length > 0 &&
                        visibleRecords.every((r) =>
                          selected.includes(r.id)
                        )
                      }
                      onChange={(e) => {
                        const ids = visibleRecords.map((r) => r.id);

                        setSelected((previous) =>
                          e.target.checked
                            ? [...new Set([...previous, ...ids])]
                            : previous.filter((id) => !ids.includes(id))
                        );
                      }}
                    />
                  </th>

                  {columns.map((column) => (
                    <th key={column.key}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {visibleRecords.map((record) => (

                  <tr key={record.id}>

                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select record ${record.id}`}
                        checked={selected.includes(record.id)}
                        onChange={() => toggleRecord(record.id)}
                      />
                    </td>

                    {columns.map((column) => (
                      <td key={column.key}>

                        {column.key === "lead_status" ? (
                          <span className="leads-status">
                            {record[column.key] || "ไม่ระบุ"}
                          </span>
                        ) : (
                          record[column.key] || "-"
                        )}

                      </td>
                    ))}

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {visibleRecords.length === 0 && (

            <div className="leads-empty">

              <Users size={42} />

              <h3>No Records</h3>

              <p>
                {records.length === 0
                  ? "รอเชื่อมต่อข้อมูลจาก PostgreSQL API"
                  : "ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา"}
              </p>

            </div>

          )}

          {/* Pagination */}
          <footer className="leads-pagination">

            <div>
              Records: {filtered.length}
            </div>

            <div className="leads-page-actions">

              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>

              <button
                className="leads-icon-btn"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={18} />
              </button>

              <span>{page} / {totalPages}</span>

              <button
                className="leads-icon-btn"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={18} />
              </button>

            </div>

          </footer>

        </div>

      </div>

    </section>
  );
}