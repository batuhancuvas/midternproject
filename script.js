/******************************
 * NutriShip – Full JS (Final, Adjusted)
 ******************************/

/* ===== Storage Keys ===== */
const USERS_KEY       = "nutriship_users";
const SESSION_KEY     = "nutriship_session";
const ORDERS_KEY      = "nutriship_orders";
const ORDER_SEQ_KEY   = "nutriship_order_seq";
const INVENTORY_KEY   = "nutriship_inventory";
const CONTAINERS_KEY  = "nutriship_containers";
const CONT_SEQ_KEY    = "nutriship_container_seq";

/* ===== Session / DB Helpers ===== */
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
}
function setSession(obj) {
  if (obj) localStorage.setItem(SESSION_KEY, JSON.stringify(obj));
  else localStorage.removeItem(SESSION_KEY);
}
function readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch { return []; }
}
function writeUsers(list) {
  localStorage.setItem(USERS_KEY, JSON.stringify(list));
}
function readOrders() {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []; } catch { return []; }
}
function writeOrders(list) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
}
function nextOrderId() {
  let n = Number(localStorage.getItem(ORDER_SEQ_KEY) || "1000");
  n += 1;
  localStorage.setItem(ORDER_SEQ_KEY, String(n));
  return `ORD-${n}`;
}

/* ===== Containers Helpers ===== */
function readContainers() {
  try { return JSON.parse(localStorage.getItem(CONTAINERS_KEY)) || []; } catch { return []; }
}
function writeContainers(list) {
  localStorage.setItem(CONTAINERS_KEY, JSON.stringify(list));
}
function nextContainerId() {
  let n = Number(localStorage.getItem(CONT_SEQ_KEY) || "0");
  n += 1;
  localStorage.setItem(CONT_SEQ_KEY, String(n));
  return `CNT-${n}`;
}

/* ===== Inventory ===== */
function readInventory() {
  try { return JSON.parse(localStorage.getItem(INVENTORY_KEY)) || []; } catch { return []; }
}
function writeInventory(list) {
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(list));
}
function ensureInventorySeed() {
  const cur = readInventory();
  if (cur.length) return;
  writeInventory([
    { sku: "WPC 80",       category: "Protein Concentrate", quantity: 5000, min_stock: 1000 },
    { sku: "WPC 90",       category: "Protein Concentrate", quantity: 4000, min_stock: 800 },
    { sku: "Maltodextrin", category: "Carbohydrate",        quantity: 6000, min_stock: 1200 },
    { sku: "Dextrose",     category: "Carbohydrate",        quantity: 6000, min_stock: 1200 }
  ]);
}
ensureInventorySeed();
function findInvByVariant(variant) {
  return readInventory().find(x => x.sku === variant);
}

/* ===== Vehicles (Fleet) ===== */
const VEHICLES = [
  { id:"S001", type:"Ship",  name:"BlueSea",     capacity:100000, fuelPerKm:40, crew:20000, maintenance:10000 },
  { id:"S002", type:"Ship",  name:"OceanStar",   capacity:120000, fuelPerKm:50, crew:25000, maintenance:12000 },
  { id:"S003", type:"Ship",  name:"AegeanWind",  capacity: 90000, fuelPerKm:35, crew:18000, maintenance: 8000 },
  { id:"T001", type:"Truck", name:"RoadKing",    capacity:10000,  fuelPerKm:8,  crew:3000,  maintenance:2000 },
  { id:"T002", type:"Truck", name:"FastMove",    capacity:12000,  fuelPerKm:9,  crew:3500,  maintenance:2500 },
  { id:"T003", type:"Truck", name:"CargoPro",    capacity: 9000,  fuelPerKm:7,  crew:2800,  maintenance:2000 },
  { id:"T004", type:"Truck", name:"HeavyLoad",   capacity:15000,  fuelPerKm:10, crew:4000,  maintenance:3000 }
];
function readVehicles() {
  return VEHICLES;
}

/* ===== Crypto ===== */
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,"0")).join("");
}

/* ===== Utils ===== */
function formatTRY(n) {
  return new Intl.NumberFormat('tr-TR', {
    style:'currency',
    currency:'TRY',
    maximumFractionDigits:0
  }).format(n || 0);
}
function fmtDate(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ts; }
}
function toast(msg) {
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:8px 12px;border-radius:10px;z-index:9999;opacity:.95";
  document.body.appendChild(t);
  setTimeout(()=>t.remove(),1400);
}
function copyToClipboard(text) {
  navigator.clipboard?.writeText(text)
    .then(()=>toast(`Copied: ${text}`))
    .catch(()=>alert(`Copied: ${text}`));
}
function isAdminSession() {
  const s = getSession();
  return !!(s && s.email && s.email.toLowerCase().includes("admin"));
}

/* ===== Distance (Algorithm placeholder) ===== */
const DISTANCE_KM = {
  Berlin:3000,
  Paris:2800,
  London:3200,
  Rome:2200,
  Istanbul:1000
};
async function getDistanceKmFromMugla(destination) {
  return DISTANCE_KM[destination] || 3000;
}

/* ===== Router ===== */
const routes = ["home","login","register","create-shipment","my-orders","track-shipment","admin"];
function showSection(route) {
  if (!routes.includes(route)) route = "home";
  document.querySelectorAll(".section").forEach(sec => {
    const active = sec.id === route;
    sec.classList.toggle("active", active);
    sec.setAttribute("aria-hidden", active ? "false" : "true");
  });
  document.querySelectorAll('.nav a[data-route]').forEach(a => {
    a.classList.toggle("active", a.dataset.route === route);
  });

  updateAuthUI();
  if (route === "my-orders") renderMyOrders();
}
document.querySelectorAll('.nav a[data-route]').forEach(a => {
  a.addEventListener("click", e => {
    e.preventDefault();
    const r = a.dataset.route;
    history.pushState({route:r}, "", `#${r}`);
    showSection(r);
  });
});
window.addEventListener("popstate", () => {
  const r = (location.hash || "#home").slice(1);
  showSection(r);
});
showSection((location.hash || "#home").slice(1));

/* ===== Auth UI ===== */
const btnLogout = document.getElementById("btn-logout");
if (btnLogout) {
  btnLogout.addEventListener("click", () => {
    setSession(null);
    updateAuthUI();
    history.pushState({route:"home"}, "", "#home");
    showSection("home");
  });
}
function updateAuthUI() {
  const sess = getSession();
  const linkLogin = document.getElementById("link-login");
  const linkRegister = document.getElementById("link-register");
  const linkAdmin = document.getElementById("link-admin");
  const btnLogout = document.getElementById("btn-logout");

  if (!linkLogin || !linkRegister || !btnLogout) return;

  if (sess) {
    linkLogin.hidden = true;
    linkRegister.hidden = true;
    btnLogout.hidden = false;
    btnLogout.textContent = `Logout (${sess.name.split(" ")[0]})`;
    if (linkAdmin) linkAdmin.hidden = !isAdminSession();
  } else {
    linkLogin.hidden = false;
    linkRegister.hidden = false;
    btnLogout.hidden = true;
    if (linkAdmin) linkAdmin.hidden = true;
  }
}

