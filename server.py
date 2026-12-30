"""Mining dispatch slip web app (local, stdlib only).

Run:  python server.py            -> http://localhost:8000
      python server.py 8080       -> http://localhost:8080

Endpoints:
  GET  /                        app (generator + preview + scanner/import)
  GET  /verify/<id>             public verification page for a generated slip
  POST /api/records             register a slip, returns {verifyId, verifyUrl}
  GET  /api/records             list registered slips (summaries)
  GET  /api/records/<id>        one slip as JSON
  POST /api/qr                  {text} -> PNG QR code image
  POST /api/import-pdf          {filename, dataBase64} -> extracted text/fields/photos
"""
import base64
import io
import json
import os
import re
import sys
import uuid
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
DB_FILE = DATA / "records.json"
MAX_BODY = 25 * 1024 * 1024  # 25 MB

# Labels as they appear on the source slip; used to parse an imported scan.
LABELS = [
    "Order ID", "Order Date and Time", "Name of Query/Mine", "Dispatch Date",
    "Permit Expiry Date", "Name", "Address", "Date of Contract",
    "Date of Expiry of Contract", "Product Title", "Quantity(MT)", "Quantity(CFT)",
    "Registration Number", "Owner Name", "Owner Address", "Weighbridge Slip No",
    "Selected weighbridge", "Initial captured weight (empty)",
    "Final captured weight (loaded)", "Material Weight", "Picture of Number Plate",
    "Driver Name", "Driver Phone", "Destination Type", "District", "Mobile",
    "Aadhaar Number", "Source District", "Destination District", "Travel Time",
    "Description", "Breakdown Factor", "Total", "GST Amount 5%", "Grand Total",
]


def load_db():
    if DB_FILE.exists():
        try:
            return json.loads(DB_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_db(db):
    tmp = DB_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(db, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(DB_FILE)


HEADINGS = {
    "Contract Holder Details", "Quantity Details", "Vehicle Details",
    "Driver Details", "Destination Details", "Travel Details", "Billing Details",
    "Scan to Verify", "Picture of Number Plate",
}


def parse_fields(text):
    """Label on one line -> value on following line(s), until the next label/heading."""
    stop = set(LABELS) | HEADINGS
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    fields = {}
    i = 0
    while i < len(lines):
        if lines[i] in LABELS and lines[i] not in fields:
            vals = []
            j = i + 1
            while j < len(lines) and lines[j] not in stop and len(vals) < 3:
                vals.append(lines[j])
                j += 1
            fields[lines[i]] = " ".join(vals)
            i = j
        else:
            i += 1
    return fields


def import_pdf(raw):
    import pymupdf  # PyMuPDF, already installed on this machine

    doc = pymupdf.open(stream=raw, filetype="pdf")
    text = "\n".join(page.get_text() for page in doc)
    photos = []
    seen = set()
    for page in doc:
        for img in page.get_images():
            xref = img[0]
            if xref in seen:
                continue
            seen.add(xref)
            w, h = img[2], img[3]
            # Keep camera photos (e.g. 640x480 number-plate shots); skip the
            # QR code (square), emblem and banner/watermark graphics.
            if w < 400 or h < 250 or abs(w - h) < 8 or w > 900:
                continue
            try:
                info = doc.extract_image(xref)
                b64 = base64.b64encode(info["image"]).decode()
                photos.append({"mime": "image/" + info.get("ext", "jpeg"), "data": b64})
            except Exception:
                continue
    return {"pageCount": len(doc), "text": text, "fields": parse_fields(text), "photos": photos}


def make_qr_png(text):
    import qrcode

    img = qrcode.make(text)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class Handler(BaseHTTPRequestHandler):
    server_version = "BhejuBondi/1.0"

    def log_message(self, fmt, *args):
        pass

    # ---------- helpers ----------
    def send(self, code, body, ctype="application/json"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            raise ValueError("request too large")
        raw = self.rfile.read(n) if n else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def host_url(self):
        return f"http://{self.headers.get('Host', 'localhost:8000')}"

    # ---------- routes ----------
    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/records":
            db = load_db()
            items = sorted(db.values(), key=lambda r: r.get("createdAt", ""), reverse=True)
            return self.send(200, [{"verifyId": r["verifyId"],
                                    "orderId": r.get("record", {}).get("orderId", ""),
                                    "vehicle": r.get("record", {}).get("vehicleReg", ""),
                                    "createdAt": r.get("createdAt", "")} for r in items])
        m = re.match(r"^/api/records/([\w-]+)$", path)
        if m:
            rec = load_db().get(m.group(1))
            return self.send(200, rec) if rec else self.send(404, {"error": "not found"})
        if path.startswith("/verify/"):
            return self.serve_file(PUBLIC / "index.html")
        rel = "index.html" if path in ("/", "") else path.lstrip("/")
        f = PUBLIC / rel
        if f.is_file() and PUBLIC in f.resolve().parents:
            return self.serve_file(f)
        return self.send(404, {"error": "not found"})

    def serve_file(self, f):
        types = {".html": "text/html; charset=utf-8", ".css": "text/css",
                 ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg",
                 ".svg": "image/svg+xml", ".ico": "image/x-icon"}
        return self.send(200, f.read_bytes(), types.get(f.suffix, "application/octet-stream"))

    def do_POST(self):
        path = self.path.split("?")[0]
        try:
            if path == "/api/records":
                record = self.read_json()
                verify_id = uuid.uuid4().hex[:12]
                entry = {"verifyId": verify_id, "createdAt": datetime.now().isoformat(timespec="seconds"),
                         "record": record}
                db = load_db()
                db[verify_id] = entry
                save_db(db)
                return self.send(201, {"verifyId": verify_id,
                                       "verifyUrl": f"{self.host_url()}/verify/{verify_id}"})
            if path == "/api/qr":
                data = self.read_json()
                png = make_qr_png(str(data.get("text", "")))
                return self.send(200, png, "image/png")
            if path == "/api/import-pdf":
                data = self.read_json()
                raw = base64.b64decode(data.get("dataBase64", ""))
                if not raw.startswith(b"%PDF"):
                    return self.send(400, {"error": "file is not a PDF"})
                return self.send(200, import_pdf(raw))
            return self.send(404, {"error": "not found"})
        except Exception as e:  # keep errors readable in the UI
            return self.send(500, {"error": str(e)})


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", "8000"))
    print(f"BHEJU BONDI running at http://localhost:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
