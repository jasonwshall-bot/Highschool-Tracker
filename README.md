# 🎓 Erin District High School (EDHS) Academic Hub
> **Automated Family High School Academic Dashboard & AI Study Companion for Simon (Grade 9) & Josie (Grade 11)**

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-blue.svg)](https://expressjs.com)
[![Status](https://img.shields.io/badge/UGDSB-Erin%20District%20High%20School-red.svg)](https://www.ugdsb.ca/page/erin-district-high-school)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

An intelligent, multi-user web dashboard built to monitor high school teacher emails, parse weekly Google Classroom digests, support French Immersion curriculum, and give parents and students a centralized, actionable command center.

---

## 🌟 Key Features

### 1. 📥 Automated Gmail & Classroom Monitoring
- Connects securely via TLS IMAP to scan for weekly teacher emails and Google Classroom guardian digests.
- Filters deliverables by student (Simon in Grade 9, Josie in Grade 11).
- Automatically ignores older items (enforces the current academic semester cutoff of August 1, 2026).
- Supports both background scheduled polling and on-demand **"🔄 Sync"**.

### 2. 🇫🇷 French Immersion Bilingual Support
- Smart language detection (French, English, or Bilingual).
- Cross-language title normalization preventing redundant duplicate cards across English and French digests.
- Injects helpful English **Parent Guidance** tips on French Immersion deliverables (e.g. *Dr & Mrs Vandertramp* auxiliary verbs, *Manie Musicale*, *Liaisons canadiennes* geography readings).

### 3. 🤖 AI Practice Test & Study Guide Hub
- Every academic assessment, test, quiz, review, and lab features an **"🤖 AI Practice Test"** launcher.
- **Interactive Practice Quizzes**: Grounded in Ontario curriculum expectations:
  - **Grade 11 Chemistry (SCH3U)**: Significant figures precision rules, WHMIS 2015 safety protocols (AAA acid rule, eyewash stations).
  - **Grade 11 Functions (MCR3U)**: Quadratic factoring, vertex form, function notation $f(x)$, and domain/range.
  - **Grade 11 French Immersion (FIF3U)**: 17 DR MRS VANDERTRAMP agreement rules, passé composé vs. imparfait.
  - **Grade 9 Canadian Geography (CGC1W)**: Canadian Shield physiographic landforms, topographic contours, LOWERN climate factors.
  - **Grade 9 Exploring Technologies (TGJ1O)**: Center for Humane Technology concepts, shop safety.
- Instant scoring, step-by-step curriculum explanations, and 1-click tailored Socratic study prompts for **Google Gemini** and **ChatGPT**.

### 4. 🚨 Google Classroom Missing Work Alerts
- Automatically catches overdue assignments flagged in Google Classroom digests as `isMissing: true`.
- Renders a glowing red **Missing Work Alert Banner** right at the top of the Parent Command Center with one-click teacher excuse drafts.

### 5. ✉️ EDHS Teacher Directory & Absence Emailer
- Built-in directory of Erin District High School teachers with classroom numbers and course section codes:
  - **Mrs. Lily Valade**: Grade 11 Functions (`MCR3U_A_EDHS_2627`), Room 106
  - **Ms. Megan Millen**: Grade 11 Chemistry (`SCH3U_B_EDHS_2627`), Room 223 (Chemistry Lab)
  - **Ms. Laura Ovington**: Grade 11 French Immersion (`FIF3U_A_EDHS_2627`), Room 108
  - **Mlle Ashley Sukhdeo**: Grade 9 Canadian Geography (`CGC1W_FB_EDHS_2627`), Salle 254
  - **Mr. Marc Filion**: Grade 9 Exploring Technologies (`TGJ1O_FA_EDHS_2627`), Tech Wing / Rm 112
- Pre-populated email templates compliant with course policies (e.g., Mrs. Valade's test absence rule, BrightSpace Safety Passport inquiries, and French Immersion academic check-ins).
- Supports instant clipboard copy and native `mailto:` client launch.

### 6. 🚀 EDHS Digital Portals & Supplies Launchpad
- Quick launcher cards on the Parent Command Center for:
  - **BrightSpace (D2L)**: Prominently highlights Ms. Millen's Safety Passport code (`SCH3U-b-2627Sem1-SSP`).
  - **TVO Mathify**: Free 1:1 online math tutoring by Ontario certified teachers for Grades 4–12 (with student OEN prompt).
  - **Desmos Graphing Calculator**: Ontario-curriculum approved tool for functions and graphing.
  - **Google Classroom**, **UGCloud Single Sign-On**, and **UGDSB Parent Well-Being Support**.

### 7. 🖨️ Sunday Night Refrigerator Sheet (1-Page Printable)
- Formatted specifically for kitchen refrigerator display using ink-friendly, high-contrast black-and-white `@media print` styles.
- High-contrast 2-column layout: Simon (Grade 9) on the left, Josie (Grade 11) on the right.
- Displays deliverables, due dates, classroom locations, test alert strip, and parent check-in signature block.

### 8. 📅 Calendar Export (.ics Feed with Alarms)
- Standard RFC 5545 iCalendar feed endpoint (`/api/calendar/export.ics`).
- Each pending deliverable is exported as a `VEVENT` with course, teacher, classroom room number, and a 24-hour reminder `VALARM`.
- Compatible with Apple Calendar, Microsoft Outlook, and Google Calendar.

---

## 🛠️ Technology Stack

- **Backend**: Node.js (ES Modules), Express.js, native Node `tls` for IMAP email polling
- **Frontend**: Vanilla JavaScript, Vanilla CSS (Glassmorphism design tokens, CSS Grid/Flexbox), HTML5
- **Printing**: Clean `@media print` stylesheets for standard 8.5" x 11" Letter paper

---

## 🚀 Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (version 18.0.0 or higher recommended)
- [Git](https://git-scm.com/)

### 2. Installation
```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/edhs-academic-hub.git
cd edhs-academic-hub

# 2. Install dependencies
npm install

# 3. Start the application
npm start
```

Open your browser and navigate to:
```
http://localhost:3000
```

### 3. Setting Up Live Gmail Monitoring (Optional)
The hub runs in **Sample Mode** by default with pre-seeded deliverables. To connect your personal Gmail:
1. Ensure **2-Step Verification** is enabled on your Google Account ([myaccount.google.com/security](https://myaccount.google.com/security)).
2. Generate an **App Password** named `HighSchoolHub` ([myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)).
3. In the dashboard, navigate to the **Settings** tab.
4. Enter your Gmail address, paste the 16-character App Password, check **Enable Live Gmail Polling**, and click **Save & Test Connection**.

> [!NOTE]
> All credentials and scanned email caches are stored locally in `data/store.json` (which is excluded via `.gitignore`). Your passwords are never committed to Git.

---

## 📂 Project Structure

```
highschool-dashboard/
├── data/
│   └── store.example.json   # Sanitized store template (store.json is git-ignored)
├── public/
│   ├── css/
│   │   └── styles.css       # Complete design system & print styling
│   ├── js/
│   │   ├── ai-curriculum.js # Ontario curriculum quiz & study guide bank
│   │   └── app.js           # Frontend controller & modal managers
│   ├── uploads/             # Student portrait avatar storage
│   └── index.html           # Main semantic single-page app
├── server/
│   ├── emailService.js      # TLS IMAP email scanner & parser bridge
│   ├── parserService.js     # Intelligent email & Google Classroom parser
│   ├── sampleData.js        # Default seed data and courses
│   ├── storage.js           # Local JSON persistence layer
│   └── server.js            # Express API endpoints & calendar generator
├── .gitignore               # Excludes secrets, node_modules, and temp files
├── package.json
└── README.md
```

---

## 🛡️ Privacy & Security

- **Zero Cloud Leakage**: This project does not send your emails, student names, or school documents to third-party databases.
- **Local Persistence**: Data is saved directly to your local machine under `data/store.json`.
- **Git Protection**: `.gitignore` is pre-configured to strictly prevent committing credentials, app passwords, or email logs.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