/* ===== Login ===== */
const loginForm = document.getElementById("loginForm");
const loginMsg  = document.getElementById("loginMsg");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginMsg.className = "msg";
    loginMsg.textContent = "";
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const pass  = document.getElementById("loginPass").value;
    const users = readUsers();
    const u = users.find(x => x.email === email);
    if (!u) {
      loginMsg.classList.add("error");
      loginMsg.textContent = "Invalid email or password.";
      return;
    }
    const hash = await sha256Hex(pass);
    if (hash !== u.passHash) {
      loginMsg.classList.add("error");
      loginMsg.textContent = "Invalid email or password.";
      return;
    }
    setSession({ email:u.email, name:u.name, loginAt:Date.now() });
    loginMsg.classList.add("ok");
    loginMsg.textContent = "Login successful.";
    updateAuthUI();
    setTimeout(() => {
      history.pushState({route:"home"}, "", "#home");
      showSection("home");
    }, 600);
  });
}

/* ===== Register ===== */
const registerForm = document.getElementById("registerForm");
const registerMsg  = document.getElementById("registerMsg");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    registerMsg.className = "msg";
    registerMsg.textContent = "";
    const name  = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const pass  = document.getElementById("regPass").value;
    const pass2 = document.getElementById("regPass2").value;

    if (!name || !email || !pass || !pass2) {
      registerMsg.classList.add("error");
      registerMsg.textContent = "Please fill all fields.";
      return;
    }
    if (pass.length < 8) {
      registerMsg.classList.add("error");
      registerMsg.textContent = "Password must be at least 8 characters.";
      return;
    }
    if (pass !== pass2) {
      registerMsg.classList.add("error");
      registerMsg.textContent = "Passwords do not match.";
      return;
    }

    const users = readUsers();
    if (users.some(u => u.email === email)) {
      registerMsg.classList.add("error");
      registerMsg.textContent = "This email is already registered.";
      return;
    }

    const passHash = await sha256Hex(pass);
    users.push({ name, email, passHash, createdAt:new Date().toISOString() });
    writeUsers(users);
    setSession({ email, name, loginAt: Date.now() });

    registerMsg.classList.add("ok");
    registerMsg.textContent = "Account registered successfully.";
    updateAuthUI();
    setTimeout(() => {
      history.pushState({route:"home"}, "", "#home");
      showSection("home");
    }, 800);
  });
}
/* ===== Create Shipment ===== */
const PRODUCT_VARIANTS = {
  "Protein Concentrate": ["WPC 80","WPC 90"],
  "Carbohydrate": ["Maltodextrin","Dextrose"]
};
const VARIANT_MULTIPLIERS = {
  "WPC 80":1.0,
  "WPC 90":1.2,
  "Maltodextrin":0.8,
  "Dextrose":0.6
};
const CONTAINERS = {
  Small:{ capacity:2000, rate:5 },
  Medium:{ capacity:5000, rate:8 },
  Large:{ capacity:10000, rate:12 }
};

function guardCreateShipment() {
  const sess = getSession();
  if (!sess) {
    history.pushState({route:"login"}, "", "#login");
    showSection("login");
    const m = document.getElementById("loginMsg");
    if (m) {
      m.className = "msg error";
      m.textContent = "Please login to create a shipment.";
    }
    return false;
  }
  return true;
}

const shipForm   = document.getElementById("shipmentForm");
const shipMsg    = document.getElementById("shipMsg");
const summaryEl  = document.getElementById("orderSummary");
const selCategory= document.getElementById("prodCategory");
const selVariant = document.getElementById("prodVariant");

function fillVariants() {
  if (!selCategory || !selVariant) return;
  const list = PRODUCT_VARIANTS[selCategory.value] || [];
  selVariant.innerHTML = "";
  list.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selVariant.appendChild(opt);
  });
}
selCategory?.addEventListener("change", fillVariants);
fillVariants();

function calcPrice({ distanceKm, containerType, variant }) {
  const { rate } = CONTAINERS[containerType];
  const base = distanceKm * rate;
  const mul  = VARIANT_MULTIPLIERS[variant] || 1;
  return base * mul;
}
function estimateDays(distanceKm) {
  return `${Math.ceil(distanceKm / 700)} day(s)`;
}

if (shipForm) {
  shipForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (shipMsg) { shipMsg.className = "msg"; shipMsg.textContent = ""; }
    if (summaryEl) { summaryEl.style.display = "none"; summaryEl.innerHTML = ""; }
    if (!guardCreateShipment()) return;

    const sess = getSession();
    const category = selCategory?.value;
    const variant  = selVariant?.value;
    const weight   = Number(document.getElementById("weightKg")?.value);
    const containerType = document.getElementById("containerType")?.value;
    const destination   = document.getElementById("destination")?.value;

    if (!category || !variant || !weight || weight <= 0 || !containerType || !destination) {
      shipMsg.classList.add("error");
      shipMsg.textContent = "400 Bad Request: Please fill all fields correctly.";
      return;
    }

    const { capacity } = CONTAINERS[containerType];
    const distance = await getDistanceKmFromMugla(destination);

    if (weight > capacity) {
      shipMsg.classList.add("error");
      shipMsg.textContent = `Capacity Alert: There is no enough space at ${containerType} container (capacity ${capacity} kg).`;
      return;
    }

    const invItem = findInvByVariant(variant);
    if (!invItem) {
      shipMsg.classList.add("error");
      shipMsg.textContent = `Inventory Error: ${variant} is not found in stock list.`;
      return;
    }
    if (weight > invItem.quantity) {
      shipMsg.classList.add("error");
      shipMsg.textContent = `Out of stock: Only ${invItem.quantity} kg available for ${variant}.`;
      return;
    }

    const stockBefore = invItem.quantity;
    const stockAfter  = invItem.quantity - weight;

    const price = calcPrice({ distanceKm:distance, containerType, variant });
    const eta   = estimateDays(distance);
    const orderPreviewId = nextOrderId();

    if (summaryEl) {
      summaryEl.innerHTML = `
        <h3>Order Summary</h3>
        <ul>
          <li><strong>Order ID:</strong> ${orderPreviewId}</li>
          <li><strong>Customer:</strong> ${sess.name} (${sess.email})</li>
          <li><strong>Product:</strong> ${category} — ${variant}</li>
          <li><strong>Weight:</strong> ${weight} kg</li>
          <li><strong>Container:</strong> ${containerType}</li>
          <li><strong>Route:</strong> Muğla → ${destination} (${distance} km)</li>
          <li><strong>Estimated Delivery:</strong> ${eta}</li>
          <li><strong>Total Price:</strong> ${formatTRY(price)}</li>
          <li><strong>Stock (Before):</strong> ${stockBefore} kg</li>
          <li><strong>Stock (After):</strong> ${Math.max(0, stockAfter)} kg</li>
        </ul>
        <div class="row">
          <button id="btnConfirm" class="btn">Confirm & Save</button>
          <button id="btnCancel"  class="btn secondary" type="button">Cancel</button>
        </div>
      `;
      summaryEl.style.display = "block";
    }

    const btnCancel  = document.getElementById("btnCancel");
    const btnConfirm = document.getElementById("btnConfirm");

    btnCancel?.addEventListener("click", () => {
      if (summaryEl) { summaryEl.style.display = "none"; summaryEl.innerHTML = ""; }
    });

    btnConfirm?.addEventListener("click", () => {
      const orders = readOrders();
      const order = {
        id: orderPreviewId,
        customer: { email: sess.email, name: sess.name },
        category, variant, weight, containerType,
        destination, distanceKm: distance,
        priceTRY: price, eta,
        status: "Pending",
        createdAt: new Date().toISOString()
      };
      orders.push(order);
      writeOrders(orders);

      const inv = readInventory();
      const idx = inv.findIndex(x => x.sku === variant);
      if (idx !== -1) {
        inv[idx].quantity = Math.max(0, inv[idx].quantity - weight);
        writeInventory(inv);
        if (inv[idx].quantity < inv[idx].min_stock) {
          alert(`Low stock alert: ${variant} is below minimum! Current: ${inv[idx].quantity} kg`);
        }
      }

      if (shipMsg) {
        shipMsg.classList.add("ok");
        shipMsg.textContent = `201 Created: Order saved. Your Order ID is ${order.id}`;
      }
      if (summaryEl) {
        summaryEl.style.display = "none";
        summaryEl.innerHTML = "";
      }

      renderMyOrders?.();
      listMyRecentOrders?.();
      renderReports?.();
      calculateFinancials?.();
    });
  });
}

