import AppWorkspace from "../../layouts/AppWorkspace";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Package,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from "lucide-react";

import { API_BASE } from "../../config/api";

import "./Inventory.css";

const hasValue = (value) =>
  value !== null && value !== undefined && value !== "";

const formatNumber = (value) =>
  hasValue(value) && Number.isFinite(Number(value))
    ? new Intl.NumberFormat("th-TH", {
        maximumFractionDigits: 2,
      }).format(Number(value))
    : "—";

function getStockStatus(product) {
  const { StockQuantity, MinimumStock } = product;

  if (!hasValue(StockQuantity)) {
    return { label: "Unknown", type: "unknown" };
  }

  if (Number(StockQuantity) <= 0) {
    return { label: "Out of Stock", type: "danger" };
  }

  if (
    hasValue(MinimumStock) &&
    Number(StockQuantity) <= Number(MinimumStock)
  ) {
    return { label: "Low Stock", type: "warning" };
  }

  return { label: "In Stock", type: "success" };
}

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [stockStatus, setStockStatus] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedProduct, setSelectedProduct] = useState(null);

  const dialogRef = useRef(null);

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/products`, {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load products");
      }

      setProducts(result.data || []);
      setPage(1);
    } catch (err) {
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (selectedProduct && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
    }
  }, [selectedProduct]);

  const categories = useMemo(
    () =>
      [...new Set(
        products.map((p) => p.Category).filter(Boolean)
      )].sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      const text = [
        product.SKU,
        product.ProductName,
        product.Category,
        product.Brand,
      ].join(" ").toLowerCase();

      return (
        text.includes(keyword) &&
        (!category || product.Category === category) &&
        (!stockStatus ||
          getStockStatus(product).type === stockStatus)
      );
    });
  }, [products, search, category, stockStatus]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const stats = [
    {
      title: "Total Products",
      value: products.length,
      icon: Package,
      color: "blue",
    },
    {
      title: "Active Products",
      value: products.filter((p) => p.IsActive === true).length,
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Low Stock",
      value: products.filter(
        (p) => getStockStatus(p).type === "warning"
      ).length,
      icon: CircleAlert,
      color: "orange",
    },
    {
      title: "Out of Stock",
      value: products.filter(
        (p) => getStockStatus(p).type === "danger"
      ).length,
      icon: Boxes,
      color: "red",
    },
  ];

  function resetFilters() {
    setSearch("");
    setCategory("");
    setStockStatus("");
    setPage(1);
  }

  return (
    <AppWorkspace title="Safety Inventory" description="Inventory Management" icon={Package} items={[{ id: "products", name: "Products", icon: Package }]} active="products">
    <section className="inv-page">

      <div className="inv-header">
        <div className="inv-heading">
          <div className="inv-header-icon">
            <Package size={27} />
          </div>

          <div>
            <h1>Inventory Management</h1>
            <p>จัดการข้อมูลสินค้าและตรวจสอบสถานะสต็อก</p>
          </div>
        </div>

        <button
          className="inv-primary"
          onClick={loadProducts}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "inv-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Overview */}

      <div className="inv-stats">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div className="inv-stat" key={title}>
            <div className={`inv-stat-icon ${color}`}>
              <Icon size={22} />
            </div>

            <div>
              <span>{title}</span>
              <strong>
                {loading || error ? "—" : formatNumber(value)}
              </strong>
            </div>
          </div>
        ))}
      </div>

      {/* Products */}

      <div className="inv-card">

        <div className="inv-card-heading">
          <div>
            <h2>Products</h2>
            <p>{formatNumber(filteredProducts.length)} รายการ</p>
          </div>
        </div>

        <div className="inv-toolbar">

          <label className="inv-search">
            <Search size={18} />

            <input
              aria-label="ค้นหาสินค้า"
              placeholder="ค้นหา SKU, ชื่อสินค้า..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            aria-label="หมวดหมู่"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>

            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="สถานะสต็อก"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Stock Status</option>
            <option value="success">In Stock</option>
            <option value="warning">Low Stock</option>
            <option value="danger">Out of Stock</option>
            <option value="unknown">Unknown</option>
          </select>

          <button
            className="inv-secondary"
            onClick={resetFilters}
          >
            Clear
          </button>

        </div>

        {error && (
          <div className="inv-error" role="alert">
            <CircleAlert size={19} />
            {error}
          </div>
        )}

        <div className="inv-table-wrapper">

          <table className="inv-table">

            <colgroup>
              <col style={{ width: "12%" }} />
              <col style={{ width: "28%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "4%" }} />
            </colgroup>

            <thead>
              <tr>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Manufacturer</th>
                <th>Unit Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={8} className="inv-empty">
                    Loading products...
                  </td>
                </tr>
              ) : visibleProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="inv-empty">
                    {error ? "โหลดข้อมูลไม่สำเร็จ" : "ไม่พบสินค้า"}
                  </td>
                </tr>
              ) : (
                visibleProducts.map((product) => {

                  const status = getStockStatus(product);

                  return (
                    <tr key={product.ROWID}>

                      <td title={product.SKU || ""}>
                        <span className="inv-ellipsis">
                          {product.SKU || "—"}
                        </span>
                      </td>

                      <td>
                        <button
                          className="inv-product-name"
                          onClick={() => setSelectedProduct(product)}
                          title={product.ProductName || ""}
                        >
                          {product.ProductName || "—"}
                        </button>
                      </td>

                      <td title={product.Category || ""}>
                        <span className="inv-ellipsis">
                          {product.Category || "—"}
                        </span>
                      </td>

                      <td title={product.Brand || ""}>
                        <span className="inv-ellipsis">
                          {product.Brand || "—"}
                        </span>
                      </td>

                      <td className="inv-number">
                        {formatNumber(product.SellingPrice)}
                        {hasValue(product.SellingPrice) &&
                          product.Currency &&
                          ` ${product.Currency}`}
                      </td>

                      <td className="inv-number">
                        {formatNumber(product.StockQuantity)}
                      </td>

                      <td>
                        <span className={`inv-badge ${status.type}`}>
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <button
                          className="inv-icon-button"
                          aria-label="ดูรายละเอียดสินค้า"
                          onClick={() => setSelectedProduct(product)}
                        >
                          <Eye size={17} />
                        </button>
                      </td>

                    </tr>
                  );
                })
              )}

            </tbody>

          </table>

        </div>

        {/* Pagination */}

        <div className="inv-pagination">

          <span>
            {filteredProducts.length
              ? `${(currentPage - 1) * pageSize + 1}–${Math.min(
                  currentPage * pageSize,
                  filteredProducts.length
                )}`
              : "0"} จาก {filteredProducts.length} รายการ
          </span>

          <div className="inv-pagination-controls">

            <select
              aria-label="จำนวนรายการต่อหน้า"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>

            <button
              className="inv-icon-button"
              aria-label="หน้าก่อนหน้า"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft size={19} />
            </button>

            <span>{currentPage} / {totalPages}</span>

            <button
              className="inv-icon-button"
              aria-label="หน้าถัดไป"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              <ChevronRight size={19} />
            </button>

          </div>
        </div>

      </div>

      {/* Product Details */}

      <dialog
        ref={dialogRef}
        className="inv-dialog"
        onClose={() => setSelectedProduct(null)}
      >
        {selectedProduct && (
          <>
            <div className="inv-dialog-header">
              <h2>Product Details</h2>

              <button
                className="inv-icon-button"
                onClick={() => dialogRef.current.close()}
                aria-label="ปิดรายละเอียด"
              >
                <X size={21} />
              </button>
            </div>

            <h3>{selectedProduct.ProductName || "—"}</h3>

            <div className="inv-details">
              {[
                ["SKU", selectedProduct.SKU],
                ["Category", selectedProduct.Category],
                ["Manufacturer", selectedProduct.Brand],
                ["Unit", selectedProduct.Unit],
                ["Stock Quantity", formatNumber(selectedProduct.StockQuantity)],
                ["Reorder Level", formatNumber(selectedProduct.MinimumStock)],
                ["Unit Price", formatNumber(selectedProduct.SellingPrice)],
                ["Currency", selectedProduct.Currency],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value || "—"}</strong>
                </div>
              ))}
            </div>

            <div className="inv-description">
              <h4>Description</h4>
              <p>{selectedProduct.Description || "—"}</p>
            </div>
          </>
        )}
      </dialog>

    </section>
    </AppWorkspace>
  );
}