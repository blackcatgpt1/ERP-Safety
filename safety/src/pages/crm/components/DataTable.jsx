import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Database,
  LoaderCircle,
  AlertCircle,
  Eye,
  X,
} from "lucide-react";

import crmApi from "../../../services/crmApi";
import "./DataTable.css";
import { Plus } from "lucide-react";
import RecordForm from "./RecordForm";
import RecordDetails from "./RecordDetails";

export default function DataTable({
  moduleName,
  title,
  description,
  columns = [],
  filters = [],
  onView,
}) {
  const [records, setRecords] = useState([]);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const createLabels = {
    leads: "Create Lead",
    contacts: "Create Contact",
    accounts: "Create Account",
    deals: "Create Deal",
  };

  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [filterValues, setFilterValues] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function loadRecords() {
      setLoading(true);
      setError("");

      try {
        const result = await crmApi.getRecords(moduleName, {
          page,
          limit,
          search: keyword,
          ...filterValues,
        });

        if (!active) return;

        const pages = Math.max(1, Number(result.pagination?.totalPages || 1));

        setRecords(result.records || []);
        setTotal(Number(result.pagination?.total || 0));
        setTotalPages(pages);

        if (page > pages) {
          setPage(pages);
        }
      } catch (err) {
        if (!active) return;

        setRecords([]);
        setTotal(0);
        setTotalPages(1);

        setError(err.message || "Unable to load records");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      active = false;
    };
  }, [moduleName, page, limit, keyword, filterValues, refreshKey]);

  function refresh() {
    setRefreshKey((previous) => previous + 1);
  }

  function handleCreateSuccess() {
    setShowCreateForm(false);
    setSearch("");
    setKeyword("");
    setFilterValues({});
    setPage(1);
    refresh();

    setSuccessMessage("Record created successfully");
  }

  useEffect(() => {
    if (!successMessage) return;

    const timer = setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [successMessage]);

  function handleEditSuccess() {
    setEditingRecord(null);
    refresh();
    setSuccessMessage("Record updated successfully");
  }

  function handleDeleteSuccess() {
    setSelectedRecordId(null);
    setEditingRecord(null);
    setPage(1);
    refresh();
    setSuccessMessage("Record deleted successfully");
  }

  function clearFilters() {
    setSearch("");
    setKeyword("");
    setFilterValues({});
    setPage(1);
  }

  function updateFilter(key, value) {
    setFilterValues((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPage(1);
  }

  function openRecordDetails(record) {
    if (record?.id == null) return;

    setSelectedRecordId(record.id);
  }

  function closeRecordDetails() {
    setSelectedRecordId(null);
  }

  return (
    <section className="crm-records">
      <div className="crm-records-heading">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>

        {createLabels[moduleName] && (
          <button
            type="button"
            className="crm-records-create-button"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus size={19} />
            {createLabels[moduleName]}
          </button>
        )}
      </div>

      {successMessage && (
        <div className="crm-records-success" role="status">
          {successMessage}
        </div>
      )}

      <div className="crm-records-summary">
        <div className="crm-records-summary-icon">
          <Database size={23} />
        </div>

        <div>
          <span>Total Records</span>
          <h2>{loading ? "..." : total.toLocaleString()}</h2>
        </div>
      </div>

      <div className="crm-records-panel">
        <div className="crm-records-toolbar">
          <div className="crm-records-toolbar-left">
            <span className="crm-records-view">All {title}</span>

            <div className="crm-records-search">
              <Search size={17} />

              <input
                type="search"
                aria-label={`Search ${title}`}
                placeholder={`Search ${title.toLowerCase()}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {filters.length > 0 && (
              <button
                type="button"
                className="crm-records-button"
                onClick={() => setShowFilters((value) => !value)}
              >
                <SlidersHorizontal size={16} />
                Filters
              </button>
            )}
          </div>

          <button
            type="button"
            className="crm-records-button"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {showFilters && (
          <div className="crm-records-filters">
            {filters.map((filter) => (
              <label key={filter.key}>
                <span>{filter.label}</span>

                <select
                  value={filterValues[filter.key] || ""}
                  onChange={(e) => updateFilter(filter.key, e.target.value)}
                >
                  <option value="">All</option>

                  {(filter.options || []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <button
              type="button"
              className="crm-records-button"
              onClick={clearFilters}
            >
              <X size={16} />
              Clear Filters
            </button>
          </div>
        )}

        {error ? (
          <div className="crm-records-state">
            <AlertCircle size={38} />
            <h3>Unable to load data</h3>
            <p>{error}</p>

            <button
              type="button"
              className="crm-records-button"
              onClick={refresh}
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="crm-records-state">
            <LoaderCircle size={32} className="crm-records-spinner" />
            <p>Loading records...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="crm-records-state">
            <Database size={38} />
            <h3>No Records Found</h3>
            <p>ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</p>
          </div>
        ) : (
          <div className="crm-records-table-scroll">
            <table className="crm-records-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}

                  {onView && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {["full_name", "account_name", "deal_name"].includes(
                          column.key,
                        ) ? (
                          <button
                            type="button"
                            className="crm-record-name-button"
                            onClick={() => openRecordDetails(record)}
                          >
                            {record[column.key] || "-"}
                          </button>
                        ) : column.render ? (
                          column.render(record[column.key], record)
                        ) : (
                          (record[column.key] ?? "-")
                        )}
                      </td>
                    ))}

                    {onView && (
                      <td>
                        <button
                          type="button"
                          className="crm-records-icon-button"
                          title="View details"
                          aria-label={`View record ${record.id}`}
                          onClick={() => onView(record)}
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="crm-records-pagination">
          <span>
            {total > 0
              ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total.toLocaleString()} records`
              : "0 records"}
          </span>

          <div className="crm-records-page-actions">
            <select
              aria-label="Records per page"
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
              type="button"
              className="crm-records-icon-button"
              aria-label="Previous page"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              {page} / {totalPages}
            </span>

            <button
              type="button"
              className="crm-records-icon-button"
              aria-label="Next page"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </footer>
      </div>

      {showCreateForm && (
        <RecordForm
          moduleName={moduleName}
          onClose={() => setShowCreateForm(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {editingRecord && (
        <RecordForm
          key={`${moduleName}-${editingRecord.id}`}
          moduleName={moduleName}
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {selectedRecordId !== null && !editingRecord && (
        <RecordDetails
          moduleName={moduleName}
          recordId={selectedRecordId}
          onClose={closeRecordDetails}
          onEdit={setEditingRecord}
          onDelete={handleDeleteSuccess}
        />
      )}
    </section>
  );
}