/* ===== Track Shipment ===== */
function renderTrackCard(o) {
  const card = document.getElementById("trackCard");
  if (!card) return;
  const status = o.status || "Pending";
  card.innerHTML = `
    <h3>Shipment</h3>
    <ul>
      <li><strong>Order ID:</strong> ${o.id}</li>
      <li><strong>Status:</strong> ${status}</li>
      <li><strong>Product:</strong> ${o.category} — ${o.variant}</li>
      <li><strong>Weight:</strong> ${o.weight} kg</li>
      <li><strong>Container:</strong> ${o.containerId || "-"}</li>
      <li><strong>Route:</strong> Muğla → ${o.destination} (${o.distanceKm} km)</li>
      <li><strong>ETA:</strong> ${o.eta}</li>
      <li><strong>Price:</strong> ${formatTRY(o.priceTRY)}</li>
      <li><strong>Created At:</strong> ${fmtDate(o.createdAt)}</li>
    </ul>
  `;
  card.style.display = "block";
}
function listMyRecentOrders() {
  const help = document.getElementById("trackHelp");
  if (!help) return;
  const sess = getSession();
  if (!sess) {
    help.textContent = "Tip: Login to see your recent order IDs here.";
    return;
  }
  const orders = readOrders()
    .filter(o => o.customer?.email === sess.email)
    .slice(-5)
    .reverse();
  if (!orders.length) {
    help.textContent = "You have no orders yet.";
    return;
  }
  help.innerHTML = "Recent IDs: " + orders.map(o => `<code>${o.id}</code>`).join(" ");
}
listMyRecentOrders();

const btnTrack = document.getElementById("btnTrack");
if (btnTrack) {
  btnTrack.addEventListener("click", () => {
    const id = document.getElementById("trackId")?.value?.trim();
    const card = document.getElementById("trackCard");
    if (!card) return;
    if (!id) {
      card.style.display = "block";
      card.innerHTML = "Please enter an Order ID.";
      return;
    }
    const orders = readOrders();
    const o = orders.find(x => x.id === id);
    if (!o) {
      card.style.display = "block";
      card.innerHTML = `Order ID <code>${id}</code> not found.`;
      return;
    }
    renderTrackCard(o);
  });
}

