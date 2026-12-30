# BHEJU BONDI — Mining Slip Generator & Scanner

A small website that generates a mining dispatch (T-Form style) slip online,
registers it so its QR code verifies on this website, and reproduces a slip
from a scanned PDF.

> Branding note: the top banner (organisation name / sub-heading / logo) is
> editable in the form. Put **your** organisation there — this app does not
> impersonate the Government of Punjab portal (`pbmines.punjab.gov.in`);
> QR codes point to this website's own `/verify/<id>` pages.

## Run it

```
python server.py
```

Then open <http://localhost:8000>.  (Other port: `python server.py 8080`)

Requirements already present on this machine: Python 3, PyMuPDF, `qrcode`, Pillow.
No `npm install`, no build step.

## What it does

1. **Generate the document online** — fill the form (order, contract holder,
   quantity, vehicle/weighbridge, driver, destination, travel, billing).
   The slip preview updates live, exactly in the layout of the source slip:
   gradient header band, centred QR block, blue section headings, bordered
   tables, billing breakup with GST, footer note.
   - Quantity: CFT = MT × factor (default 25). Material weight =
     (loaded − empty) / 1000. Billing: `CFT × rate`, GST %, grand total —
     all calculated for you.
   - **Generate slip** saves the slip on this server and prints its QR code,
     which encodes `http://<host>/verify/<id>`.
   - **Print / PDF** prints just the slip (browser print dialog → Save as PDF).
2. **Scan → same document in the website**
   - **Scan QR**: camera QR reading (Chrome/Edge `BarcodeDetector`), or upload
     a photo of a QR code. A match opens that registered slip + a
     “Verified on this system” banner.
   - **Import scanned PDF**: upload a scanned slip PDF. The server extracts its
     text and number-plate/weighbridge photos (PyMuPDF), fills the form, and
     reproduces the slip in the preview. Raw extracted text is shown below the
     preview for checking.
3. **History** — every generated slip is listed; click one to re-open it.

## Files

- `server.py` — stdlib HTTP server: static site, `/api/records` register/list/fetch,
  `/api/qr` QR PNGs, `/api/import-pdf` scan extraction.
- `public/index.html`, `public/style.css`, `public/app.js` — the website.
- `data/records.json` — slips registered on this machine (created automatically).

## Notes / limits

- QR photo reading and live camera scanning need `BarcodeDetector` (Chrome/Edge);
  PDF import works everywhere.
- Slips are stored as JSON on this machine — to take it online later, deploy
  `server.py` behind any host and serve it over HTTPS (camera APIs require HTTPS
  or localhost).
- Vehicle/number-plate photos stay inside each record; Aadhaar is expected masked.
