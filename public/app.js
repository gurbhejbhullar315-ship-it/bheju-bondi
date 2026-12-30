"use strict";
const $ = (s) => document.querySelector(s);
const form = $("#slip-form");
const sheet = $("#sheet");
const state = { verifyUrl: "", verifyId: "", logo: "", photos: { empty: "", loaded: "", plate: "" } };

const LOGO_SVG = `<svg viewBox="0 0 64 64" role="img" aria-label="Organisation logo">
  <circle cx="32" cy="32" r="30" fill="#fff"/>
  <circle cx="32" cy="32" r="29" fill="none" stroke="#2b3b8a" stroke-width="2"/>
  <path d="M10 42 L24 24 L32 34 L38 27 L54 42 Z" fill="#2b3b8a"/>
  <path d="M10 42 L24 24 L32 34 L38 27 L54 42" fill="none" stroke="#5339a4" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="24" cy="24" r="3.2" fill="#ffb74d"/>
  <path d="M38 27 q6 -8 12 -7" fill="none" stroke="#ffb74d" stroke-width="2.6" stroke-linecap="round"/>
  <rect x="12" y="45" width="40" height="3" rx="1.5" fill="#5339a4"/>
</svg>`;

const SAMPLE = {
  orgName: "Mining Dispatch System", orgSub: "DEPARTMENT OF MINES & GEOLOGY",
  slipTitle: "MINING SITE — T-FORM SLIP", badge: "T-FORM",
  orderId: "Mine/Taran Taran/Khadoor Sahib/Gupta Shivam Dyeing Processors/711/96",
  orderDateTime: "26 Nov 2026, 12:01 PM", mineName: "Sabhra -4 (CMS)",
  dispatchDate: "Nov. 26, 2026, 12:01 p.m.", permitExpiry: "27 Nov 2026, 03:25 AM",
  holderName: "Gupta Shivam Dyeing Processors", holderAddress: "Ajay Nagar, Tajpur Road, Ludhiana - 141007",
  contractDate: "18 Oct 2023", contractExpiry: "08 Apr 2027",
  product: "Sand", qtyMT: "27.03", cftPerMT: "25", qtyCFT: "675.75",
  vehicleReg: "PB46AE8989", ownerName: "Janta", ownerAddress: "-", weighSlip: "-",
  weighbridge: "Weighbridge 1 · weighlog · KOHCMS711 Vehicle: PB46AE8989",
  weightEmpty: "9835", weightEmptyAt: "26/11/2026, 10:50:26",
  weightLoaded: "36865", weightLoadedAt: "26/11/2026, 12:01:06",
  driverName: "Janta", driverPhone: "9652585859",
  destType: "Consignee", destName: "billa", destDistrict: "Hanumangarh, Rajasthan",
  destAddress: "gol chownk", destMobile: "8989876776", destAadhaar: "XXXX9952",
  srcDistrict: "Taran Taran", dstDistrict: "Hanumangarh, Rajasthan", travelTime: "924",
  ratePerCFT: "7.04", gstPct: "5",
  tformId: "Mine/Taran Taran/Khadoor Sahib/Gupta Shivam Dyeing Processors/711/34515",
  generatedOn: "26 Nov 2026, 12:04 PM",
  noteLine1: "This is a system-generated slip and does not require a physical signature.",
  noteLine2: "Authenticity and current validity can be verified using the QR code printed on this document."
};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => { const n = parseFloat(String(v).replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; };
const fmt2 = (n) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const val = (name) => form.elements[name] ? form.elements[name].value.trim() : "";
const setVal = (name, v) => { if (form.elements[name] && v !== undefined && v !== null && v !== "") form.elements[name].value = v; };

function compute() {
  const mt = num(val("qtyMT")), per = num(val("cftPerMT")) || 25;
  const cft = val("qtyCFT") ? num(val("qtyCFT")) : mt * per;
  const empty = num(val("weightEmpty")), loaded = num(val("weightLoaded"));
  const material = empty && loaded ? Math.max(0, (loaded - empty) / 1000) : mt;
  const rate = num(val("ratePerCFT")), gstPct = num(val("gstPct"));
  const base = cft * rate, gst = base * gstPct / 100;
  return { mt, cft, material, rate, gstPct, base, gst, grand: base + gst };
}

function row(k, v) { return `<tr><td class="k">${esc(k)}</td><td>${esc(v) || "-"}</td></tr>`; }
function weightRow(label, kg, at, photo) {
  const thumb = photo ? `<img class="thumb" src="${photo}" alt="">` : "";
  return `<tr><td class="k">${esc(label)}</td><td>${kg ? `<span class="wt">${esc(kg)} KG</span>` : ""}
    ${at ? `<span class="cap">Captured: ${esc(at)}</span>` : ""}${thumb}</td></tr>`;
}

function render() {
  const c = compute();
  const qr = state.verifyUrl
    ? `<img id="qr-img" src="" alt="QR verification code"><div class="scan">Scan to Verify</div><div class="host">${esc(location.host)}</div>`
    : `<div class="scan" style="border:1px dashed #b8c4d6;border-radius:10px;padding:26px 10px">QR code appears after you click<br><b>Generate slip</b></div><div class="host">${esc(location.host)}</div>`;
  sheet.innerHTML = `
  <div class="band">
    <div class="crest">${state.logo ? `<img src="${state.logo}" alt="Organisation logo">` : LOGO_SVG}</div>
    <div class="titles"><h1>${esc(val("orgName"))}</h1><div class="sub">${esc(val("orgSub"))}</div></div>
    <div class="badge">${esc(val("badge"))}</div>
  </div>
  <div class="title">${esc(val("slipTitle"))}</div><hr>
  <div class="kv">
    <div class="k">Order ID</div><div class="v">${esc(val("orderId"))}</div>
    <div class="k">Order Date and Time</div><div class="v">${esc(val("orderDateTime"))}</div>
    <div class="k">Name of Query/Mine</div><div class="v">${esc(val("mineName"))}</div>
    <div class="k">Dispatch Date</div><div class="v">${esc(val("dispatchDate"))}</div>
    <div class="k">Permit Expiry Date</div><div class="v">${esc(val("permitExpiry"))}</div>
  </div>
  <div class="qrblock">${qr}</div>

  <h2 class="sec">Contract Holder Details</h2>
  <table>${row("Name", val("holderName"))}${row("Address", val("holderAddress"))}
    ${row("Date of Contract", val("contractDate"))}${row("Date of Expiry of Contract", val("contractExpiry"))}</table>

  <h2 class="sec">Quantity Details</h2>
  <table><tr><th>Product Title</th><th>Quantity(MT)</th><th>Quantity(CFT)</th></tr>
    <tr><td>${esc(val("product"))}</td><td>${c.mt ? fmt2(c.mt) : ""}</td><td>${c.cft ? fmt2(c.cft) : ""}</td></tr></table>

  <h2 class="sec">Vehicle Details</h2>
  <table>
    ${row("Registration Number", val("vehicleReg"))}${row("Owner Name", val("ownerName"))}
    ${row("Owner Address", val("ownerAddress"))}${row("Weighbridge Slip No", val("weighSlip"))}
    ${row("Selected weighbridge", val("weighbridge"))}
    ${weightRow("Initial captured weight (empty)", val("weightEmpty") && fmt2(num(val("weightEmpty"))).replace(/\.00$/, ""), val("weightEmptyAt"), state.photos.empty)}
    ${weightRow("Final captured weight (loaded)", val("weightLoaded") && fmt2(num(val("weightLoaded"))).replace(/\.00$/, ""), val("weightLoadedAt"), state.photos.loaded)}
    ${row("Material Weight", c.material ? fmt2(c.material) : "")}
    <tr><td class="k">Picture of Number Plate</td><td>${state.photos.plate ? `<img class="plate" src="${state.photos.plate}" alt="">` : ""}</td></tr>
  </table>

  <h2 class="sec">Driver Details</h2>
  <table>${row("Driver Name", val("driverName"))}${row("Driver Phone", val("driverPhone"))}</table>

  <h2 class="sec">Destination Details</h2>
  <table>${row("Destination Type", val("destType"))}${row("Name", val("destName"))}
    ${row("District", val("destDistrict"))}${row("Address", val("destAddress"))}
    ${row("Mobile", val("destMobile"))}${row("Aadhaar Number", val("destAadhaar"))}</table>

  <h2 class="sec">Travel Details</h2>
  <table>${row("Source District", val("srcDistrict"))}${row("Destination District", val("dstDistrict"))}
    ${row("Travel Time", val("travelTime") ? `${esc(val("travelTime"))} minutes` : "")}</table>

  <h2 class="sec">Billing Details</h2>
  <table><tr><th>Description</th><th>Breakdown Factor</th><th>Total</th></tr>
    <tr><td class="k">Total</td><td>${fmt2(c.cft)} CFT × ₹${fmt2(c.rate)} =</td><td>${fmt2(c.base)}</td></tr>
    <tr><td class="k" colspan="2">GST Amount ${esc(val("gstPct"))}%</td><td>${fmt2(c.gst)}</td></tr>
    <tr><td class="k" colspan="2">Grand Total</td><td><b>${fmt2(c.grand)}</b></td></tr></table>

  <div class="foot"><b>${esc(val("noteLine1"))}</b><br>
    <span class="muted">Generated on ${esc(val("generatedOn"))} · T-Form ID: ${esc(val("tformId"))}</span><br>
    <span class="muted">${esc(val("noteLine2"))}</span></div>`;
  if (state.verifyUrl) paintQR(state.verifyUrl);
}

async function paintQR(text) {
  try {
    const r = await fetch("/api/qr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    if (!r.ok) return;
    const blob = await r.blob();
    const img = $("#qr-img");
    if (img) img.src = URL.createObjectURL(blob);
  } catch (_) { /* offline preview: QR appears once served */ }
}

function msg(text, err = false) {
  const m = $("#msg"); m.hidden = false; m.className = "msg" + (err ? " err" : ""); m.innerHTML = text;
}
function gather() {
  const rec = {};
  for (const el of form.elements) if (el.name && el.type !== "file") rec[el.name] = el.value.trim();
  rec.photos = { ...state.photos };
  rec.logo = state.logo;
  const c = compute();
  rec.computed = { qtyCFT: +c.cft.toFixed(2), materialMT: +c.material.toFixed(2),
                   base: +c.base.toFixed(2), gst: +c.gst.toFixed(2), grand: +c.grand.toFixed(2) };
  return rec;
}
function applyRecord(rec) {
  if (!rec) return;
  for (const [k, v] of Object.entries(rec)) if (k !== "photos" && k !== "computed" && k !== "logo") setVal(k, v);
  if (rec.photos) Object.assign(state.photos, rec.photos);
  if (rec.logo) state.logo = rec.logo;
  render();
}

/* ---------- events ---------- */
form.addEventListener("input", render);
form.elements.logoFile.addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { state.logo = rd.result; render(); };
  rd.readAsDataURL(f);
});
for (const [input, key] of [["photoEmpty", "empty"], ["photoLoaded", "loaded"], ["photoPlate", "plate"]]) {
  form.elements[input].addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { state.photos[key] = rd.result; render(); };
    rd.readAsDataURL(f);
  });
}
$("#btn-sample").onclick = () => { applyRecord(SAMPLE); msg("Sample slip loaded — edit any field, preview updates live."); };
$("#btn-print").onclick = () => window.print();