/* Auto track via hash */
(function prefillTrackFromHash(){
  if (!location.hash.startsWith("#track-shipment")) return;
  const ordMatch = location.hash.match(/ord=([^&]+)/);
  const ord = ordMatch ? decodeURIComponent(ordMatch[1]).replace(/[^A-Z0-9\-]/g,"").trim() : "";
  if (ord && document.getElementById("trackId") && document.getElementById("btnTrack")) {
    document.getElementById("trackId").value = ord;
    document.getElementById("btnTrack").click();
  }
})();
/* ===== My Orders (Customer) ===== */
function filterAndSortOrders(orders) {
  const q = document.getElementById("myOrdersSearch")?.value?.toLowerCase() || "";
  const sort = document.getElementById("myOrdersSort")?.value || "new";

  let list = orders.filter(o => {
    if (!q) return true;
    const hay = `${o.id} ${o.category} ${o.variant} ${o.destination}`.toLowerCase();
    return hay.includes(q);
  });

  list.sort((a,b) => {
    switch (sort) {
      case "old":        return new Date(a.createdAt) - new Date(b.createdAt);
      case "priceDesc":  return (b.priceTRY||0) - (a.priceTRY||0);
      case "priceAsc":   return (a.priceTRY||0) - (b.priceTRY||0);
      case "weightDesc": return (b.weight||0) - (a.weight||0);
      case "weightAsc":  return (a.weight||0) - (b.weight||0);
      case "new":
      default:           return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  return list;
}

function renderMyOrders() {
  const listEl  = document.getElementById("myOrdersList");
  const emptyEl = document.getElementById("myOrdersEmpty");
  if (!listEl || !emptyEl) return;

  const sess = getSession();
  if (!sess) {
    listEl.innerHTML = `
      <div class="order-card">
        <div class="title">Please login</div>
        <div class="meta">You must be logged in to view your orders.</div>
        <div class="order-actions">
          <button class="btn" onclick="history.pushState({route:'login'},'', '#login'); showSection('login')">Go to Login</button>
        </div>
      </div>`;
    emptyEl.style.display = "none";
    return;
  }

  const mine = readOrders().filter(o => o.customer?.email === sess.email);
  const data = filterAndSortOrders(mine);
  listEl.innerHTML = "";

  if (!data.length) {
    emptyEl.style.display = "block";
    return;
  }
  emptyEl.style.display = "none";

  data.forEach(o => {
    listEl.innerHTML += `
      <div class="order-card">
        <div class="title">${o.category} — ${o.variant} • ${o.weight} kg</div>
        <div class="meta">
          <span><strong>ID:</strong> <code class="copyable" data-copy="${o.id}" title="Click to copy">${o.id}</code></span>
          <span><strong>Price:</strong> ${formatTRY(o.priceTRY)}</span>
          <span><strong>Status:</strong> ${o.status || "Pending"}</span>
          <span><strong>Container:</strong> ${o.containerId || "-"}</span>
          <span><strong>Destination:</strong> ${o.destination}</span>
          <span><strong>Created:</strong> ${fmtDate(o.createdAt)}</span>
        </div>
        <div class="order-actions">
          <button class="btn" data-track="${o.id}">Track</button>
          <button class="btn secondary" data-copybtn="${o.id}">Copy ID</button>
          ${o.status === "Pending"
            ? `<button class="btn danger" data-cancel="${o.id}">Cancel</button>`
            : ""}
        </div>
      </div>
    `;
  });
}

document.getElementById("myOrdersSearch")?.addEventListener("input", renderMyOrders);
document.getElementById("myOrdersSort")?.addEventListener("change", renderMyOrders);

document.getElementById("my-orders")?.addEventListener("click", (e) => {
  const t = e.target;

  if (t.matches('code.copyable')) {
    const id = t.dataset.copy;
    if (id) copyToClipboard(id);
  }
  if (t.matches('[data-copybtn]')) {
    const id = t.getAttribute('data-copybtn');
    if (id) copyToClipboard(id);
  }
  if (t.matches('[data-track]')) {
    const id = t.getAttribute('data-track');
    if (id) {
      history.pushState({route:"track-shipment"}, "", `#track-shipment?ord=${encodeURIComponent(id)}`);
      showSection("track-shipment");
    }
  }
  if (t.matches('[data-cancel]')) {
    const id = t.getAttribute('data-cancel');
    if (!id) return;

    const orders = readOrders();
    const order = orders.find(o => o.id === id);
    if (!order) {
      toast(`Order ${id} not found.`);
      return;
    }

    if (order.status === "Pending") {
      const ok = confirm(`Are you sure you want to cancel order ${id}? This will delete the order and restore stock.`);
      if (!ok) return;
      cancelOrder(id);
      renderMyOrders();
      listMyRecentOrders?.();
      renderReports?.();
      calculateFinancials?.();
      toast(`Order ${id} cancelled.`);
      return;
    }

    if (order.status === "Ready for Transport") {
      alert(`Order ${id} cannot be cancelled.\nReason: Containers have been optimized and this shipment is already assigned to a container (Ready for Transport).`);
      return;
    }
    if (order.status === "Fleet Assigned" || order.status === "In Transit") {
      alert(`Order ${id} cannot be cancelled.\nReason: Fleet (truck/ship) has been assigned and/or the shipment is in transit.`);
      return;
    }
    if (order.status === "Delivered") {
      alert(`Order ${id} cannot be cancelled.\nReason: Shipment is already delivered.`);
      return;
    }

    alert(`Order ${id} cannot be cancelled at this stage (status: ${order.status || 'Unknown'}).`);
  }
});

/* Cancel logic: only Pending */
function cancelOrder(orderId) {
  const orders = readOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return;

  const order = orders[idx];
  if (order.status !== "Pending") return;

  orders.splice(idx, 1);
  writeOrders(orders);

  if (order.variant && order.weight) {
    const inv = readInventory();
    const j = inv.findIndex(x => x.sku === order.variant);
    if (j !== -1) {
      inv[j].quantity = (Number(inv[j].quantity) || 0) + Number(order.weight);
      writeInventory(inv);
    }
  }
}

/* ===== Admin Elements ===== */
const btnShipments        = document.getElementById("btnListPending");
const btnOptimize         = document.getElementById("btnOptimize");
const btnSavePlan         = document.getElementById("btnSavePlan");
const btnShowFleet        = document.getElementById("btnShowFleet");
const btnShowFinance      = document.getElementById("btnShowFinance");
const btnShowInventory    = document.getElementById("btnShowInventory");
const btnShowReports      = document.getElementById("btnShowReports");
const btnExportPDF        = document.getElementById("btnExportPDF");

const shipmentsPanel      = document.getElementById("shipmentsPanel");
const shipmentsSearch     = document.getElementById("shipmentsSearch");
const shipmentsStatusFilter = document.getElementById("shipmentsStatusFilter");
const shipmentsList       = document.getElementById("shipmentsList");

const elPending           = document.getElementById("pendingList");
const elOpt               = document.getElementById("optResult");
const fleetPanel          = document.getElementById("fleetPanel");
const financePanel        = document.getElementById("financePanel");
const inventoryPanel      = document.getElementById("inventoryPanel");
const reportsPanel        = document.getElementById("reportsPanel");

/* ===== Admin: Shipments Tab (with status actions) ===== */
function renderAdminShipments(defaultToPending = false) {
  if (!shipmentsList) return;
  const orders = readOrders();

  if (!orders.length) {
    shipmentsList.innerHTML = "No shipments yet.";
    return;
  }

  if (defaultToPending && shipmentsStatusFilter) {
    shipmentsStatusFilter.value = "Pending";
  }

  const q = (shipmentsSearch?.value || "").toLowerCase();
  const status = shipmentsStatusFilter?.value || "All";

  const filtered = orders
    .filter(o => {
      const st = o.status || "Pending";
      if (status !== "All" && st !== status) return false;
      if (!q) return true;
      const hay = `${o.id} ${o.customer?.name || ""} ${o.destination || ""} ${o.category || ""} ${o.variant || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (!filtered.length) {
    shipmentsList.innerHTML = "No shipments found for this filter.";
    return;
  }

  shipmentsList.innerHTML = filtered.map(o => {
    const st = o.status || "Pending";
    let actions = `<button class="btn secondary" data-admin-track="${o.id}">View</button>`;
    if (st === "Ready for Transport" || st === "Fleet Assigned") {
      actions += `<button class="btn" data-mark-transit="${o.id}">Mark In Transit</button>`;
    }
    if (st === "In Transit") {
      actions += `<button class="btn" data-mark-delivered="${o.id}">Mark Delivered</button>`;
    }
    return `
      <div class="order-card">
        <div class="title">${o.id} — ${o.category || ""} ${o.variant || ""} • ${o.weight || 0} kg</div>
        <div class="meta">
          <span><strong>Customer:</strong> ${o.customer?.name || "-"}</span>
          <span><strong>Destination:</strong> ${o.destination || "-"}</span>
          <span><strong>Status:</strong> ${st}</span>
          <span><strong>Container:</strong> ${o.containerId || "-"}</span>
          <span><strong>Price:</strong> ${formatTRY(o.priceTRY || 0)}</span>
          <span><strong>Created:</strong> ${fmtDate(o.createdAt)}</span>
        </div>
        <div class="order-actions">
          ${actions}
        </div>
      </div>
    `;
  }).join("");
}

shipmentsSearch?.addEventListener("input", () => renderAdminShipments(false));
shipmentsStatusFilter?.addEventListener("change", () => renderAdminShipments(false));

shipmentsList?.addEventListener("click", (e) => {
  const t = e.target;

  if (t.matches('[data-admin-track]')) {
    const id = t.getAttribute('data-admin-track');
    if (!id) return;
    history.pushState({route:"track-shipment"}, "", `#track-shipment?ord=${encodeURIComponent(id)}`);
    showSection("track-shipment");
  }

  if (t.matches('[data-mark-transit]')) {
    if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
    const id = t.getAttribute('data-mark-transit');
    const orders = readOrders();
    const o = orders.find(x => x.id === id);
    if (!o) return;
    if (o.status === "Ready for Transport" || o.status === "Fleet Assigned") {
      o.status = "In Transit";
      writeOrders(orders);
      toast(`Order ${id} marked as In Transit.`);
      renderAdminShipments(false);
      renderReports?.();
      calculateFinancials?.();
    }
  }

  if (t.matches('[data-mark-delivered]')) {
    if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
    const id = t.getAttribute('data-mark-delivered');
    const orders = readOrders();
    const o = orders.find(x => x.id === id);
    if (!o) return;
    if (o.status === "In Transit") {
      o.status = "Delivered";
      writeOrders(orders);
      toast(`Order ${id} marked as Delivered.`);
      renderAdminShipments(false);
      renderReports?.();
      calculateFinancials?.();
    }
  }
});

btnShipments?.addEventListener("click", () => {
  const show = shipmentsPanel.style.display === "none" || shipmentsPanel.style.display === "";
  shipmentsPanel.style.display = show ? "block" : "none";
  if (show) {
    if (fleetPanel)     fleetPanel.style.display = "none";
    if (financePanel)   financePanel.style.display = "none";
    if (inventoryPanel) inventoryPanel.style.display = "none";
    if (reportsPanel)   reportsPanel.style.display = "none";
    if (elPending)      elPending.style.display = "none";
    if (elOpt)          elOpt.style.display = "none";
    renderAdminShipments(true);
  }
});
/* ===== Container Optimization (FFD) ===== */

function listPendingShipmentsForOpt() {
  const orders = readOrders().filter(o => o.status === "Pending");
  if (!elPending) return orders;
  if (!orders.length) {
    elPending.style.display = "block";
    elPending.innerHTML = "No pending shipments.";
    return orders;
  }
  elPending.style.display = "block";
  elPending.innerHTML = `
    <h3>Pending Shipments</h3>
    ${orders.map(o => `
      <div class="order-card">
        <div class="title">${o.id} — ${o.weight} kg to ${o.destination}</div>
        <div class="meta">
          <span>${o.category} — ${o.variant}</span>
          <span>Price: ${formatTRY(o.priceTRY)}</span>
        </div>
      </div>
    `).join("")}
  `;
  return orders;
}

function runOptimization() {
  const pending = readOrders().filter(o => o.status === "Pending");
  if (!elOpt) return { containers: [] };
  if (!pending.length) {
    elOpt.style.display = "block";
    elOpt.innerHTML = "No pending shipments to optimize.";
    btnSavePlan.disabled = true;
    return { containers: [] };
  }

  const sorted = [...pending].sort((a,b)=>b.weight-a.weight);
  const containers = [];

  for (const o of sorted) {
    let placed = false;
    for (const c of containers) {
      if (c.remaining >= o.weight) {
        c.shipments.push(o.id);
        c.remaining -= o.weight;
        placed = true;
        break;
      }
    }
    if (!placed) {
      containers.push({
        id: `TMP-${containers.length+1}`,
        type: "Large",
        capacity: 10000,
        remaining: 10000 - o.weight,
        shipments: [o.id],
        status: "Planned"
      });
    }
  }

  elOpt.style.display = "block";
  elOpt.innerHTML = `
    <h3>Optimization Preview (FFD)</h3>
    ${containers.map(c => `
      <div class="order-card">
        <div class="title">Container ${c.id} (Large, 10,000 kg)</div>
        <div class="meta">
          <span><strong>Used:</strong> ${10000 - c.remaining} kg</span>
          <span><strong>Free:</strong> ${c.remaining} kg</span>
        </div>
        <div class="meta">
          ${c.shipments.map(id=>`<span>${id}</span>`).join("")}
        </div>
      </div>
    `).join("")}
    <p class="muted">Click "Save Grouping" to create containers and mark shipments as Ready for Transport.</p>
  `;
  btnSavePlan.disabled = false;
  return { containers };
}

btnOptimize?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (shipmentsPanel) shipmentsPanel.style.display = "none";
  if (fleetPanel) fleetPanel.style.display = "none";
  if (financePanel) financePanel.style.display = "none";
  if (inventoryPanel) inventoryPanel.style.display = "none";
  if (reportsPanel) reportsPanel.style.display = "none";
  listPendingShipmentsForOpt();
  runOptimization();
});

btnSavePlan?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (!elOpt) return;
  const preview = runOptimization();
  const plan = preview.containers || [];
  if (!plan.length) {
    toast("No plan to save.");
    return;
  }

  const orders = readOrders();
  const containers = readContainers();

  plan.forEach(p => {
    const cid = nextContainerId();
    const container = {
      id: cid,
      type: "Large",
      capacity: 10000,
      remaining: p.remaining,
      shipments: p.shipments,
      status: "Ready for Transport"
    };
    containers.push(container);

    p.shipments.forEach(oid => {
      const o = orders.find(x => x.id === oid);
      if (o) {
        o.containerId = cid;
        o.status = "Ready for Transport";
      }
    });
  });

  writeOrders(orders);
  writeContainers(containers);

  elOpt.innerHTML += `<p class="ok">Containers saved. Shipments updated to Ready for Transport.</p>`;
  btnSavePlan.disabled = true;

  renderAdminShipments();
  renderReports?.();
});
/* ===== Fleet Management ===== */
const fleetContainerSelect = document.getElementById("fleetContainerSelect");
const fleetPayload         = document.getElementById("fleetPayload");
const truckSelect          = document.getElementById("truckSelect");
const truckKmInput         = document.getElementById("truckKm");
const truckExpenseInput    = document.getElementById("truckExpense");
const shipSelect           = document.getElementById("shipSelect");
const shipKmInput          = document.getElementById("shipKm");
const shipExpenseInput     = document.getElementById("shipExpense");
const btnCalcFleet         = document.getElementById("btnCalcFleet");
const btnSaveFleet         = document.getElementById("btnSaveFleet");
const fleetSummary         = document.getElementById("fleetSummary");

