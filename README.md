# Youth Constitutional Fest 2027 — Complete Platform

**Event:** 14 April 2027 · Jodhpur, Rajasthan  
**Host concept:** Jai Narain Vyas University, Jodhpur · Ambedkar Study Centre / Samajik Sarokar Prakalp  
**Theme:** Constitution, Equality, Education and Social Justice

This package extends the registration website into a multi-page event platform using **GitHub Pages for the public front end** and **Google Sheets + Google Apps Script for storage and server-side actions**.

## Platform pages

| File | Purpose | Access |
|---|---|---|
| `index.html` | Public event information and registration with mandatory participant rosters | Public |
| `confirmation.html` | Registration confirmation with QR and browser print / Save as PDF | Registration browser session |
| `reel.html` | Public Reel Challenge submission form | Public; requires valid registration ID |
| `results.html` | Published leaderboard and results | Public |
| `admin.html` | Registration records, attendance desk, Excel import, outreach CRM, reel list, judge accounts, results publishing | Admin key required |
| `judge.html` | Judge login and scoring form | Judge account required |
| `qr-attendance.html` | Camera QR scan and attendance marking | Admin key required |

## Backend tabs

Run `setup()` to create or update these Google Sheet tabs:

- `Registrations` — institution, coordinator, selected competitions and participant roster JSON.
- `Attendance` — check-in records.
- `Scores` — judge scores and comments.
- `Reels` — submitted reel URLs and evaluation fields.
- `Outreach` — school/college invitation and follow-up tracker.
- `Judges` — judge usernames and SHA-256 password hashes.
- `BulkStudents` — rows imported from Excel / CSV for certificate preparation.
- `Results` — curated results published to the public leaderboard.

## Setup and deployment

### 1. Prepare Google Sheets and Apps Script

1. Create a Google Sheet named `YCF 2027 Event Database`.
2. Open **Extensions → Apps Script**.
3. Replace the editor contents with the complete `Code.gs` file from this package.
4. Save, select `setup()` and click **Run**. Approve the permissions requested by Google.
5. Confirm that the tabs listed above have been created.

### 2. Set the private administrator key

In Apps Script, open **Project Settings → Script properties** and add:

- Property: `ADMIN_KEY`
- Value: a unique random password of at least 24 characters.

Do not place this key in `config.js`, a public GitHub repository, a URL, or a shared spreadsheet cell. Share access to the Google Sheet only with authorised organisers. The admin dashboard holds the key in browser `sessionStorage` for the current session.

### 3. Deploy the backend

1. Select **Deploy → New deployment → Web app**.
2. Execute as: **Me**.
3. Who has access: **Anyone** (needed for public registration and reel submissions).
4. Deploy and copy the URL ending in `/exec`.
5. In `config.js`, set `SCRIPT_URL` to that exact URL.

If you change `Code.gs`, use **Deploy → Manage deployments → Edit → New version → Deploy**. The `/exec` URL normally remains the same for an edited deployment.

### 4. Publish on GitHub Pages

1. Create a GitHub repository for the public website.
2. Upload all front-end files: `index.html`, `styles.css`, `app.js`, `config.js`, `portal.js`, `admin.html`, `judge.html`, `reel.html`, `results.html`, `confirmation.html`, `qr-attendance.html`, and optionally `bulk_import_template.csv`.
3. Do not upload private credentials or put the Apps Script administrator key in any website file. `Code.gs` can be kept in a private backup repository or your Apps Script project.
4. In repository **Settings → Pages**, publish the `main` branch from the root folder.
5. Test the published site and backend using a small internal test registration before opening public registrations.

## Feature workflows

### Registration confirmation PDF

After a successful registration, the browser stores the confirmation data in the current tab's `sessionStorage` and shows a confirmation link. The confirmation page displays the registration ID, participant list and a QR code. Select **Print / Save as PDF** in the browser print dialog. This is a client-generated PDF workflow; it does not email or store a PDF in Drive automatically. If the browser session is closed before saving, the user may need to contact organisers for confirmation again.

### QR-based attendance

The QR contains only the registration ID, not a student's name or contact details. Open `qr-attendance.html` on an authorised check-in device, enter the administrator key, scan the QR, verify the student's name and competition, then mark attendance. The QR reader needs camera permission and HTTPS (GitHub Pages provides HTTPS). Manual attendance is also available in the admin dashboard.

**Important:** a QR identifies the registration only. It does not prove the person holding it is the registered student. Check the name against the registration roster before marking present. Avoid displaying or sharing attendance records publicly.