$("#btn-generate").onclick = async () => {
  try {
    const r = await fetch("/api/records", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(gather()) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Could not register slip");
    state.verifyId = data.verifyId; state.verifyUrl = data.verifyUrl;
    render(); loadHistory();
    msg(`Slip registered. Verification link: <a href="${esc(data.verifyUrl)}" target="_blank">${esc(data.verifyUrl)}</a> — anyone scanning its QR code lands on this page with the same slip. Use <b>Print / PDF</b> to save it.`);
  } catch (e) { msg("Generate failed: " + esc(e.message), true); }
};

/* ----- import a scanned PDF and reproduce it ----- */
$("#btn-import").onclick = () => $("#file-import").click();
$("#file-import").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  msg("Reading scanned PDF…");
  try {
    const dataBase64 = await new Promise((res, rej) => {
      const rd = new FileReader();
      rd.onload = () => res(String(rd.result).split(",")[1]);
      rd.onerror = rej; rd.readAsDataURL(f);
    });
    const r = await fetch("/api/import-pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: f.name, dataBase64 }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Import failed");
    applyImported(data);
  } catch (err) { msg("Import failed: " + esc(err.message), true); }
  e.target.value = "";
});

function applyImported({ text, photos }) {
  const F = (label) => { const m = text.match(new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\n([^\\n]+)")); return m ? m[1].trim() : ""; };
  setVal("orderId", F("Order ID")); setVal("orderDateTime", F("Order Date and Time"));
  setVal("mineName", F("Name of Query/Mine")); setVal("dispatchDate", F("Dispatch Date"));
  setVal("permitExpiry", F("Permit Expiry Date"));
  setVal("holderName", F("Date of Contract") ? F("Name") : ""); setVal("holderAddress", F("Address"));
  setVal("contractDate", F("Date of Contract")); setVal("contractExpiry", F("Date of Expiry of Contract"));
  const q = text.match(/(Sand|Aggregate|Bajri|Stone|Morrum)\s*\n([\d.]+)\s*\n([\d.]+)/i);
  if (q) { setVal("product", q[1]); setVal("qtyMT", q[2]); setVal("qtyCFT", q[3]); }
  setVal("vehicleReg", F("Registration Number")); setVal("ownerName", F("Owner Name"));
  setVal("ownerAddress", F("Owner Address")); setVal("weighSlip", F("Weighbridge Slip No"));
  setVal("weighbridge", F("Selected weighbridge"));
  const w1 = F("Initial captured weight (empty)"), w2 = F("Final captured weight (loaded)");
  setVal("weightEmpty", (w1.match(/[\d,]+/) || [""])[0].replace(/,/g, ""));
  setVal("weightLoaded", (w2.match(/[\d,]+/) || [""])[0].replace(/,/g, ""));
  setVal("weightEmptyAt", (text.match(/Captured:\s*([\d/]+,\s*[\d:]+)/) || [])[1] || "");
  const caps = [...text.matchAll(/Captured:\s*([\d/]+,\s*[\d:]+)/g)].map((m) => m[1]);
  if (caps[1]) setVal("weightLoadedAt", caps[1]);
  setVal("driverName", F("Driver Name")); setVal("driverPhone", F("Driver Phone"));
  setVal("destType", F("Destination Type")); setVal("destName", F("Name"));
  setVal("destDistrict", F("District")); setVal("destAddress", F("Address"));
  setVal("destMobile", F("Mobile")); setVal("destAadhaar", F("Aadhaar Number"));
  setVal("srcDistrict", F("Source District")); setVal("dstDistrict", F("Destination District"));
  setVal("travelTime", (F("Travel Time").match(/\d+/) || [""])[0]);
  setVal("ratePerCFT", (text.match(/₹\s*([\d.]+)/) || [])[1] || "");
  if (photos && photos.length) {
    const uri = (p) => `data:${p.mime};base64,${p.data}`;
    state.photos.empty = uri(photos[0]); state.photos.loaded = uri(photos[1] || photos[0]);
    state.photos.plate = uri(photos[photos.length - 1]);
  }
  $("#import-result").hidden = false; $("#import-text").textContent = text;
  render();
  msg("Scanned PDF imported — the slip on the right is reproduced from it. Check fields, then Generate / Print.");
}

/* ----- QR scanning (camera or QR photo) ----- */
let scanStream = null, scanTimer = null;
async function openScanner() {
  $("#scanner").hidden = false;
  if (!("BarcodeDetector" in window)) { msg("This browser has no QR scanner built in — use “Upload a photo of the QR code” below, or Chrome/Edge for live camera scanning.", true); return; }
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const video = $("#scan-video"); video.srcObject = scanStream; await video.play();
    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    const tick = async () => {
      try {
        const codes = await detector.detect(video);
        if (codes.length) return acceptScan(codes[0].rawValue);
      } catch (_) {}
      scanTimer = requestAnimationFrame(tick);
    };
    tick();
  } catch (e) { msg("Camera unavailable: " + esc(e.message) + " — upload a QR photo instead.", true); }
}
function closeScanner() {
  $("#scanner").hidden = true;
  cancelAnimationFrame(scanTimer);
  if (scanStream) scanStream.getTracks().forEach((t) => t.stop());
  scanStream = null;
}
async function acceptScan(raw) {
  closeScanner();
  const m = String(raw).match(/\/verify\/([\w-]+)/) || String(raw).match(/^([a-f0-9]{12})$/i);
  if (!m) { msg("QR read (“" + esc(raw).slice(0, 80) + "”) is not a verification link for this system.", true); return; }
  await loadVerify(m[1]);
}
$("#btn-scan").onclick = openScanner;
$("#btn-scan-close").onclick = closeScanner;
$("#file-qr").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (!("BarcodeDetector" in window)) { msg("QR photo reading needs Chrome or Edge (BarcodeDetector). On other browsers, import the scanned PDF instead.", true); return; }
  try {
    const bmp = await createImageBitmap(f);
    const codes = await new BarcodeDetector({ formats: ["qr_code"] }).detect(bmp);
    if (codes.length) await acceptScan(codes[0].rawValue);
    else msg("No QR code found in that photo.", true);
  } catch (err) { msg("Could not read QR photo: " + esc(err.message), true); }
  e.target.value = "";
});