function openFleetPanel() {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (shipmentsPanel) shipmentsPanel.style.display = "none";
  if (elPending) elPending.style.display = "none";
  if (elOpt) elOpt.style.display = "none";
  if (financePanel) financePanel.style.display = "none";
  if (inventoryPanel) inventoryPanel.style.display = "none";
  if (reportsPanel) reportsPanel.style.display = "none";
  if (fleetPanel) fleetPanel.style.display = "block";

  const containers = readContainers().filter(c => c.status === "Ready for Transport");
  if (fleetContainerSelect) {
    fleetContainerSelect.innerHTML = containers.length
      ? containers.map(c => {
          const used = (c.capacity || 10000) - (c.remaining || 0);
          return `<option value="${c.id}">${c.id} • ${used} kg</option>`;
        }).join("")
      : `<option value="">No Ready containers</option>`;
  }

  const trucks = readVehicles().filter(v => v.type === "Truck");
  const ships  = readVehicles().filter(v => v.type === "Ship");

  if (truckSelect) {
    truckSelect.innerHTML = trucks.map(t => `<option value="${t.name}">${t.name} (${t.capacity} kg)</option>`).join("");
  }
  if (shipSelect) {
    shipSelect.innerHTML = ships.map(s => `<option value="${s.name}">${s.name} (${s.capacity} kg)</option>`).join("");
  }

  if (containers.length && fleetPayload) {
    const c0 = containers[0];
    fleetPayload.value = (c0.capacity || 10000) - (c0.remaining || 0);
  }

  if (fleetSummary) {
    fleetSummary.style.display = "none";
    fleetSummary.innerHTML = "";
  }
  btnSaveFleet.disabled = true;
}

