let db;

// ---------------- OPEN DB ----------------
const request = indexedDB.open("PropertyDB", 1);

request.onupgradeneeded = e => {
db = e.target.result;

db.createObjectStore("properties", { keyPath: "id", autoIncrement: true });
db.createObjectStore("tenants", { keyPath: "id", autoIncrement: true });
db.createObjectStore("contracts", { keyPath: "id", autoIncrement: true });
db.createObjectStore("payments", { keyPath: "id", autoIncrement: true });
db.createObjectStore("notifications", { keyPath: "id", autoIncrement: true });
};

request.onsuccess = e => {
db = e.target.result;
renderAll();
setInterval(checkPayments, 5000);
};

// ---------------- NAV ----------------
function nav(page) {
document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
document.getElementById(page).classList.add("active");
}

// ---------------- THEME ----------------
function toggleTheme() {
document.body.classList.toggle("light");
}

// ---------------- ADD PROPERTY ----------------
function addProperty() {
const name = propName.value;

const tx = db.transaction("properties", "readwrite");
tx.objectStore("properties").add({ name });

tx.oncomplete = renderAll;
}

// ---------------- ADD TENANT ----------------
function addTenant() {
const name = tenantName.value;

const tx = db.transaction("tenants", "readwrite");
tx.objectStore("tenants").add({ name });

tx.oncomplete = renderAll;
}

// ---------------- CREATE CONTRACT ----------------
function createContract() {

const tenantId = cTenant.value;
const propertyId = cProperty.value;
const rent = Number(cRent.value);
const months = Number(cMonths.value);

const contract = {
tenantId,
propertyId,
rent,
months,
start: Date.now(),
end: Date.now() + months * 30 * 24 * 60 * 60 * 1000
};

const tx = db.transaction("contracts", "readwrite");
const store = tx.objectStore("contracts");
const req = store.add(contract);

req.onsuccess = e => {
contract.id = e.target.result;
generatePayments(contract);
renderAll();
};
}

// ---------------- PAYMENTS ----------------
function generatePayments(contract) {

for (let i = 0; i < contract.months; i++) {

const dueDate = Date.now() + i * 30 * 24 * 60 * 60 * 1000;

const tx = db.transaction("payments", "readwrite");
tx.objectStore("payments").add({
contractId: contract.id,
amount: contract.rent,
due: dueDate,
status: "pending"
});
}
}

// ---------------- CHECK PAYMENTS ----------------
function checkPayments() {

const tx = db.transaction("payments", "readonly");
const req = tx.objectStore("payments").getAll();

req.onsuccess = e => {
const now = Date.now();

e.target.result.forEach(p => {
if (p.due < now && p.status === "pending") {
addNotif("تأخر الدفع: " + p.amount + " دينار");
}
});
};
}

// ---------------- NOTIFICATIONS ----------------
function addNotif(text) {
const tx = db.transaction("notifications", "readwrite");
tx.objectStore("notifications").add({ text });
}

// ---------------- RENDER ALL ----------------
function renderAll() {

getAll("properties", data => {
propList.innerHTML = data.map(x => `<div class="card">${x.name}</div>`).join("");
});

getAll("tenants", data => {
tenantList.innerHTML = data.map(x => `<div class="card">${x.name}</div>`).join("");
});

getAll("contracts", data => {
contractList.innerHTML = data.map(x => `<div class="card">عقد رقم ${x.id}</div>`).join("");
});

getAll("payments", data => {
paymentList.innerHTML = data.map(x =>
`<div class="card">${x.amount} دينار - ${x.status}</div>`
).join("");
});

getAll("notifications", data => {
notifList.innerHTML = data.map(x =>
`<div class="card">${x.text}</div>`
).join("");
});

getAll("properties", p => {
getAll("tenants", t => {
stats.innerHTML = `
<div class="card">عدد العقارات: ${p.length}</div>
<div class="card">عدد المستأجرين: ${t.length}</div>
`;
});
});
}

// ---------------- HELPER ----------------
function getAll(store, cb) {
const tx = db.transaction(store, "readonly");
const req = tx.objectStore(store).getAll();
req.onsuccess = () => cb(req.result);
}