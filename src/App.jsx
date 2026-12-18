import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  Leaf,
  Menu,
  PackagePlus,
  Plus,
  RefreshCw,
  Truck,
  X,
} from "lucide-react";
import {
  addInventory,
  addRequest,
  completeRequest,
  getDashboard,
  resetLocalData,
} from "./data";

const moneyDate = () =>
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function App() {
  const [page, setPage] = useState("Overview");
  const [data, setData] = useState({
    inventory: [],
    requests: [],
    deliveries: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  const remote = Boolean(import.meta.env.VITE_API_BASE_URL);

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      const dashboardData = await getDashboard();
      setData(dashboardData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const totalStock = data.inventory.reduce(
    (sum, row) => sum + Number(row.quantity),
    0,
  );
  const pending = data.requests.filter(
    (row) => row.status === "Pending",
  ).length;
  const stockFor = (item) =>
    data.inventory.find(
      (row) => row.item.toLowerCase() === item.toLowerCase(),
    )?.quantity || 0;

  async function handleAddDonation(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    try {
      await addInventory({
        item: String(form.get("item")).trim(),
        quantity: Number(form.get("quantity")),
        category: String(form.get("category")),
      });

      setNotice("Donation added to inventory.");
      setModal("");
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddRequest(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    try {
      await addRequest({
        shelter: String(form.get("shelter")).trim(),
        area: String(form.get("area")).trim(),
        item: String(form.get("item")),
        quantity: Number(form.get("quantity")),
      });

      setNotice("Shelter request created.");
      setModal("");
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleComplete(id) {
    try {
      await completeRequest(id);
      setNotice("Delivery recorded and stock updated.");
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "Reset the sample data on this browser?",
    );

    if (!confirmed) return;

    try {
      const sampleData = await resetLocalData();
      setData(sampleData);
      setNotice("Sample data restored.");
    } catch (err) {
      setError(err.message);
    }
  }

  const nav = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Inventory", icon: Boxes },
    { name: "Shelter Requests", icon: ClipboardList },
    { name: "Deliveries", icon: Truck },
  ];

  const recent = useMemo(
    () => data.requests.slice(0, 4),
    [data.requests],
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <HeartHandshake size={22} />
          </div>

          <div>
            <strong>
              blanket<span>run</span>
            </strong>
            <small>WINTER AID MANAGER</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {nav.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-link ${page === name ? "active" : ""}`}
              onClick={() => {
                setPage(name);
                setMobileNav(false);
              }}
            >
              <Icon size={18} />
              <span>{name}</span>
              {page === name && (
                <ChevronRight size={15} className="nav-arrow" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="winter-card">
            <div className="winter-icon">
              <Leaf size={17} />
            </div>
            <strong>Small acts. Warm winters.</strong>
            <p>
              Keep track of every contribution and help get winter essentials
              where they are needed.
            </p>
          </div>

          <div className="profile">
            <div className="avatar">BR</div>
            <div>
              <strong>Relief Team</strong>
              <small>Project workspace</small>
            </div>
            <Activity size={17} className="profile-icon" />
          </div>
        </div>
      </aside>

      {mobileNav && (
        <button
          className="scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileNav(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{page}</strong>
          </div>

          <div className="top-actions">
            <span className={`mode-pill ${remote ? "cloud" : ""}`}>
              <span />
              {remote ? "AWS connected" : "Local demo mode"}
            </span>
            <button
              className="icon-button"
              onClick={refresh}
              title="Refresh data"
            >
              <RefreshCw size={17} />
            </button>
            <div className="date-label">{moneyDate()}</div>
          </div>
        </header>

        <div className="content">
          {error && (
            <div className="alert error-alert">
              <X size={17} />
              {error}
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {notice && (
            <div className="alert success-alert">
              <Check size={17} />
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={15} />
              </button>
            </div>
          )}

          <div className="page-heading">
            <div>
              <div className="eyebrow">WINTER RELIEF, MADE ORGANIZED</div>
              <h1>
                {page === "Overview"
                  ? "Good work starts with a clear view."
                  : page}
              </h1>
              <p>
                {page === "Overview"
                  ? "A simple place to manage donations, shelter needs and deliveries."
                  : page === "Inventory"
                    ? "Keep donated winter essentials up to date."
                    : page === "Shelter Requests"
                      ? "See what local shelters need and what is still pending."
                      : "A record of winter essentials delivered to shelters."}
              </p>
            </div>

            <div className="heading-actions">
              {page !== "Deliveries" && (
                <button
                  className="primary-button"
                  onClick={() =>
                    setModal(
                      page === "Shelter Requests" ? "request" : "donation",
                    )
                  }
                >
                  <Plus size={17} />
                  {page === "Shelter Requests" ? "Add request" : "Add donation"}
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="loading-panel">Loading your workspace…</div>
          ) : (
            <>
              {page === "Overview" && (
                <>
                  <section className="stats-grid">
                    <StatCard
                      icon={Boxes}
                      label="Items in stock"
                      value={totalStock}
                      detail="Across all item types"
                      tone="green"
                    />
                    <StatCard
                      icon={ClipboardList}
                      label="Pending requests"
                      value={pending}
                      detail="Waiting to be fulfilled"
                      tone="amber"
                    />
                    <StatCard
                      icon={Truck}
                      label="Completed deliveries"
                      value={data.deliveries.length}
                      detail="Recorded distributions"
                      tone="blue"
                    />
                    <StatCard
                      icon={HeartHandshake}
                      label="Shelters helped"
                      value={new Set(data.deliveries.map((item) => item.shelter)).size}
                      detail="With at least one delivery"
                      tone="rose"
                    />
                  </section>

                  <section className="overview-grid">
                    <div className="panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Donation inventory</h2>
                          <p>Available winter essentials</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => setPage("Inventory")}
                        >
                          View all <ChevronRight size={15} />
                        </button>
                      </div>
                      <InventoryTable rows={data.inventory.slice(0, 5)} />
                    </div>

                    <div className="panel needs-panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Needs attention</h2>
                          <p>Requests waiting for supplies</p>
                        </div>
                        <span className="count-badge">{pending}</span>
                      </div>

                      {data.requests
                        .filter((row) => row.status === "Pending")
                        .slice(0, 4)
                        .map((row) => (
                          <div className="need-row" key={row.id}>
                            <div className="need-icon">
                              <PackagePlus size={18} />
                            </div>
                            <div className="need-info">
                              <strong>{row.shelter}</strong>
                              <span>
                                {row.quantity} {row.item.toLowerCase()} · {row.area}
                              </span>
                            </div>
                            <span className="status pending">Pending</span>
                          </div>
                        ))}

                      {pending === 0 && (
                        <EmptyState text="No pending requests right now." />
                      )}

                      <button
                        className="panel-footer-link"
                        onClick={() => setPage("Shelter Requests")}
                      >
                        Manage shelter requests <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </section>

                  <section className="panel recent-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Recent shelter requests</h2>
                        <p>Latest activity in your workspace</p>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => setPage("Shelter Requests")}
                      >
                        See requests <ChevronRight size={15} />
                      </button>
                    </div>
                    <RequestTable
                      rows={recent}
                      onComplete={handleComplete}
                      stockFor={stockFor}
                    />
                  </section>
                </>
              )}

              {page === "Inventory" && (
                <section className="panel full-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All donations</h2>
                      <p>
                        {data.inventory.length} item types currently tracked
                      </p>
                    </div>
                    <span className="table-note">Quantities are in pieces</span>
                  </div>
                  <InventoryTable rows={data.inventory} detailed />
                  {data.inventory.length === 0 && (
                    <EmptyState text="No donations yet. Add your first donation to begin." />
                  )}
                </section>
              )}

              {page === "Shelter Requests" && (
                <section className="panel full-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All shelter requests</h2>
                      <p>Fulfil a request when enough stock is available.</p>
                    </div>
                    <span className="table-note">{pending} pending</span>
                  </div>
                  <RequestTable
                    rows={data.requests}
                    onComplete={handleComplete}
                    stockFor={stockFor}
                    detailed
                  />
                  {data.requests.length === 0 && (
                    <EmptyState text="No shelter requests yet." />
                  )}
                </section>
              )}

              {page === "Deliveries" && (
                <section className="panel full-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Delivery history</h2>
                      <p>Winter essentials successfully distributed</p>
                    </div>
                    <span className="table-note">
                      {data.deliveries.length} records
                    </span>
                  </div>

                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>SHELTER</th>
                          <th>ITEM</th>
                          <th>QUANTITY</th>
                          <th>DELIVERY DATE</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.deliveries.map((row) => (
                          <tr key={row.id}>
                            <td>
                              <strong>{row.shelter}</strong>
                            </td>
                            <td>{row.item}</td>
                            <td>{row.quantity} pieces</td>
                            <td>{row.date}</td>
                            <td>
                              <span className="status completed">
                                <Check size={13} /> Delivered
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {data.deliveries.length === 0 && (
                    <EmptyState text="Completed deliveries will appear here." />
                  )}
                </section>
              )}

              <footer className="page-footer">
                <span>Blanket Run · Winter aid management</span>
                <span>
                  {remote
                    ? "Data is stored in AWS DynamoDB"
                    : "Demo data is saved in this browser"}
                </span>
              </footer>

              {!remote && (
                <button className="reset-button" onClick={handleReset}>
                  Restore sample data
                </button>
              )}
            </>
          )}
        </div>
      </main>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal("");
          }}
        >
          <div className="modal">
            <div className="modal-heading">
              <div>
                <div className="eyebrow">BLANKET RUN WORKSPACE</div>
                <h2>
                  {modal === "donation"
                    ? "Add a donation"
                    : "Create shelter request"}
                </h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setModal("")}
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={
                modal === "donation" ? handleAddDonation : handleAddRequest
              }
            >
              {modal === "donation" ? (
                <>
                  <label>
                    Item name
                    <input
                      name="item"
                      placeholder="e.g. Thermal socks"
                      required
                      maxLength="50"
                    />
                  </label>

                  <div className="form-row">
                    <label>
                      Quantity
                      <input
                        name="quantity"
                        type="number"
                        min="1"
                        max="100000"
                        placeholder="e.g. 25"
                        required
                      />
                    </label>
                    <label>
                      Category
                      <select name="category">
                        <option>Clothing</option>
                        <option>Bedding</option>
                        <option>Other</option>
                      </select>
                    </label>
                  </div>

                  <div className="form-hint">
                    If this item already exists, its quantity will be increased.
                  </div>
                </>
              ) : (
                <>
                  <label>
                    Shelter name
                    <input
                      name="shelter"
                      placeholder="e.g. Hope Night Shelter"
                      required
                      maxLength="80"
                    />
                  </label>

                  <label>
                    Area / locality
                    <input
                      name="area"
                      placeholder="e.g. Civil Lines"
                      required
                      maxLength="80"
                    />
                  </label>

                  <div className="form-row">
                    <label>
                      Item needed
                      <select name="item">
                        <option>Blankets</option>
                        <option>Winter Jackets</option>
                        <option>Woollen Caps</option>
                      </select>
                    </label>
                    <label>
                      Quantity
                      <input
                        name="quantity"
                        type="number"
                        min="1"
                        max="100000"
                        placeholder="e.g. 20"
                        required
                      />
                    </label>
                  </div>
                </>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>
                <button className="primary-button" type="submit">
                  <Plus size={16} />
                  {modal === "donation" ? "Save donation" : "Create request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, detail, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

function InventoryTable({ rows, detailed = false }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ITEM</th>
            {detailed && <th>CATEGORY</th>}
            <th>AVAILABLE</th>
            <th>STOCK LEVEL</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <div className="item-cell">
                  <div className="item-symbol">
                    <Boxes size={16} />
                  </div>
                  <strong>{row.item}</strong>
                </div>
              </td>
              {detailed && <td>{row.category}</td>}
              <td>
                <strong>{row.quantity}</strong>{" "}
                <span className="muted">pieces</span>
              </td>
              <td>
                <div className="stock-track">
                  <span
                    style={{
                      width: `${Math.min(100, Math.max(4, (row.quantity / 150) * 100))}%`,
                    }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RequestTable({ rows, onComplete, stockFor, detailed = false }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>SHELTER</th>
            <th>ITEM NEEDED</th>
            <th>QUANTITY</th>
            <th>STATUS</th>
            {detailed && <th>AREA</th>}
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const availableStock = stockFor(row.item);
            const enough = availableStock >= row.quantity;

            return (
              <tr key={row.id}>
                <td>
                  <strong>{row.shelter}</strong>
                </td>
                <td>{row.item}</td>
                <td>{row.quantity} pieces</td>
                <td>
                  <span className={`status ${row.status.toLowerCase()}`}>
                    {row.status}
                  </span>
                </td>
                {detailed && <td>{row.area}</td>}
                <td>
                  {row.status === "Completed" ? (
                    <span className="done-label">
                      <Check size={14} /> Done
                    </span>
                  ) : (
                    <button
                      className="small-action"
                      disabled={!enough}
                      title={
                        !enough
                          ? `Need ${row.quantity - availableStock} more ${row.item}`
                          : "Record delivery"
                      }
                      onClick={() => onComplete(row.id)}
                    >
                      Mark delivered <ArrowDownRight size={14} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <ClipboardList size={20} />
      </div>
      <p>{text}</p>
    </div>
  );
}

export default App;