btnShowFleet?.addEventListener("click", openFleetPanel);

function calcLegExpense(vehicleName, km) {
  const v = readVehicles().find(x => x.name === vehicleName);
  if (!v || !km || km <= 0) return 0;
  return (v.fuelPerKm * km) + v.crew + v.maintenance;
}

btnCalcFleet?.addEventListener("click", () => {
  const cid = fleetContainerSelect?.value;
  if (!cid) { alert("Select a container."); return; }

  const payload = Number(fleetPayload?.value || 0);
  const truckName = truckSelect?.value;
  const truckKm   = Number(truckKmInput?.value || 0);
  const shipName  = shipSelect?.value;
  const shipKm    = Number(shipKmInput?.value || 0);

  const truckCost = calcLegExpense(truckName, truckKm);
  const shipCost  = calcLegExpense(shipName, shipKm);
  const total     = truckCost + shipCost;

  if (truckExpenseInput) truckExpenseInput.value = truckCost ? formatTRY(truckCost) : "";
  if (shipExpenseInput)  shipExpenseInput.value  = shipCost ? formatTRY(shipCost) : "";

  if (fleetSummary) {
    fleetSummary.style.display = "block";
    fleetSummary.innerHTML = `
      <h3>Fleet Plan</h3>
      <p><strong>Container:</strong> ${cid} • Payload: ${payload} kg</p>
      <p><strong>Truck:</strong> ${truckName || "-"} • ${truckKm} km → ${truckCost ? formatTRY(truckCost) : "-"}</p>
      <p><strong>Ship:</strong> ${shipName || "-"} • ${shipKm} km → ${shipCost ? formatTRY(shipCost) : "-"}</p>
      <p><strong>Total Expense:</strong> ${formatTRY(total)}</p>
      <p class="muted">Click "Save Fleet Assignment" to lock this plan.</p>
    `;
  }
  btnSaveFleet.disabled = !total;
});

btnSaveFleet?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  const cid = fleetContainerSelect?.value;
  if (!cid) return;

  const truckName = truckSelect?.value;
  const truckKm   = Number(truckKmInput?.value || 0);
  const shipName  = shipSelect?.value;
  const shipKm    = Number(shipKmInput?.value || 0);

  const truckCost = calcLegExpense(truckName, truckKm);
  const shipCost  = calcLegExpense(shipName, shipKm);
  const total     = truckCost + shipCost;

  const containers = readContainers();
  const c = containers.find(x => x.id === cid);
  if (!c) { alert("Container not found."); return; }

  c.fleet = {
    legs: [
      truckName && truckKm ? { type:"Truck", name:truckName, km:truckKm,  expenseTRY:truckCost } : null,
      shipName  && shipKm  ? { type:"Ship",  name:shipName,  km:shipKm,   expenseTRY:shipCost }  : null
    ].filter(Boolean),
    totalExpenseTRY: total
  };
  c.status = "Fleet Assigned";
  writeContainers(containers);

  const orders = readOrders();
  (c.shipments || []).forEach(oid => {
    const o = orders.find(x => x.id === oid);
    if (o && o.status === "Ready for Transport") {
      o.status = "Fleet Assigned";
    }
  });
  writeOrders(orders);

  if (fleetSummary) {
    fleetSummary.innerHTML += `<p class="ok">Fleet plan saved. Container & shipments updated.</p>`;
  }
  btnSaveFleet.disabled = true;

  renderAdminShipments();
  renderReports?.();
  calculateFinancials?.();
});

/* ===== Financial Summary ===== */
function calculateFinancials() {
  const orders = readOrders();
  const containers = readContainers();

  let totalRevenue = 0;
  let totalFleetExpense = 0;

  for (const o of orders) {
    if (o.status === "Delivered") {
      totalRevenue += Number(o.priceTRY) || 0;
    }
  }

  for (const c of containers) {
    if (c.fleet && c.fleet.totalExpenseTRY) {
      totalFleetExpense += Number(c.fleet.totalExpenseTRY) || 0;
    }
  }

  const otherExpenses = 0;
  const totalExpenses = totalFleetExpense + otherExpenses;
  const netIncome = totalRevenue - totalExpenses;
  const tax = netIncome > 0 ? netIncome * 0.2 : 0;
  const profitAfterTax = netIncome - tax;

  const finRevenue = document.getElementById("finRevenue");
  const finExpenses= document.getElementById("finExpenses");
  const finNet     = document.getElementById("finNet");
  const finTax     = document.getElementById("finTax");
  const finProfit  = document.getElementById("finProfit");

  if (finRevenue) finRevenue.textContent = formatTRY(totalRevenue);
  if (finExpenses)finExpenses.textContent= formatTRY(totalExpenses);
  if (finNet)     finNet.textContent     = formatTRY(netIncome);
  if (finTax)     finTax.textContent     = formatTRY(tax);
  if (finProfit)  finProfit.textContent  = formatTRY(profitAfterTax);

  return {
    totalRevenue,
    totalExpenses,
    totalFleetExpense,
    otherExpenses,
    netIncome,
    tax,
    profitAfterTax
  };
}

