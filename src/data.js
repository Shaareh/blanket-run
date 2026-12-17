const initialData = {
  inventory: [
    { id: "i1", item: "Blankets", quantity: 120, unit: "pieces", category: "Bedding" },
    { id: "i2", item: "Winter Jackets", quantity: 65, unit: "pieces", category: "Clothing" },
    { id: "i3", item: "Woollen Caps", quantity: 48, unit: "pieces", category: "Clothing" }
  ],
  requests: [
    { id: "r1", shelter: "Hope Night Shelter", area: "Civil Lines", item: "Blankets", quantity: 35, status: "Pending", createdAt: "2026-12-15" },
    { id: "r2", shelter: "City Care Home", area: "Shastri Nagar", item: "Winter Jackets", quantity: 20, status: "Pending", createdAt: "2026-12-16" },
    { id: "r3", shelter: "Community Relief Centre", area: "Sadar", item: "Blankets", quantity: 15, status: "Completed", createdAt: "2026-12-12" }
  ],
  deliveries: [
    { id: "d1", shelter: "Community Relief Centre", item: "Blankets", quantity: 15, date: "2026-12-12" }
  ]
};

const KEY = "blanket-run-data-v1";

function readData() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : structuredClone(initialData);
  } catch {
    return structuredClone(initialData);
  }
}

function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

const useRemote = () => Boolean(import.meta.env.VITE_API_BASE_URL);

async function request(path, options = {}) {
  const base = import.meta.env.VITE_API_BASE_URL;
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Something went wrong.");
  return body;
}

export async function getDashboard() {
  if (useRemote()) return request("/dashboard");
  const data = readData();
  return {
    inventory: data.inventory,
    requests: data.requests,
    deliveries: data.deliveries,
    mode: "local"
  };
}

export async function addInventory(payload) {
  if (useRemote()) return request("/inventory", { method: "POST", body: JSON.stringify(payload) });
  const data = readData();
  const existing = data.inventory.find(x => x.item.toLowerCase() === payload.item.toLowerCase());
  if (existing) {
    existing.quantity += Number(payload.quantity);
    existing.category = payload.category;
  } else {
    data.inventory.unshift({ ...payload, id: crypto.randomUUID(), quantity: Number(payload.quantity), unit: "pieces" });
  }
  saveData(data);
  return { message: "Donation added." };
}

export async function addRequest(payload) {
  if (useRemote()) return request("/requests", { method: "POST", body: JSON.stringify(payload) });
  const data = readData();
  data.requests.unshift({
    ...payload,
    id: crypto.randomUUID(),
    quantity: Number(payload.quantity),
    status: "Pending",
    createdAt: new Date().toISOString().slice(0, 10)
  });
  saveData(data);
  return { message: "Shelter request added." };
}

export async function completeRequest(id) {
  if (useRemote()) return request(`/requests/${id}/complete`, { method: "POST" });
  const data = readData();
  const row = data.requests.find(x => x.id === id);
  if (!row || row.status === "Completed") throw new Error("This request is already completed or does not exist.");
  const stock = data.inventory.find(x => x.item.toLowerCase() === row.item.toLowerCase());
  if (!stock || stock.quantity < row.quantity) throw new Error(`Not enough ${row.item} in inventory.`);
  stock.quantity -= row.quantity;
  row.status = "Completed";
  data.deliveries.unshift({
    id: crypto.randomUUID(),
    shelter: row.shelter,
    item: row.item,
    quantity: row.quantity,
    date: new Date().toISOString().slice(0, 10)
  });
  saveData(data);
  return { message: "Request marked as delivered." };
}

export function resetLocalData() {
  if (useRemote()) throw new Error("Reset is available only in local demo mode.");
  localStorage.removeItem(KEY);
  return getDashboard();
}
