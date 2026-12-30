# IES Delivery Workspace

A responsive redesign of the supplied IES Delivery screen, built with React, TypeScript, Vite, Ant Design 5, and Ant Design icons.

## Run locally

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

All 15 reference modules are organized into Operations, People & transport, and Configuration. Search and category filters work together; favorites and added prototype records persist in browser localStorage. Each tool opens a record view with an add-record form. Other enterprise modules are represented in the workspace selector but are outside this delivery prototype.

This project has no backend connection. Connect the record views to the existing IES API before using them for live operations.


## Private local customer imports

Customer List 2 can load additional master records from `.local-data/customer-master.json` during development. Create or refresh this file locally:

```sh
python3 scripts/import_customer_master.py "/path/to/local-workbook.xlsx"
npm run dev
```

The importer groups address rows by customer code and preserves billing/shipping addresses separately. It reads worksheet values without evaluating formulas or following links. Changes to the local JSON refresh open lists automatically.

For legacy `.xls` customer reports, use the local reader below. It merges customers and addresses into the same private file; re-importing a workbook preserves records from other imports and avoids duplicate addresses.

```sh
python3 -m venv .local-data/import-env
.local-data/import-env/bin/pip install -r scripts/requirements-import.txt
.local-data/import-env/bin/python scripts/import_customer_report.py "/path/to/customer-report.xls"
```

The private directory is ignored by Git and blocked from direct file serving. Its read-only endpoint accepts localhost, same-origin requests and disables caching. Imported records are omitted from production builds. Map viewing is enabled: embedded maps request OpenStreetMap tiles, and View on Map links open the address coordinates in Google Maps. The workbook itself remains local. Development and preview servers bind to `127.0.0.1`.

With the local development server running, verify the access restrictions using:

```sh
node scripts/verify-private-customers.mjs
```


## Customer registration links

Customer registration requests are listed under CRM → Register Customer. Request activity uses a clickable RC reference and links to the matching record; direct links use `?view=customer-registration&request=RC-002489`. Profile and registration views share in-memory session edits and attachments. Registration dates with no source time display the date only. Sales Admin authorization must be supplied by the application's authentication/backend integration; this prototype does not implement role enforcement.

Run `node scripts/verify-registration.cjs` to check reference identity, date formatting, navigation behavior, and shared session records.


## SE Workspace customer connection

During local development, CRM Customer lists read approved customer corrections from the SFA SE Workspace every five seconds and when the window regains focus. Existing interfaces and project directories stay in place. Customer codes identify records; shipping address labels and stable SE address IDs identify delivery sites. Pending and rejected requests are excluded, and CRM-only fields are retained. Newer approved source values take precedence over older CRM session edits for the same fields.

The bridge reads `../SFA WEB/sfa-mobile/.local-data/registrations.json` on the server. Override this path with `SFA_CUSTOMER_DATA_PATH` if the SFA directory moves. It reads saved data even when the SFA API is stopped; restart the IES development server after installing the bridge. The existing localhost access restrictions also protect `/__local/se-customers`. Nothing is written back to the SE database or CRM imports. This is a local development connection; production still requires a shared backend.


## SE customer update reviews

SE customer profile requests appear in CRM → Register Customer as Update customer requests. Reviewers can inspect the submitted before/after values and approve or reject the same request through the local API. Approval updates the existing customer; rejection requires a reason and leaves the customer unchanged. Requests remain visible with their status and activity history. The Customer lists refresh automatically after a review.

The IES development origin on port 5173 can access only the existing local API's login/logout and profile-update review routes. Other admin modules remain restricted to the connected web admin. This uses the prototype's existing local reviewer session; production authorization must be provided by the shared backend.