const btnCalcFinance = document.getElementById("btnCalcFinance");
btnCalcFinance?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  calculateFinancials();
  toast("Financials recalculated.");
});
btnShowFinance?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (shipmentsPanel) shipmentsPanel.style.display = "none";
  if (elPending) elPending.style.display = "none";
  if (elOpt) elOpt.style.display = "none";
  if (fleetPanel) fleetPanel.style.display = "none";
  if (inventoryPanel) inventoryPanel.style.display = "none";
  if (reportsPanel) reportsPanel.style.display = "none";
  if (financePanel) financePanel.style.display = "block";
  calculateFinancials();
});

/* ===== Inventory Management ===== */
function renderInventory() {
  const invList = document.getElementById("invList");
  if (!invList) return;
  const inv = readInventory();
  if (!inv.length) {
    invList.innerHTML = "No inventory data.";
    return;
  }
  invList.innerHTML = `
    <table class="report-table">
      <thead>
        <tr>
          <th>SKU</th>
          <th>Category</th>
          <th>Quantity (kg)</th>
          <th>Min Stock (kg)</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${inv.map(it => {
          const qty = Number(it.quantity) || 0;
          const min = Number(it.min_stock) || 0;
          let status = "OK";
          if (qty <= 0) status = "OUT";
          else if (qty < min) status = "Low";
          return `
            <tr>
              <td>${it.sku || "-"}</td>
              <td>${it.category || "-"}</td>
              <td>${qty}</td>
              <td>${min}</td>
              <td>${status}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}
btnShowInventory?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (shipmentsPanel) shipmentsPanel.style.display = "none";
  if (elPending) elPending.style.display = "none";
  if (elOpt) elOpt.style.display = "none";
  if (fleetPanel) fleetPanel.style.display = "none";
  if (financePanel) financePanel.style.display = "none";
  if (reportsPanel) reportsPanel.style.display = "none";
  if (inventoryPanel) inventoryPanel.style.display = "block";
  renderInventory();
});

/* ===== Reports (Comprehensive + Data Tables) ===== */
const reportsContent = document.getElementById("reportsContent");