### Judge / jury login and scoring

Create judge accounts from **Admin → Judge Accounts**. Use a unique username and a temporary password of at least eight characters, and share it privately. Judges sign in at `judge.html`; their session expires after six hours. Judge passwords are stored as SHA-256 hashes, not plain text. Scores from 0 to 100 and comments are stored in `Scores`.

For Reel Competition scoring, judges can optionally enter the corresponding `Reels` sheet row number to also update the Reel evaluation fields. The organiser dashboard displays the sheet row number beside each submitted reel. Confirm the row carefully before using this optional field.

### Reel submission

Participants submit through `reel.html` using their registration ID and a public HTTPS Instagram / YouTube URL. The server verifies the registration ID and stores the submission. The reel itself remains hosted on the participant's platform; the event site stores only its URL and caption. Confirm final reel duration, deadline, hashtag, consent and judging rules before launch.

### Excel bulk student import

Open **Admin → Excel Import** and upload `.xlsx`, `.xls` or `.csv`. Required column headings:

- `Registration ID`
- `Competition`
- `Student Name`
- `Class/Course`
- `Institution Name`

A starter file is included as `bulk_import_template.csv`. Import accepts up to 1,000 rows per batch. Imported records go to `BulkStudents`; they do not silently overwrite registration rosters. Validate IDs, names and class details before importing.

### School outreach and invitation tracker

Open **Admin → School Outreach** to add an institution, contact person, phone/email, invitation status, follow-up date and notes. Suggested statuses are Not contacted, Invitation sent, Called, Interested, Confirmed and Declined. The current implementation supports adding records and reviewing the list; editing/deleting existing outreach entries can be added as a later refinement.

### Live leaderboard and result portal

Judges' scores are aggregated by competition and participant/team, using the average of submitted scores. The public `results.html` page refreshes the live leaderboard every 30 seconds only after an organiser enables it using **Admin → Leaderboard → Toggle public live leaderboard**. Disable it at any time to hide live scoring. The live board displays participant/team name, institution, average score and number of judge scores; publish it only when appropriate consent and event rules permit.

Organisers can also add curated, ranked rows under **Admin → Leaderboard** and select **Publish official results**. Publishing replaces the current public `Results` tab contents. Only enter approved, verified results. Do not publish student phone numbers, email addresses or other private data.

## Important security and operational notes

- This is a practical small-event implementation, not a certified high-security or high-availability system. Google Apps Script quotas, execution limits and availability apply.
- Because the public form and reel submission are open to the internet, add a CAPTCHA / anti-spam service and server-side rate limiting before a large public launch. The included backend does not yet implement CAPTCHA, email OTP or a formal consent workflow.
- `ADMIN_KEY` is transmitted to Apps Script over HTTPS in a POST body, not stored in public website code. Use a long random key, avoid shared/public devices, and lock the dashboard when finished.
- Judge sessions use Apps Script CacheService and expire after six hours. If a judge session expires, log in again.
- Keep the Google Sheet private. Restrict editors to the organising team; do not publish the spreadsheet or share its link with participants.
- Participants may be minors. Obtain appropriate school/guardian consent before collecting or publishing student names, photos, reels or results. Collect only necessary data and publish minimal information.
- QR attendance and camera scanning require a compatible device, browser camera permission and HTTPS. Always have a manual check-in fallback.
- The PDF uses browser print-to-PDF; it is not a digitally signed certificate or proof of identity.
- The front end loads QR, Excel and camera libraries from public CDNs. For a production launch, pin versions and consider hosting reviewed library copies in the repository.
- Confirm the final venue, competition rules, team sizes, dates/deadlines, privacy notice, consent process, award details and official approvals with the organisers before publishing them as final.

## Pre-launch test checklist

1. Submit one test school registration and confirm it appears in `Registrations`.
2. Download / print the confirmation page and test QR scanning.
3. Mark a test attendance record and check `Attendance`.
4. Create a test judge, sign in, submit a score and check `Scores`.
5. Submit a test reel and confirm it appears in `Reels`.
6. Import a small test CSV and confirm rows appear in `BulkStudents`.
7. Add a test school invitation and confirm it appears in `Outreach`.
8. Publish test results, verify `results.html`, then remove test data before launch.
9. Test from a phone and a desktop browser, and confirm all private pages are protected.

**Deployment status:** this package is source code only. It is not live until the Google Apps Script is deployed and GitHub Pages is published from your accounts.
