# ElectrOCEAN PM — Project & Team Management

> Web-based project management for ElectrOCEAN Technologies Pvt. Ltd. Built with vanilla JavaScript, Vercel Functions, MongoDB Atlas, and Vercel Blob.

**Application version:** `1.0.0` (from the provided `package.json`)  
**README revision:** `1.0` — 22 December 2026  
**Deployment:** [eotprojectmanagement.vercel.app](https://eotprojectmanagement.vercel.app)  
**Git production branch:** `production` (verify the Vercel Project Settings → Git / Production Branch configuration)

> **Version convention:** The dependency numbers below are the declared version **ranges** from the shared `package.json`, not a claim about exact installed or latest published versions. The exact resolved versions are in `package-lock.json` (`npm ls` also shows installed versions).

## 1. Overview

ElectrOCEAN PM supports project planning, task assignment, Kanban tracking, team/workload visibility, time logging, analytics, engineering change control (ECR/ECN), task notifications, and supporting document attachments.

### Core features

- **Projects:** create and manage project name/key, lead, status, priority, schedule, description, and visual accent color.
- **Tasks:** task list, filters by project / current user / team member / status, inline updates, full task details, checklist, comments, assignment, priorities, dates, estimated hours and story points.
- **Boards and reports:** Kanban, dashboard, timeline/Gantt, team/workload, time tracking, analytics, ECR/ECN workflows.
- **Data import/export:** task Excel/CSV import and Excel/PDF/CSV export.
- **Authentication:** admin-created member accounts, username/password sign-in, signed session cookie and server-side role checks.
- **Notifications:** assignment/reassignment alerts via a notification bell and a MongoDB `notifications` collection.
- **Attachments:** project-level and task-level PDF, Word and PowerPoint files in private Vercel Blob storage; file metadata in MongoDB. Users can upload (if authorized), download and delete (if authorized). PDF preview and optional DOCX browser preview depend on the installed UI revision; legacy DOC/PPT and PPTX in-browser preview are not guaranteed.
- **Appearance:** light/dark theme and responsive navigation.

## 2. Technology and versions

| Component | Technology | Declared version / information |
|---|---|---|
| App package | `teamflow-pm` | `1.0.0` |
| Frontend | HTML, CSS, vanilla JavaScript | No framework dependency |
| Backend | Vercel Node.js Functions in `api/` | Runtime determined by Vercel project settings |
| Database | MongoDB Atlas via Node driver | `mongodb ^7.10.1` |
| Authentication | JSON Web Tokens | `jsonwebtoken ^9.0.3` |
| Password hashing | bcryptjs | `bcryptjs ^3.0.3` |
| Cookie parsing/serialization | cookie | `cookie ^1.0.2` |
| Local environment variables | dotenv | `dotenv ^18.0.10` |
| Vercel CLI (dev dependency) | vercel | `^69.5.0` |
| File storage | `@vercel/blob` | Added for document attachments; check current `package.json` |
| Optional DOCX browser preview | `docx-preview` | Added only if DOCX preview was enabled; check `package.json` |
| Attachment browser bundling | `esbuild` | Added if `build:attachments` script is configured; check `package.json` |
| Node.js | Node.js | `v22.23.1` was used during earlier local testing; set a supported Node runtime in Vercel |

**Important:** The source files may have changed since the package snapshot above. Verify exact dependency versions with:

```powershell
node --version
npm ls --depth=0
```

## 3. Repository layout

```text
teamflow-pm/
├── api/
│   ├── login.js                # Username/password sign-in
│   ├── state.js                # Authenticated workspace data
│   ├── changes.js              # Authorized MongoDB mutations / version checks
│   ├── health.js               # Database health check
│   ├── upload.js               # Vercel Blob client-upload authorization/callback
│   ├── attachments.js          # Attachment metadata and allowed operations
│   ├── file.js                 # Authorized private-file streaming
│   └── notifications.js        # Notifications API (when present)
├── lib/
│   ├── mongodb.js              # Shared MongoDB client/database
│   ├── auth.js                 # Session cookie, user verification and password helpers
│   └── attachment-permissions.js
├── js/
│   ├── app.js                  # Navigation, top bar and sign-in UI
│   ├── store.js                # Local state and MongoDB sync
│   ├── ui-helpers.js           # Project/task modals, checklist and comments
│   ├── views-core.js           # Dashboard, projects, Kanban and Task List
│   ├── views-team.js           # Team/time/analytics/change control
│   ├── attachments-source.js   # Attachment UI source
│   └── attachments.js          # Generated browser bundle, if configured
├── scripts/                    # Optional setup/check/migration scripts
├── index.html
├── styles.css
├── package.json
├── package-lock.json
├── .gitignore
└── .env.local                  # LOCAL SECRETS — NEVER COMMIT
```

Some files above are feature-dependent; check your actual repository before running a command for a particular file.

## 4. Requirements

- Node.js and npm installed.
- Git access to the project repository.
- A Vercel project connected to the repository.
- MongoDB Atlas cluster, database user and network access configured.
- Vercel Blob **private** store linked to the project to use attachments.

For a newly cloned checkout:

```powershell
git clone <YOUR_REPOSITORY_URL>
cd teamflow-pm
npm ci
```

If the repository root is one directory above `teamflow-pm`, navigate to the subfolder containing `package.json`.

## 5. Environment configuration

Create `teamflow-pm/.env.local` for local development:

```dotenv
MONGODB_URI=mongodb+srv://<DB_USER>:<URL_ENCODED_PASSWORD>@<CLUSTER_HOST>/
MONGODB_DB=projectManagement
JWT_SECRET=<A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARACTERS>
BLOB_READ_WRITE_TOKEN=<ACTUAL_VERCEL_BLOB_READ_WRITE_TOKEN>
# Optional: only if the local client-upload completion callback needs a public URL
# VERCEL_BLOB_CALLBACK_URL=https://<PUBLIC_HTTPS_TUNNEL_HOST>
# Optional: only if configured by your MongoDB connection code
# MONGODB_USE_PUBLIC_DNS=true
```

- `MONGODB_URI`: full MongoDB Atlas connection string; URL-encode special characters in the password.
- `MONGODB_DB`: database name used by the app.
- `JWT_SECRET`: secret used to sign sessions; keep it private and consistent across deployments.
- `BLOB_READ_WRITE_TOKEN`: real Vercel Blob credential for the connected store; literal `[SENSITIVE]` or placeholder strings **will not work**.
- `VERCEL_BLOB_CALLBACK_URL`: for local callback-driven browser uploads, use a public HTTPS tunnel URL that can reach your local Vercel development server. Never use `localhost` as the externally reachable callback address.

**Never upload `.env.local`, `.env.blob.local`, `.env.local.bak`, pulled credential files, or secret-bearing logs to Git.**

Recommended `.gitignore` entries:

```gitignore
node_modules/
.vercel/
.env*
!.env.example
```

A backup containing secrets must also stay out of Git. For secrets accidentally committed, rotate them immediately.

## 6. Run locally

Check the database connection (use the check script that exists in your checkout):

```powershell
node scripts/check-db.js
```

If your repository instead has a root-level script, run `node check-db.js`.

Start the Vercel development server:

```powershell
npx vercel dev
```

Open **http://localhost:3000** (or the port printed by the CLI).

Check database health at:

```text
http://localhost:3000/api/health
```

A healthy response should indicate `databaseConnected: true`. If `querySrv ECONNREFUSED` occurs, diagnose DNS/network access to Atlas before changing sign-in or task code.

### Build the attachment UI (if the build script is installed)

If `package.json` has `build:attachments`, run:

```powershell
npm run build:attachments
```

The browser bundle `js/attachments.js` must be available before `js/ui-helpers.js` uses `PMAttachments`. Rebuild after editing `js/attachments-source.js`, and include the generated bundle in deployment if your project serves it as a static asset.

## 7. MongoDB data model

Main application collections:

| Collection | Purpose |
|---|---|
| `projects` | Project definitions and ownership |
| `members` | User profiles, roles and password hashes |
| `tasks` | Assignments, dates, priorities, checklist and comments |
| `sprints` | Sprint planning |
| `timeLogs` | Time tracking |
| `activities` | Team activity records |
| `ecrs` | Engineering change requests |
| `ecns` | Engineering change notices |
| `notifications` | Task-assignment notifications |
| `attachments` | File metadata and links to project/task records |

Actual uploaded files are **not** stored inside the `tasks` or `projects` records; files are kept in private Vercel Blob and linked by metadata such as `linkedType`, `linkedId`, `pathname`, `fileName`, `size`, `uploadedBy`, `uploadedAt`.

The MongoDB Atlas network allowlist and database user privileges must allow the app to connect. Use minimum practical privileges and never put MongoDB credentials in browser JavaScript.

## 8. Roles and access

The application's access rules are implemented **server-side**, primarily in `api/changes.js` and attachment permission checks. A hidden UI control alone is not an authorization boundary.

| Action | Admin | Manager | Member | Viewer |
|---|---|---|---|---|
| View project/task data | Yes | Yes | Yes | Limited to authorized data |
| Edit tasks | Any task | Subject to configured backend rules | Own assigned tasks | No |
| Assign or reassign tasks | Yes | Subject to configured backend rules | No | No |
| Edit members / roles | Yes | No | No | No |
| Upload to a task | Yes | Yes | Own assigned task | No |
| Upload project documents | Yes | Yes | No (current permission implementation) | No |
| View attachments | Authorized attachments | Authorized attachments | Authorized attachments | Only permitted assigned-task attachments |
| Delete attachments | According to attachment API | According to attachment API | Only if server permits | No |

The **intended** task policy is that Admin edits anyone's task and Member edits only their assigned tasks. The exact behavior of project changes by Members depends on the deployed `api/changes.js` revision. Check the API and confirm the desired policy before relying on it.

**Password security:** Passwords should remain stored as hashes, not readable plaintext. Admins should set/reset credentials rather than viewing members' existing passwords.

## 9. Document attachments

### Supported files

- Upload: `.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, maximum **20 MB** per file in the provided UI code.
- PDF: browser preview via the authenticated `/api/file` endpoint.
- DOCX: browser preview available **only when `docx-preview` is installed and the updated attachment bundle is deployed**.
- Legacy DOC/PPT and PPTX: downloading works; reliable in-browser preview requires additional rendering/conversion.

### Upload workflow

1. Open **Projects → Edit Project**, or **Task List → Details** for the desired task.
2. Find **Project Documents** or **Task Attachments**.
3. Choose **Upload File** and select a permitted file.
4. The client obtains an upload token from `/api/upload`, uploads into the private Blob store, and records metadata via the attachment API.
5. On return, the list should show filename, size, uploader and date; refresh and confirm the file remains listed.

### Private access

`api/file.js` should verify the logged-in session and confirm permission for the linked project/task **before** streaming the Blob. Do not change private Blob access to public merely to enable document preview. Avoid third-party public URL viewers for confidential project documentation.

### Local upload callback

If browser uploads fail with `no callbackUrl could be determined`, expose the development server through a public HTTPS tunnel (example `ngrok http 3000`), configure `VERCEL_BLOB_CALLBACK_URL` to the tunnel origin and restart `vercel dev`.

If uploads fail with `Invalid token parameter`, confirm the real `BLOB_READ_WRITE_TOKEN` is present; a value of `[SENSITIVE]` is a redacted placeholder, not a credential. Vercel project environment assignments must include the environment being used.

## 10. Deploy to Vercel

1. Confirm the Vercel project is linked to the correct Git repository and the **production** branch.
2. Set the following **Production** environment variables in Vercel: `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `BLOB_READ_WRITE_TOKEN` (usually supplied by the connected Blob store).
3. Verify the Blob store is linked to the Vercel project and the appropriate environments.
4. Run local syntax/build checks and upload tests.
5. Commit application code, lockfile and generated browser bundle **without any `.env*` secrets**.
6. Push to the configured production branch and inspect deployment logs.

Example:

```powershell
node --check api/changes.js
node --check js/ui-helpers.js
node --check js/attachments-source.js
npm run build:attachments
git status
git add api lib js index.html styles.css package.json package-lock.json README.md
git commit -m "Document project setup and attachment support"
git push origin production
```

Only run `npm run build:attachments` if the script exists. If `git status` shows unrelated changes, review them before staging. Pushing creates a production deployment only if Vercel is configured to track that branch.

### Post-deployment smoke test

- Sign in as Admin and Member.
- Verify MongoDB health and existing projects/tasks.
- Edit an authorized task and refresh to confirm persistence.
- Verify unauthorized task edits return 403.
- Upload a small PDF to a task and view/download it.
- Upload a DOCX, confirm download, and test preview if enabled.
- Confirm a Member cannot access a private attachment for a task they are not permitted to view.
- Check assignment notifications and document metadata.

## 11. Troubleshooting

| Symptom | Likely cause / next action |
|---|---|
| `MONGODB_URI is missing` | Check Vercel environment settings or `.env.local`; restart development server. |
| `querySrv ECONNREFUSED` | MongoDB SRV DNS resolution/network issue; test DNS and outbound access. |
| `/api/login` returns 500 | Check server logs, MongoDB connectivity, JWT secret and dependencies. |
| `Conflict on tasks/...` | Optimistic `_version` mismatch; preserve unsaved edits and refresh or reconcile changes. Do not disable concurrency protection blindly. |
| Member task change returns 403 | Check authenticated `user.id`, stored `task.assigneeId` and submitted fields/related activity changes. |
| Attachment upload shows `Invalid token` | Blob token missing, redacted or wrong environment. |
| Blob callback URL error | Local client-upload callback requires a reachable HTTPS callback endpoint. |
| DOCX only offers Download | Preview UI/library/bundle not installed or deployed. |
| File disappears after refresh | Inspect `/api/attachments` response and MongoDB attachment metadata save. |

## 12. Version history / changelog

These are **documentation milestones**, not claims that Git tags/releases were published. Create Git tags when you formally release versions.

| Version / stage | Status | Changes |
|---|---|---|
| `1.0.0` — base application | Package version supplied | Project/task management, dashboards, time tracking, team, exports and MongoDB-linked web application. |
| `1.0.0` — auth/database iteration | Feature iteration | MongoDB Atlas persistent data, admin-created users, session sign-in and role checks. |
| `1.0.0` — collaboration iteration | Feature iteration | Task filters, member editing rules, assignment notifications and version-conflict handling. |
| `1.0.0` — attachments iteration | Feature iteration | Project/task attachments with private Vercel Blob and authenticated file delivery; DOCX preview optional. |
| `1.1.0` | **Proposed, not released** | Formalize attachment viewer support, add testing, audit logging and release tagging. |

**How to make an actual release:** after integration testing, update `package.json` with `npm version patch` or a selected semantic version, commit, tag and publish the release in Git. Do not label unreleased features as completed releases.

## 13. Security and maintenance

- Store secrets in Vercel environment variables; never expose them in frontend code, screenshots, README examples or Git commits.
- Keep password hashes and session cookies protected (`httpOnly`, `sameSite`, and HTTPS-only secure cookies in production).
- Enforce Member/Admin permissions on all API calls, including upload, list, download and delete.
- Validate file extension, MIME/type, size and ownership server-side. Scan uploaded documents for malware where feasible before sharing them.
- Ensure attachment cleanup when a project/task is deleted; orphaned Blobs can otherwise consume storage.
- Back up MongoDB data, test restore procedures and monitor usage; free-tier storage/operations limits may change.
- Before upgrading MongoDB driver, Vercel CLI, Blob SDK, or Node.js, test sign-in, database writes and file uploads locally.

## 14. Next improvements

- Reliable PPTX/DOCX-to-PDF previews without exposing private Blob URLs.
- Attachment versioning, file search and audit history.
- Dedicated atomic comment and checklist updates to reduce multi-user task conflicts.
- Automated tests for task authorization, synchronization and Blob callbacks.
- Optional project membership controls for document upload/view permissions.

---

**Maintained by:** ElectrOCEAN Technologies Pvt. Ltd.  
**Last documented:** 22 December 2026