/* ----- verification page + history ----- */
async function loadVerify(id) {
  const r = await fetch("/api/records/" + encodeURIComponent(id));
  if (!r.ok) { msg("Verification failed — no slip with this ID on this system.", true); return null; }
  const entry = await r.json();
  state.verifyId = id; state.verifyUrl = location.origin + "/verify/" + id;
  applyRecord(entry.record);
  $("#verify-banner").hidden = false;
  $("#verify-id").textContent = id;
  $("#verify-date").textContent = new Date(entry.createdAt).toLocaleString("en-IN");
  $("#verify-status").textContent = "found in this system's register";
  window.scrollTo({ top: 0, behavior: "smooth" });
  return entry;
}
async function loadHistory() {
  try {
    const r = await fetch("/api/records"); const items = await r.json();
    $("#history").innerHTML = items.length
      ? items.map((i) => `<button data-id="${esc(i.verifyId)}">${esc(i.createdAt)} · ${esc(i.vehicle || "-")} · ${esc(i.orderId || "")}</button>`).join("")
      : "<p class='hint'>No slips generated yet.</p>";
    document.querySelectorAll("#history button").forEach((b) => b.onclick = () => loadVerify(b.dataset.id));
  } catch (_) {}
}

/* ---------- init ---------- */
form.elements.generatedOn.value = new Date().toLocaleString("en-GB",
  { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).replace(",", ",");
const vm = location.pathname.match(/^\/verify\/([\w-]+)/);
if (vm) { form.style.display = "none"; $("#history-panel").hidden = true; loadVerify(vm[1]); }
else loadHistory();
render();