function renderReports() {
  if (!reportsContent) return;

  const orders     = readOrders();
  const containers = readContainers();
  const inventory  = readInventory();
  const vehicles   = readVehicles();

  // Financials (Reports): only Delivered as revenue
  let totalRevenue = 0;
  let totalFleetExpense = 0;
  for (const o of orders) {
    if (o.status === "Delivered") {
      totalRevenue += Number(o.priceTRY) || 0;
    }
  }
  for (const c of containers) {
    if (c.fleet?.totalExpenseTRY) {
      totalFleetExpense += Number(c.fleet.totalExpenseTRY) || 0;
    }
  }
  const otherExpenses = 0;
  const totalExpenses = totalFleetExpense + otherExpenses;
  const netIncome = totalRevenue - totalExpenses;
  const tax = netIncome > 0 ? netIncome * 0.2 : 0;
  const profitAfterTax = netIncome - tax;

  const totalShipments = orders.length;

  const utilContainers = containers.filter(c => c.capacity && c.capacity > 0);
  let avgUtil = 0;
  if (utilContainers.length) {
    const sumUtil = utilContainers.reduce((sum,c)=>{
      const used = Number(c.capacity) - (Number(c.remaining)||0);
      const ratio = used > 0 ? used / Number(c.capacity) : 0;
      return sum + (isFinite(ratio) ? ratio : 0);
    },0);
    avgUtil = (sumUtil / utilContainers.length) * 100;
  }

  const routeCount = {};
  let totalDistance = 0;
  for (const o of orders) {
    const dest = o.destination || "-";
    routeCount[dest] = (routeCount[dest] || 0) + 1;
    totalDistance += Number(o.distanceKm) || 0;
  }
  let popularRoute = "-";
  let maxCount = 0;
  for (const dest in routeCount) {
    if (routeCount[dest] > maxCount) {
      maxCount = routeCount[dest];
      popularRoute = `Muğla → ${dest}`;
    }
  }

  const categorySales = {};
  for (const o of orders) {
    const cat = o.category || "Unknown";
    categorySales[cat] = (categorySales[cat] || 0) + (Number(o.weight) || 0);
  }
  const catRows = Object.keys(categorySales).length
    ? Object.entries(categorySales).map(([cat,kg]) => `<li>${cat}: ${kg} kg sold</li>`).join("")
    : "<li>No shipments yet.</li>";

  const shipmentsRows = orders.length
    ? orders.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(o => `
      <tr>
        <td>${o.id}</td>
        <td>${o.customer?.name || "-"}</td>
        <td>${o.weight || 0}</td>
        <td>${o.destination || "-"}</td>
        <td>${o.containerId || "-"}</td>
        <td>${o.status || "Pending"}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="6">No shipments yet.</td></tr>`;

  const orderMap = Object.fromEntries(orders.map(o => [o.id, o]));
  function getContainerLoad(c) {
    if (typeof c.remaining === "number") {
      const used = Number(c.capacity || 0) - Number(c.remaining || 0);
      return used > 0 ? used : 0;
    }
    let sum = 0;
    if (Array.isArray(c.shipments)) {
      for (const sid of c.shipments) {
        const so = orderMap[sid];
        if (so) sum += Number(so.weight) || 0;
      }
    }
    return sum;
  }

  const containersRows = containers.length
    ? containers.map(c => {
        const load = getContainerLoad(c);
        return `
          <tr>
            <td>${c.id}</td>
            <td>${c.type || "-"}</td>
            <td>${c.capacity || 0}</td>
            <td>${load}</td>
            <td>${c.status || "-"}</td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="5">No containers yet.</td></tr>`;

  const vehicleMap = Object.fromEntries(vehicles.map(v => [v.name, v]));
  const fleetRowsArr = [];
  for (const c of containers) {
    if (c.fleet && Array.isArray(c.fleet.legs)) {
      c.fleet.legs.forEach((leg,idx) => {
        const v = vehicleMap[leg.name] || {};
        fleetRowsArr.push(`
          <tr>
            <td>${c.id}-${idx+1}</td>
            <td>${leg.type || v.type || "-"}</td>
            <td>${leg.name || "-"}</td>
            <td>${v.capacity || "-"}</td>
            <td>${v.fuelPerKm || "-"}</td>
            <td>${v.crew || "-"}</td>
            <td>${v.maintenance || "-"}</td>
            <td>${leg.expenseTRY != null ? formatTRY(leg.expenseTRY) : "-"}</td>
          </tr>
        `);
      });
    }
  }
  const fleetRows = fleetRowsArr.length
    ? fleetRowsArr.join("")
    : `<tr><td colspan="8">No fleet assignments yet.</td></tr>`;

  const inventoryRows = inventory.length
    ? inventory.map(it => {
        const qty = Number(it.quantity) || 0;
        const min = Number(it.min_stock) || 0;
        let status = "OK";
        if (qty <= 0) status = "OUT";
        else if (qty < min) status = "Low";
        return `
          <tr>
            <td>${it.sku || it.category || "-"}</td>
            <td>${qty}</td>
            <td>${min}</td>
            <td>${status}</td>
          </tr>
        `;
      }).join("")
    : `<tr><td colspan="4">No inventory data.</td></tr>`;

  const financialRows = `
    <tr><td>Total Revenue</td><td>${formatTRY(totalRevenue)}</td></tr>
    <tr><td>Total Expenses (Fleet + Other)</td><td>${formatTRY(totalExpenses)}</td></tr>
    <tr><td>Net Income</td><td>${formatTRY(netIncome)}</td></tr>
    <tr><td>Tax (20%)</td><td>${formatTRY(tax)}</td></tr>
    <tr><td>Profit After Tax</td><td>${formatTRY(profitAfterTax)}</td></tr>
  `;

  reportsContent.innerHTML = `
    <h3>Metrics Overview</h3>
    <ul>
      <li><strong>Total Revenue:</strong> ${formatTRY(totalRevenue)}</li>
      <li><strong>Total Fleet Expense:</strong> ${formatTRY(totalFleetExpense)}</li>
      <li><strong>Net Income:</strong> ${formatTRY(netIncome)}</li>
      <li><strong>Tax (20%):</strong> ${formatTRY(tax)}</li>
      <li><strong>Profit After Tax:</strong> ${formatTRY(profitAfterTax)}</li>
      <li><strong>Total Shipments:</strong> ${totalShipments}</li>
      <li><strong>Average Container Utilization:</strong> ${avgUtil ? avgUtil.toFixed(1) + " %" : "-"}</li>
      <li><strong>Most Popular Route:</strong> ${popularRoute}</li>
      <li><strong>Total Distance Covered:</strong> ${totalDistance} km</li>
    </ul>

    <h4>Products Sold per Category</h4>
    <ul>${catRows}</ul>

    <hr style="margin:16px 0; border-color:rgba(148,163,184,.25)" />
    <h3>Data Tables (System Structure)</h3>

    <h4>Shipments Table</h4>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>id</th>
            <th>customer_name</th>
            <th>weight (kg)</th>
            <th>destination</th>
            <th>container_id</th>
            <th>status</th>
          </tr>
        </thead>
        <tbody>${shipmentsRows}</tbody>
      </table>
    </div>

    <h4>Containers Table</h4>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>id</th>
            <th>type</th>
            <th>capacity (kg)</th>
            <th>current_load (kg)</th>
            <th>status</th>
          </tr>
        </thead>
        <tbody>${containersRows}</tbody>
      </table>
    </div>

    <h4>Fleet Table</h4>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>id</th>
            <th>type</th>
            <th>name</th>
            <th>capacity (kg)</th>
            <th>fuel_cost_per_km</th>
            <th>crew_cost</th>
            <th>maintenance</th>
            <th>total_expense</th>
          </tr>
        </thead>
        <tbody>${fleetRows}</tbody>
      </table>
    </div>

    <h4>Inventory Table</h4>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>category</th>
            <th>quantity (kg)</th>
            <th>min_stock (kg)</th>
            <th>status</th>
          </tr>
        </thead>
        <tbody>${inventoryRows}</tbody>
      </table>
    </div>

    <h4>Financial Table</h4>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>metric</th>
            <th>value</th>
          </tr>
        </thead>
        <tbody>${financialRows}</tbody>
      </table>
    </div>
  `;
}

btnShowReports?.addEventListener("click", () => {
  if (!isAdminSession()) { toast("403 Forbidden: Admin only."); return; }
  if (shipmentsPanel) shipmentsPanel.style.display = "none";
  if (elPending) elPending.style.display = "none";
  if (elOpt) elOpt.style.display = "none";
  if (fleetPanel) fleetPanel.style.display = "none";
  if (financePanel) financePanel.style.display = "none";
  if (inventoryPanel) inventoryPanel.style.display = "none";
  if (reportsPanel) reportsPanel.style.display = "block";
  renderReports();
});

/* ===== Export PDF (fixed placement) ===== */
function exportPDFReport() {
  if (!isAdminSession()) {
    toast("403 Forbidden: Admin only.");
    return;
  }

  renderReports();

  const rc = document.getElementById("reportsContent");
  if (!rc) {
    alert("Reports content not found.");
    return;
  }

  const html = rc.innerHTML;
  const win = window.open("", "_blank");
  if (!win) {
    alert("Popup blocked. Please allow popups to export PDF.");
    return;
  }

  win.document.write(`<!DOCTYPE html>
  <html>
    <head>
      <meta charset="UTF-8" />
      <title>NutriShip - Report</title>
      <style>
        body {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          padding: 24px;
          color: #0f172a;
          background: #ffffff;
        }
        h1, h2, h3, h4 {
          margin: 0 0 8px;
          color: #111827;
        }
        p {
          margin: 4px 0 8px;
        }
        .muted {
          color: #6b7280;
          font-size: 11px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 8px 0 16px;
          font-size: 11px;
        }
        th, td {
          border: 1px solid #cbd5e1;
          padding: 4px 6px;
          text-align: left;
        }
        th {
          background: #e5e7eb;
          font-weight: 600;
        }
        ul {
          margin: 4px 0 10px;
          padding-left: 18px;
          font-size: 11px;
        }
        hr {
          border: none;
          border-top: 1px solid #e5e7eb;
          margin: 16px 0;
        }
      </style>
    </head>
    <body>
      <h1>NutriShip – Comprehensive Report</h1>
      <p class="muted">Generated at ${new Date().toLocaleString()}</p>
      ${html}
    </body>
  </html>`);

  win.document.close();
  win.focus();
  win.print();
}
btnExportPDF?.addEventListener("click", exportPDFReport);

/* ===== Clear Demo Data (Admin) ===== */
const btnClearDemo = document.getElementById("btnClearDemo");
btnClearDemo?.addEventListener("click", () => {
  if (!isAdminSession()) {
    toast("403 Forbidden: Admin only.");
    return;
  }
  const ok = confirm(
    "This will clear demo shipments, containers and reset inventory.\nUse this only for testing. Continue?"
  );
  if (!ok) return;

  localStorage.removeItem(ORDERS_KEY);
  localStorage.removeItem(CONTAINERS_KEY);
  localStorage.removeItem(ORDER_SEQ_KEY);
  localStorage.removeItem(CONT_SEQ_KEY);
  localStorage.removeItem(INVENTORY_KEY);
  ensureInventorySeed();

  renderMyOrders?.();
  renderInventory?.();
  renderReports?.();
  calculateFinancials?.();
  toast("Demo data cleared. You can start with a clean scenario.");
});
