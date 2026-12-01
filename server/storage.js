import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  defaultSchools,
  defaultTeachers,
  initialKids,
  sampleEmails,
  generateInitialItems
} from "./sampleData.js";
import { SchoolEmailParser } from "./parserService.js";
import { encryptSecret, decryptSecret, isEncryptedSecret } from "./cryptoService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "../data/store.json");

const DEFAULT_ACADEMIC_CALENDAR = {
  schoolYear: "2026–2027",
  activeSemester: "Semester 1",
  semesterStart: "2026-09-08",
  examStart: "2027-01-26",
  examEnd: "2027-02-01",
  semester2Start: "2027-02-04",
  pdDays: ["2027-02-02", "2027-02-03"]
};

export class StorageService {
  constructor() {
    this.data = {
      schools: [],
      teachers: [],
      kids: [],
      items: [],
      emails: [],
      academicCalendar: structuredClone(DEFAULT_ACADEMIC_CALENDAR),
      archivedSemesters: [],
      lastSyncReport: null,
      settings: {
        gmail: {
          enabled: false,
          user: "",
          appPassword: "",
          host: "imap.gmail.com",
          port: 993,
          mailbox: "INBOX",
          lastSync: null,
          syncStatus: "Ready (Sample Mode Active)",
          pollIntervalMinutes: 15
        },
        display: {
          defaultView: "parent",
          theme: "dark"
        }
      }
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, "utf-8");
        this.data = JSON.parse(raw);

        if (!this.data.settings) {
          this.data.settings = {
            gmail: {
              enabled: false,
              user: "",
              appPassword: "",
              host: "imap.gmail.com",
              port: 993,
              mailbox: "INBOX",
              lastSync: null,
              syncStatus: "Ready (Sample Mode Active)",
              pollIntervalMinutes: 15
            },
            display: { defaultView: "parent", theme: "dark" }
          };
        }

        if (!this.data.kids || this.data.kids.length === 0) this.data.kids = structuredClone(initialKids);
        if (!this.data.items) this.data.items = [];
        if (!this.data.emails) this.data.emails = [];
        if (!this.data.academicCalendar) this.data.academicCalendar = structuredClone(DEFAULT_ACADEMIC_CALENDAR);
        if (!Array.isArray(this.data.archivedSemesters)) this.data.archivedSemesters = [];
        if (this.data.lastSyncReport === undefined) this.data.lastSyncReport = null;

        // Migrate any legacy plaintext Gmail App Password to AES-256-GCM encryption at rest
        if (this.data.settings?.gmail?.appPassword && !isEncryptedSecret(this.data.settings.gmail.appPassword)) {
          this.data.settings.gmail.appPassword = encryptSecret(this.data.settings.gmail.appPassword);
          this.save();
          console.log("[Storage] Migrated Gmail App Password to AES-256-GCM encrypted storage.");
        }

        this.ensureMultiSchoolData();
        this.prunePreAugust2026();
        this.enrichFrenchImmersionItems();
        this.refreshItemDescriptionsFromEmails();
      } else {
        this.seedInitial();
      }
    } catch (err) {
      console.error("Error reading data store, reinitializing defaults:", err);
      this.seedInitial();
    }
  }

  ensureMultiSchoolData() {
    let modified = false;

    // 1. Ensure schools array exists and includes WSS & EDHS
    if (!Array.isArray(this.data.schools) || this.data.schools.length === 0) {
      this.data.schools = structuredClone(defaultSchools);
      modified = true;
    } else {
      for (const defSchool of defaultSchools) {
        const exists = this.data.schools.find(s => s.id === defSchool.id);
        if (!exists) {
          this.data.schools.push(structuredClone(defSchool));
          modified = true;
        }
      }
    }

    // 2. Ensure teachers array exists and includes defaults
    if (!Array.isArray(this.data.teachers) || this.data.teachers.length === 0) {
      this.data.teachers = structuredClone(defaultTeachers);
      modified = true;
    } else {
      for (const defTeacher of defaultTeachers) {
        if (!this.data.teachers.some(t => t.id === defTeacher.id)) {
          this.data.teachers.push(structuredClone(defTeacher));
          modified = true;
        }
      }
      // Ensure every teacher has schoolId & schoolShortName
      for (const t of this.data.teachers) {
        if (!t.schoolId) {
          const inferredId = (t.section || "").includes("WSS") || (t.email || "").includes("westside") ? "wss" : "edhs";
          const sch = this.getSchool(inferredId);
          t.schoolId = inferredId;
          t.schoolShortName = sch ? sch.shortName : inferredId.toUpperCase();
          modified = true;
        }
      }
    }

    // 3. Migrate kids to include schoolId / schoolName / schoolShortName
    // Simon moved to Westside Secondary School (WSS) in October 2026
    const hasOnlyOldOakridgeSamples =
      !this.data.settings?.gmail?.enabled &&
      this.data.emails.length > 0 &&
      this.data.emails.every(e => (e.sender || "").includes("oakridgehs.edu"));

    if (hasOnlyOldOakridgeSamples) {
      // Upgrade old sample data seamlessly to multi-school WSS + EDHS sample data
      const simonPhoto = this.getKid("simon")?.photoUrl || null;
      const josiePhoto = this.getKid("josie")?.photoUrl || null;
      this.data.kids = structuredClone(initialKids);
      if (simonPhoto) this.data.kids[0].photoUrl = simonPhoto;
      if (josiePhoto) this.data.kids[1].photoUrl = josiePhoto;
      this.data.emails = structuredClone(sampleEmails);
      this.data.items = generateInitialItems();
      this.save();
      return;
    }

    for (const kid of this.data.kids) {
      if (!kid.schoolId) {
        const defaultSchoolId = kid.id === "simon" ? "wss" : "edhs";
        const school = this.getSchool(defaultSchoolId) || this.data.schools[0];
        kid.schoolId = school.id;
        kid.schoolName = school.name;
        kid.schoolShortName = school.shortName;
        if (kid.id === "simon" && !kid.previousSchools) {
          kid.previousSchools = [{ schoolId: "edhs", name: "Erin District High School", until: "2026-10-01" }];
        }
        modified = true;
      } else {
        const school = this.getSchool(kid.schoolId);
        if (school && (kid.schoolName !== school.name || kid.schoolShortName !== school.shortName)) {
          kid.schoolName = school.name;
          kid.schoolShortName = school.shortName;
          modified = true;
        }
      }
    }

    // 4. Backfill schoolId/schoolName/schoolShortName on existing emails & items
    const parser = new SchoolEmailParser(this.data.kids, this.data.schools);

    for (const email of this.data.emails) {
      if (!email.schoolId) {
        const detectedSchool = parser.detectSchool(email.subject, email.body, email.sender, email.date, email.childId);
        email.schoolId = detectedSchool.id;
        email.schoolName = detectedSchool.name;
        email.schoolShortName = detectedSchool.shortName;
        modified = true;
      }
    }

    for (const item of this.data.items) {
      if (!item.schoolId) {
        const srcEmail = this.data.emails.find(e => e.id === item.sourceEmailId);
        const detectedSchool = parser.detectSchool(
          `${item.title || ""} ${item.course || ""} ${item.sourceEmailSubject || ""}`,
          item.description || "",
          srcEmail?.sender || item.teacher || "",
          srcEmail?.date || item.dueDate,
          item.childId
        );
        item.schoolId = detectedSchool.id;
        item.schoolName = detectedSchool.name;
        item.schoolShortName = detectedSchool.shortName;
        modified = true;
      }
    }

    if (modified) {
      this.save();
    }
  }

  refreshItemDescriptionsFromEmails() {
    if (!this.data.emails || this.data.emails.length === 0 || !this.data.items) return;
    try {
      const parser = new SchoolEmailParser(this.data.kids || [], this.data.schools || []);
      let updatedCount = 0;

      for (const email of this.data.emails) {
        const parsed = parser.parseEmail(email);
        for (const pItem of parsed) {
          const match = this.data.items.find(it =>
            it.childId === pItem.childId &&
            (it.sourceEmailId === email.id || it.course === pItem.course) &&
            (it.title === pItem.title || it.title.startsWith(pItem.title.substring(0, 20)) || pItem.title.startsWith(it.title.substring(0, 20)))
          );

          if (match && pItem.description) {
            const currentLen = (match.description || "").length;
            if (pItem.description.length > currentLen) {
              match.description = pItem.description;
              updatedCount++;
            }
            if (pItem.room && !match.room) {
              match.room = pItem.room;
            }
          }
        }
      }

      if (updatedCount > 0) {
        console.log(`[Storage] Refreshed ${updatedCount} deliverable descriptions with full untruncated text.`);
        this.save();
      }
    } catch (err) {
      console.warn("[Storage] Could not refresh descriptions from emails:", err.message);
    }
  }

  save() {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error("Failed to save data store:", err);
    }
  }

  seedInitial() {
    this.data.schools = structuredClone(defaultSchools);
    this.data.teachers = structuredClone(defaultTeachers);
    this.data.kids = structuredClone(initialKids);
    this.data.items = generateInitialItems();
    this.data.emails = structuredClone(sampleEmails);
    this.save();
  }

  prunePreAugust2026() {
    const CUTOFF_DATE = new Date("2026-08-01T00:00:00.000Z");

    const emailsBefore = this.data.emails.length;
    this.data.emails = this.data.emails.filter(email => {
      const d = new Date(email.date);
      return !isNaN(d.getTime()) && d >= CUTOFF_DATE;
    });

    const validEmailIds = new Set(this.data.emails.map(e => e.id));

    const itemsBefore = this.data.items.length;
    this.data.items = this.data.items.filter(item => {
      if (item.sourceEmailId && !validEmailIds.has(item.sourceEmailId)) {
        return false;
      }
      if (item.dueDate) {
        const d = new Date(item.dueDate);
        if (!isNaN(d.getTime()) && d < CUTOFF_DATE) {
          return false;
        }
      }
      return true;
    });

    if (emailsBefore !== this.data.emails.length || itemsBefore !== this.data.items.length) {
      this.save();
    }

    return {
      emailsPruned: emailsBefore - this.data.emails.length,
      itemsPruned: itemsBefore - this.data.items.length,
      remainingEmails: this.data.emails.length,
      remainingItems: this.data.items.length
    };
  }

  enrichFrenchImmersionItems() {
    let modified = false;
    for (const item of this.data.items) {
      const isFrenchCourse = (item.course && (item.course.includes("FIF") || item.course.includes("FSF") || item.course.toLowerCase().includes("french") || item.course.toLowerCase().includes("français") || item.course.toLowerCase().includes("géographie")));
      const isFrenchTeacher = (item.teacher && (item.teacher.includes("Ovington") || item.teacher.includes("Sukhdeo")));
      const hasFrenchTitle = (item.title && (/^(lundi|mardi|mercredi|jeudi|vendredi)\b/i.test(item.title) || item.title.toLowerCase().includes("géographie") || item.title.toLowerCase().includes("description du cours") || item.title.toLowerCase().includes("manie musicale") || item.title.toLowerCase().includes("salle 254")));
      const hasFrenchText = /[àâéèêëîïôùûüç]/i.test(`${item.title} ${item.description || ""}`);

      if (isFrenchCourse || isFrenchTeacher || hasFrenchTitle || hasFrenchText) {
        if (!item.isFrenchImmersion) {
          item.isFrenchImmersion = true;
          modified = true;
        }
        if (!item.language) {
          item.language = /[a-z]/i.test(item.title) && /[àâéèêëîïôùûüç]/i.test(item.title) ? "fr" : "bilingual";
          modified = true;
        }
        if (!item.frenchParentNote) {
          const lower = (item.title + " " + (item.description || "")).toLowerCase();
          if (lower.includes("manie musicale")) item.frenchParentNote = "French Music & Cultural Tournament project";
          else if (lower.includes("salle 254")) item.frenchParentNote = "Room 254 location & schedule details";
          else if (lower.includes("passé composé") || lower.includes("dr mrs v")) item.frenchParentNote = "French grammar & irregular past tense practice";
          else if (lower.includes("liaisons canadiennes") || lower.includes("géographie")) item.frenchParentNote = "Grade 9 French Geography textbook & curriculum materials";
          else if (lower.includes("ibrahim")) item.frenchParentNote = "French literature reading excerpt & analytical tasks";
          else if (lower.includes("description du cours")) item.frenchParentNote = "Course syllabus & classroom norms (Bilingual)";
          else item.frenchParentNote = "Instruction delivered in French Immersion";
          modified = true;
        }
      }
    }
    if (modified) {
      this.save();
    }
  }

  resetToSample() {
    const gmailSettings = this.data.settings?.gmail;
    this.seedInitial();
    if (gmailSettings) {
      this.data.settings.gmail = gmailSettings;
      this.save();
    }
    return { success: true, message: "Reset to multi-school sample data (WSS & EDHS) successfully." };
  }

  clearTestData() {
    const simonPhoto = this.getKid("simon")?.photoUrl || null;
    const josiePhoto = this.getKid("josie")?.photoUrl || null;
    const simonSchoolId = this.getKid("simon")?.schoolId || "wss";
    const josieSchoolId = this.getKid("josie")?.schoolId || "edhs";
    const simonSchool = this.getSchool(simonSchoolId) || this.getSchool("wss");
    const josieSchool = this.getSchool(josieSchoolId) || this.getSchool("edhs");

    this.data.items = [];
    this.data.emails = [];
    this.data.teachers = structuredClone(defaultTeachers);
    this.data.kids = [
      {
        id: "simon",
        name: "Simon CairnsHall",
        shortName: "Simon",
        grade: "Grade 9 (Freshman)",
        avatar: "🎒",
        photoUrl: simonPhoto,
        color: "#3b82f6",
        schoolId: simonSchool.id,
        schoolName: simonSchool.name,
        schoolShortName: simonSchool.shortName,
        previousSchools: [
          { schoolId: "edhs", name: "Erin District High School", until: "2026-10-01" }
        ],
        courses: [],
        keywords: [
          "Simon", "Simon CairnsHall", "Simon Cairns-Hall", "Simon CairnHall", "Simon Hall",
          "Westside", "WSS", "Grade 9"
        ]
      },
      {
        id: "josie",
        name: "Josie CairnsHall",
        shortName: "Josie",
        grade: "Grade 11 (Junior)",
        avatar: "🔬",
        photoUrl: josiePhoto,
        color: "#8b5cf6",
        schoolId: josieSchool.id,
        schoolName: josieSchool.name,
        schoolShortName: josieSchool.shortName,
        previousSchools: [],
        courses: [
          { name: "Grade 11 Functions (MCR3U)", teacher: "Mrs. Lily Valade", email: "lily.valade@ugdsb.on.ca", schoolId: "edhs" },
          { name: "Grade 11 Chemistry (SCH3U)", teacher: "Ms. Megan Millen", email: "megan.millen@ugdsb.on.ca", schoolId: "edhs" },
          { name: "Grade 11 French Immersion (FIF3U)", teacher: "Ms. Laura Ovington", email: "laura.ovington@ugdsb.on.ca", schoolId: "edhs" }
        ],
        keywords: [
          "Josie", "Josie CairnsHall", "Josie Cairns-Hall", "Josie CairnHall", "Josie Hall",
          "Erin District", "EDHS", "Grade 11", "MCR3U", "SCH3U", "FIF3U", "Valade", "Millen", "Ovington"
        ]
      }
    ];
    this.save();
    return { success: true, message: "All test data cleared. Ready for live multi-school Gmail sync (WSS & EDHS)." };
  }

  // =========================================================================
  // SCHOOLS API
  // =========================================================================
  getSchools() {
    return this.data.schools || [];
  }

  getSchool(id) {
    return (this.data.schools || []).find(s => s.id === id) || null;
  }

  addSchool(school) {
    const rawId = (school.id || school.shortName || school.name || `school-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const id = this.getSchool(rawId) ? `${rawId}-${Date.now().toString().slice(-4)}` : rawId;

    const shortName = (school.shortName || school.name?.split(/\s+/).map(w => w[0]).join("").toUpperCase() || "SCH").substring(0, 10);
    const patterns = Array.isArray(school.emailPatterns)
      ? school.emailPatterns
      : String(school.emailPatterns || "")
          .split(",")
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);

    if (school.name && !patterns.includes(school.name.toLowerCase())) {
      patterns.unshift(school.name.toLowerCase());
    }
    if (shortName && !patterns.includes(shortName.toLowerCase())) {
      patterns.push(shortName.toLowerCase());
    }

    const newSchool = {
      id,
      name: school.name || "New High School",
      shortName,
      board: school.board || "Upper Grand District School Board",
      mascot: school.mascot || "",
      icon: school.icon || "🏫",
      color: school.color || "#10b981",
      hours: school.hours || "8:45 AM – 3:00 PM",
      address: school.address || "",
      phone: school.phone || "",
      attendanceExt: school.attendanceExt || "ext. 100",
      officeEmail: school.officeEmail || "",
      websiteUrl: school.websiteUrl || "",
      instagramHandle: school.instagramHandle || "",
      instagramUrl: school.instagramUrl || "",
      emailPatterns: patterns,
      courseCodeMarkers: [`_${shortName}_`, `${shortName}_`, `-${shortName}`, `${shortName} `],
      bulletins: Array.isArray(school.bulletins) ? school.bulletins : []
    };

    this.data.schools.push(newSchool);

    // Also add main office entry to teacher directory if officeEmail provided
    if (newSchool.officeEmail) {
      this.data.teachers.push({
        id: `${id}-office`,
        name: `${newSchool.name} Office`,
        role: `Main Office & Attendance (${newSchool.shortName})`,
        course: "General / Attendance & Guidance",
        section: `${newSchool.shortName}_2627`,
        room: newSchool.address || "Main Office",
        email: newSchool.officeEmail,
        studentId: "both",
        schoolId: newSchool.id,
        schoolShortName: newSchool.shortName,
        protocol: newSchool.phone ? `Attendance Line: ${newSchool.phone} ${newSchool.attendanceExt || ""}` : ""
      });
    }

    this.save();
    return newSchool;
  }

  updateSchool(id, updates) {
    const idx = this.data.schools.findIndex(s => s.id === id);
    if (idx === -1) return null;

    const existing = this.data.schools[idx];
    if (typeof updates.emailPatterns === "string") {
      updates.emailPatterns = updates.emailPatterns
        .split(",")
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
    }

    const updated = { ...existing, ...updates, id: existing.id };
    this.data.schools[idx] = updated;

    // Keep assigned kids synced with updated school name/shortName
    for (const kid of this.data.kids) {
      if (kid.schoolId === id) {
        kid.schoolName = updated.name;
        kid.schoolShortName = updated.shortName;
      }
    }

    this.save();
    return updated;
  }

  deleteSchool(id) {
    if (this.data.schools.length <= 1) return false;
    const lenBefore = this.data.schools.length;
    this.data.schools = this.data.schools.filter(s => s.id !== id);
    if (this.data.schools.length !== lenBefore) {
      this.save();
      return true;
    }
    return false;
  }

  // =========================================================================
  // TEACHERS API & AUTO-DISCOVERY
  // =========================================================================
  getTeachers(filters = {}) {
    let list = [...(this.data.teachers || [])];
    if (filters.studentId && filters.studentId !== "all") {
      list = list.filter(t => t.studentId === filters.studentId || t.studentId === "both");
    }
    if (filters.schoolId && filters.schoolId !== "all") {
      list = list.filter(t => t.schoolId === filters.schoolId);
    }
    return list;
  }

  registerDiscoveredCourseAndTeacher(item, email = null) {
    if (!item || !item.childId || item.childId === "both") return;

    const kid = this.getKid(item.childId);
    if (!kid) return;

    const genericCourses = [
      "school announcement",
      "school policy & guidelines",
      "school communication",
      "general academics",
      "general",
      "administration"
    ];
    const courseLower = (item.course || "").toLowerCase();
    const isRealCourse = item.course && !genericCourses.some(g => courseLower.startsWith(g));

    const genericTeachers = [
      "edhs faculty",
      "wss faculty",
      "ugdsb faculty",
      "school faculty",
      "westside secondary school",
      "erin district high school",
      "google classroom",
      "parent added",
      "staff",
      "unknown"
    ];
    const teacherName = (item.teacher || "").trim();
    const teacherLower = teacherName.toLowerCase();
    const isRealTeacher =
      teacherName.length > 2 &&
      !genericTeachers.some(g => teacherLower === g || teacherLower.includes("noreply") || teacherLower.includes("no-reply"));

    // Extract email address from sender if sender matches teacher
    let teacherEmail = "";
    if (email?.sender) {
      const emailMatch = email.sender.match(/<([^>]+)>/) || email.sender.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      if (emailMatch && !emailMatch[1].toLowerCase().includes("noreply") && !emailMatch[1].toLowerCase().includes("no-reply") && !emailMatch[1].toLowerCase().includes("classroom")) {
        teacherEmail = emailMatch[1].trim();
      }
    }
    if (!teacherEmail && isRealTeacher && !teacherName.includes("@")) {
      const cleanParts = teacherName
        .replace(/^(mr\.?|mrs\.?|ms\.?|mlle\.?|dr\.?|m\.?)\s+/i, "")
        .trim()
        .toLowerCase()
        .split(/\s+/);
      if (cleanParts.length >= 2) {
        teacherEmail = `${cleanParts[0]}.${cleanParts[cleanParts.length - 1]}@ugdsb.on.ca`;
      }
    }

    // 1. Add course to kid's profile if it belongs to their current school
    if (isRealCourse && (!item.schoolId || item.schoolId === kid.schoolId)) {
      if (!Array.isArray(kid.courses)) kid.courses = [];
      const alreadyHasCourse = kid.courses.some(c =>
        c.name.toLowerCase() === courseLower ||
        (item.courseCode && c.name.toUpperCase().includes(item.courseCode.toUpperCase()))
      );
      if (!alreadyHasCourse) {
        kid.courses.push({
          name: item.course,
          teacher: isRealTeacher ? teacherName : `${kid.schoolShortName || "UGDSB"} Teacher`,
          email: teacherEmail || this.getSchool(kid.schoolId)?.officeEmail || "",
          schoolId: item.schoolId || kid.schoolId
        });
      } else if (isRealTeacher) {
        const existingCourse = kid.courses.find(c =>
          c.name.toLowerCase() === courseLower ||
          (item.courseCode && c.name.toUpperCase().includes(item.courseCode.toUpperCase()))
        );
        if (existingCourse && /dept|teacher|faculty/i.test(existingCourse.teacher || "")) {
          existingCourse.teacher = teacherName;
          if (teacherEmail) existingCourse.email = teacherEmail;
        }
      }
    }

    // 2. Add teacher to directory if newly discovered
    if (isRealTeacher) {
      const lastName = teacherName.split(/\s+/).pop().toLowerCase();
      const exists = this.data.teachers.some(t =>
        t.studentId === item.childId &&
        (t.name.toLowerCase().includes(lastName) || (teacherEmail && t.email.toLowerCase() === teacherEmail.toLowerCase()))
      );
      if (!exists) {
        const school = this.getSchool(item.schoolId || kid.schoolId);
        this.data.teachers.push({
          id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: teacherName,
          role: isRealCourse ? `${item.course} Teacher` : `${school?.shortName || "UGDSB"} Teacher`,
          course: isRealCourse ? item.course : "Course / Classroom",
          section: item.courseSection || item.courseCode || `${school?.shortName || "UGDSB"}_2627`,
          room: item.room || school?.shortName || "Main Campus",
          email: teacherEmail || school?.officeEmail || "office@ugdsb.on.ca",
          studentId: item.childId,
          schoolId: school?.id || kid.schoolId || "wss",
          schoolShortName: school?.shortName || kid.schoolShortName || "WSS",
          protocol: school?.phone
            ? `Auto-discovered from Gmail (${school.name}). Attendance Line: ${school.phone} ${school.attendanceExt || ""}.`
            : "Auto-discovered from Gmail."
        });
      }
    }
  }

  // =========================================================================
  // KIDS API
  // =========================================================================
  getKids() {
    return this.data.kids;
  }

  getKid(id) {
    return this.data.kids.find(k => k.id === id);
  }

  updateKid(id, updates) {
    const kidIndex = this.data.kids.findIndex(k => k.id === id);
    if (kidIndex !== -1) {
      const current = this.data.kids[kidIndex];
      const next = { ...current, ...updates };
      if (updates.schoolId) {
        const school = this.getSchool(updates.schoolId);
        if (school) {
          if (current.schoolId && current.schoolId !== school.id) {
            const prevSchool = this.getSchool(current.schoolId);
            const prevList = Array.isArray(next.previousSchools) ? [...next.previousSchools] : [];
            if (prevSchool && !prevList.some(p => p.schoolId === prevSchool.id)) {
              prevList.push({ schoolId: prevSchool.id, name: prevSchool.name, until: new Date().toISOString().split("T")[0] });
            }
            next.previousSchools = prevList;
          }
          next.schoolId = school.id;
          next.schoolName = school.name;
          next.schoolShortName = school.shortName;
        }
      }
      this.data.kids[kidIndex] = next;
      this.save();
      return this.data.kids[kidIndex];
    }
    return null;
  }

  // =========================================================================
  // ITEMS API
  // =========================================================================
  getItems(filters = {}) {
    let result = [...this.data.items];

    if (filters.childId && filters.childId !== "all") {
      result = result.filter(item => item.childId === filters.childId || (filters.includeBoth && item.childId === "both"));
    }

    if (filters.schoolId && filters.schoolId !== "all") {
      result = result.filter(item => item.schoolId === filters.schoolId || item.schoolId === "ugdsb");
    }

    if (filters.type && filters.type !== "all") {
      if (filters.type === "french") {
        result = result.filter(item => item.isFrenchImmersion);
      } else {
        result = result.filter(item => item.type === filters.type);
      }
    }

    if (filters.status && filters.status !== "all") {
      result = result.filter(item => item.status === filters.status);
    }

    if (filters.actionRequired !== undefined) {
      result = result.filter(item => item.actionRequired === filters.actionRequired);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(item =>
        (item.title || "").toLowerCase().includes(q) ||
        (item.course || "").toLowerCase().includes(q) ||
        (item.teacher || "").toLowerCase().includes(q) ||
        (item.schoolName || "").toLowerCase().includes(q) ||
        (item.schoolShortName || "").toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      if (a.status === "completed" && b.status !== "completed") return 1;
      if (b.status === "completed" && a.status !== "completed") return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    return result;
  }

  getItem(id) {
    return this.data.items.find(i => i.id === id);
  }

  createItem(item) {
    const kid = item.childId && item.childId !== "both" ? this.getKid(item.childId) : null;
    const school = this.getSchool(item.schoolId || kid?.schoolId) || null;

    const newItem = {
      id: item.id || `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      childId: item.childId || "both",
      childName: item.childName || (kid ? kid.name : "Family / Both"),
      childGrade: item.childGrade || (kid ? kid.grade : "High School"),
      schoolId: item.schoolId || school?.id || "ugdsb",
      schoolName: item.schoolName || school?.name || "UGDSB",
      schoolShortName: item.schoolShortName || school?.shortName || "UGDSB",
      title: item.title || "Untitled Assignment",
      course: item.course || "General",
      courseCode: item.courseCode || "",
      courseSection: item.courseSection || "",
      teacher: item.teacher || (school ? `${school.shortName} Faculty` : "UGDSB Faculty"),
      room: item.room || "",
      type: item.type || "homework",
      isMissing: !!item.isMissing,
      language: item.language || "en",
      isFrenchImmersion: !!item.isFrenchImmersion,
      frenchParentNote: item.frenchParentNote || "",
      dueDate: item.dueDate || new Date().toISOString(),
      dueText: item.dueText || "Upcoming",
      description: item.description || "",
      urgency: item.urgency || "upcoming",
      status: item.status || "pending",
      completedAt: null,
      sourceEmailId: item.sourceEmailId || null,
      sourceEmailSubject: item.sourceEmailSubject || null,
      actionRequired: !!item.actionRequired
    };
    this.data.items.push(newItem);
    this.save();
    return newItem;
  }

  updateItem(id, updates) {
    const index = this.data.items.findIndex(i => i.id === id);
    if (index !== -1) {
      this.data.items[index] = { ...this.data.items[index], ...updates };
      this.save();
      return this.data.items[index];
    }
    return null;
  }

  toggleItemStatus(id) {
    const item = this.data.items.find(i => i.id === id);
    if (item) {
      if (item.status === "completed") {
        item.status = "pending";
        item.completedAt = null;
      } else {
        item.status = "completed";
        item.completedAt = new Date().toISOString();
      }
      this.save();
      return item;
    }
    return null;
  }

  deleteItem(id) {
    const lenBefore = this.data.items.length;
    this.data.items = this.data.items.filter(i => i.id !== id);
    if (this.data.items.length !== lenBefore) {
      this.save();
      return true;
    }
    return false;
  }

  // =========================================================================
  // EMAILS API
  // =========================================================================
  getEmails() {
    return [...this.data.emails].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  addEmail(email, extractedItems = []) {
    const existing = this.data.emails.find(e =>
      e.subject === email.subject &&
      (e.date === email.date || Math.abs(new Date(e.date).getTime() - new Date(email.date).getTime()) < 120000)
    );
    if (existing) {
      return { email: existing, itemsAdded: [] };
    }

    const primaryItem = extractedItems[0];
    const newEmail = {
      id: email.id || `em-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sender: email.sender,
      subject: email.subject,
      date: email.date || new Date().toISOString(),
      recipient: email.recipient || "parents@gmail.com",
      body: email.body,
      childId: email.childId || primaryItem?.childId || "both",
      schoolId: email.schoolId || primaryItem?.schoolId || "ugdsb",
      schoolName: email.schoolName || primaryItem?.schoolName || "UGDSB",
      schoolShortName: email.schoolShortName || primaryItem?.schoolShortName || "UGDSB",
      extractedCount: extractedItems.length
    };
    this.data.emails.unshift(newEmail);

    const addedItems = [];
    for (const itm of extractedItems) {
      itm.sourceEmailId = newEmail.id;
      itm.sourceEmailSubject = newEmail.subject;

      // Avoid adding exact duplicate tasks across overlapping weekly digests
      const duplicate = this.data.items.find(existingItem =>
        existingItem.childId === itm.childId &&
        existingItem.course === itm.course &&
        existingItem.title.toLowerCase() === (itm.title || "").toLowerCase()
      );
      if (!duplicate) {
        const created = this.createItem(itm);
        this.registerDiscoveredCourseAndTeacher(created, newEmail);
        addedItems.push(created);
      } else {
        this.registerDiscoveredCourseAndTeacher(itm, newEmail);
      }
    }

    this.save();
    return { email: newEmail, itemsAdded: addedItems };
  }

  // =========================================================================
  // OVERVIEW / STATS DASHBOARD
  // =========================================================================
  getOverview() {
    const all = this.data.items;
    const pending = all.filter(i => i.status === "pending");
    const completed = all.filter(i => i.status === "completed");

    const simonKid = this.getKid("simon");
    const josieKid = this.getKid("josie");

    const simonItems = all.filter(i => i.childId === "simon");
    const josieItems = all.filter(i => i.childId === "josie");

    const simonPending = simonItems.filter(i => i.status === "pending");
    const simonCompleted = simonItems.filter(i => i.status === "completed");

    const josiePending = josieItems.filter(i => i.status === "pending");
    const josieCompleted = josieItems.filter(i => i.status === "completed");

    const actionRequired = pending.filter(i => i.actionRequired || i.type === "action_required");
    const missingItems = pending.filter(i => i.isMissing || i.type === "missing_work");
    const urgentItems = pending.filter(i => i.urgency === "urgent" || i.urgency === "critical");
    const testsAndExams = pending.filter(i => i.type === "test_quiz");
    const examAndCulminating = pending.filter(i =>
      i.type === "test_quiz" ||
      /\b(exam|final|culminating|cpt|rst|midterm|summative)\b/i.test(`${i.title || ""} ${i.description || ""}`)
    );
    const projects = pending.filter(i => i.type === "project");

    const next7DaysEnd = new Date();
    next7DaysEnd.setDate(next7DaysEnd.getDate() + 7);
    const next7DaysItems = pending.filter(i => new Date(i.dueDate) <= next7DaysEnd);

    const schoolsSummary = (this.data.schools || []).map(s => {
      const sItems = all.filter(i => i.schoolId === s.id);
      const sPending = sItems.filter(i => i.status === "pending");
      const students = (this.data.kids || []).filter(k => k.schoolId === s.id).map(k => ({
        id: k.id,
        name: k.shortName || k.name,
        grade: k.grade
      }));
      return {
        ...s,
        students,
        totalItems: sItems.length,
        pendingItems: sPending.length
      };
    });

    return {
      totals: {
        total: all.length,
        pending: pending.length,
        completed: completed.length,
        missing: missingItems.length,
        urgent: urgentItems.length,
        actionRequired: actionRequired.length,
        testsAndExams: testsAndExams.length,
        projects: projects.length
      },
      schools: schoolsSummary,
      simon: {
        name: simonKid?.shortName || "Simon",
        fullName: simonKid?.name || "Simon CairnsHall",
        grade: simonKid?.grade || "Grade 9",
        schoolId: simonKid?.schoolId || "wss",
        schoolName: simonKid?.schoolName || "Westside Secondary School",
        schoolShortName: simonKid?.schoolShortName || "WSS",
        total: simonItems.length,
        pending: simonPending.length,
        completed: simonCompleted.length,
        missing: simonPending.filter(i => i.isMissing).length,
        tests: simonPending.filter(i => i.type === "test_quiz" || i.type === "project").length,
        percentDone: simonItems.length ? Math.round((simonCompleted.length / simonItems.length) * 100) : 0,
        nextItems: simonPending.slice(0, 4)
      },
      josie: {
        name: josieKid?.shortName || "Josie",
        fullName: josieKid?.name || "Josie CairnsHall",
        grade: josieKid?.grade || "Grade 11",
        schoolId: josieKid?.schoolId || "edhs",
        schoolName: josieKid?.schoolName || "Erin District High School",
        schoolShortName: josieKid?.schoolShortName || "EDHS",
        total: josieItems.length,
        pending: josiePending.length,
        completed: josieCompleted.length,
        missing: josiePending.filter(i => i.isMissing).length,
        tests: josiePending.filter(i => i.type === "test_quiz" || i.type === "project").length,
        percentDone: josieItems.length ? Math.round((josieCompleted.length / josieItems.length) * 100) : 0,
        nextItems: josiePending.slice(0, 4)
      },
      missingItems,
      actionItems: actionRequired,
      urgentItems,
      examAndCulminating,
      academicCalendar: this.getAcademicCalendar(),
      archivedSemestersCount: this.getArchivedSemesters().length,
      lastSyncReport: this.getSyncReport(),
      next7Days: next7DaysItems,
      recentEmails: this.data.emails.slice(0, 5),
      lastSync: this.data.settings.gmail.lastSync || "Just now (Sample Mode)",
      syncStatus: this.data.settings.gmail.syncStatus
    };
  }

  // =========================================================================
  // ACADEMIC CALENDAR, EXAM COUNTDOWN & SEMESTER ROLLOVER API
  // =========================================================================
  getAcademicCalendar() {
    if (!this.data.academicCalendar) {
      this.data.academicCalendar = structuredClone(DEFAULT_ACADEMIC_CALENDAR);
    }
    return this.data.academicCalendar;
  }

  updateAcademicCalendar(updates = {}) {
    this.data.academicCalendar = {
      ...this.getAcademicCalendar(),
      ...updates
    };
    this.save();
    return this.data.academicCalendar;
  }

  getArchivedSemesters() {
    return this.data.archivedSemesters || [];
  }

  rolloverSemester({ nextSemester, nextStartDate, nextExamStart, nextExamEnd, clearCourses = true } = {}) {
    const cal = this.getAcademicCalendar();
    const currentLabel = `${cal.activeSemester} (${cal.schoolYear})`;

    const snapshot = {
      id: `sem-${Date.now()}`,
      label: currentLabel,
      schoolYear: cal.schoolYear,
      semester: cal.activeSemester,
      archivedAt: new Date().toISOString(),
      stats: {
        totalItems: this.data.items.length,
        completedItems: this.data.items.filter(i => i.status === "completed").length,
        simonItems: this.data.items.filter(i => i.childId === "simon").length,
        josieItems: this.data.items.filter(i => i.childId === "josie").length
      },
      kidsCourses: this.data.kids.map(k => ({
        kidId: k.id,
        kidName: k.shortName || k.name,
        schoolShortName: k.schoolShortName || "",
        courses: structuredClone(k.courses || [])
      })),
      items: structuredClone(this.data.items)
    };

    if (!Array.isArray(this.data.archivedSemesters)) {
      this.data.archivedSemesters = [];
    }
    this.data.archivedSemesters.unshift(snapshot);

    // Clear active items for the fresh semester (keep policies if desired? archive all cleanly)
    this.data.items = [];

    if (clearCourses) {
      for (const kid of this.data.kids) {
        kid.courses = [];
      }
    }

    const isMovingToSem2 = cal.activeSemester === "Semester 1";
    this.data.academicCalendar = {
      ...cal,
      activeSemester: nextSemester || (isMovingToSem2 ? "Semester 2" : "Semester 1"),
      semesterStart: nextStartDate || (isMovingToSem2 ? (cal.semester2Start || "2027-02-04") : new Date().toISOString().split("T")[0]),
      examStart: nextExamStart || (isMovingToSem2 ? "2027-06-21" : "2028-01-25"),
      examEnd: nextExamEnd || (isMovingToSem2 ? "2027-06-25" : "2028-01-31")
    };

    this.save();
    return {
      success: true,
      archived: snapshot,
      academicCalendar: this.data.academicCalendar
    };
  }

  // =========================================================================
  // SYNC INSPECTOR REPORT API
  // =========================================================================
  setSyncReport(report) {
    this.data.lastSyncReport = {
      ...report,
      timestamp: report.timestamp || new Date().toISOString()
    };
    this.save();
    return this.data.lastSyncReport;
  }

  getSyncReport() {
    return this.data.lastSyncReport || null;
  }

  // =========================================================================
  // COURSE & TEACHER EDITOR API
  // =========================================================================
  addKidCourse(kidId, { name, teacher, room, email, schoolId } = {}) {
    const kid = this.getKid(kidId);
    if (!kid || !name || !name.trim()) return null;

    if (!Array.isArray(kid.courses)) kid.courses = [];
    const targetSchoolId = schoolId || kid.schoolId || "wss";
    const school = this.getSchool(targetSchoolId);

    const newCourse = {
      name: name.trim(),
      teacher: (teacher || "").trim() || `${school?.shortName || "UGDSB"} Teacher`,
      room: (room || "").trim(),
      email: (email || "").trim() || school?.officeEmail || "",
      schoolId: targetSchoolId
    };
    kid.courses.push(newCourse);

    // Keep parser keywords updated with course code & teacher surname
    if (!Array.isArray(kid.keywords)) kid.keywords = [];
    const codeMatch = newCourse.name.toUpperCase().match(/\b([A-Z]{3}[1-4][WDUPOEM])\b/);
    if (codeMatch && !kid.keywords.includes(codeMatch[1])) {
      kid.keywords.push(codeMatch[1]);
    }
    if (teacher && teacher.trim().length > 2) {
      const surname = teacher.trim().split(/\s+/).pop();
      if (surname.length > 2 && !kid.keywords.includes(surname)) {
        kid.keywords.push(surname);
      }

      // Sync teacher to directory if not already present
      const exists = this.data.teachers.some(t =>
        t.studentId === kidId && t.name.toLowerCase() === teacher.trim().toLowerCase()
      );
      if (!exists) {
        this.addTeacher({
          name: teacher.trim(),
          role: `${newCourse.name} Teacher`,
          course: newCourse.name,
          section: codeMatch ? `${codeMatch[1]}_${school?.shortName || "UGDSB"}` : `${school?.shortName || "UGDSB"}_2627`,
          room: newCourse.room || school?.shortName || "Main Campus",
          email: newCourse.email || school?.officeEmail || "office@ugdsb.on.ca",
          studentId: kidId,
          schoolId: targetSchoolId,
          protocol: school?.phone ? `Attendance Line (${school.shortName}): ${school.phone} ${school.attendanceExt || ""}.` : ""
        });
      }
    }

    this.save();
    return kid;
  }

  removeKidCourse(kidId, courseIndex) {
    const kid = this.getKid(kidId);
    if (!kid || !Array.isArray(kid.courses)) return null;
    const idx = parseInt(courseIndex, 10);
    if (isNaN(idx) || idx < 0 || idx >= kid.courses.length) return null;
    kid.courses.splice(idx, 1);
    this.save();
    return kid;
  }

  addTeacher({ name, role, course, section, room, email, studentId, schoolId, protocol } = {}) {
    if (!name || !name.trim()) return null;
    const kid = studentId && studentId !== "both" ? this.getKid(studentId) : null;
    const targetSchoolId = schoolId || kid?.schoolId || "wss";
    const school = this.getSchool(targetSchoolId);

    const newTeacher = {
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: name.trim(),
      role: (role || "").trim() || `${course || "Subject"} Teacher`,
      course: (course || "").trim() || "General",
      section: (section || "").trim() || `${school?.shortName || "UGDSB"}_2627`,
      room: (room || "").trim() || school?.shortName || "Main Campus",
      email: (email || "").trim() || school?.officeEmail || "office@ugdsb.on.ca",
      studentId: studentId || "simon",
      schoolId: targetSchoolId,
      schoolShortName: school?.shortName || targetSchoolId.toUpperCase(),
      protocol: (protocol || "").trim()
    };

    if (!Array.isArray(this.data.teachers)) this.data.teachers = [];
    this.data.teachers.push(newTeacher);
    this.save();
    return newTeacher;
  }

  deleteTeacher(teacherId) {
    if (!Array.isArray(this.data.teachers)) return false;
    const before = this.data.teachers.length;
    this.data.teachers = this.data.teachers.filter(t => t.id !== teacherId);
    if (this.data.teachers.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  // =========================================================================
  // SETTINGS API (Encrypted Gmail App Password at Rest)
  // =========================================================================
  getDecryptedGmailPassword() {
    const raw = this.data.settings?.gmail?.appPassword || "";
    return decryptSecret(raw);
  }

  getSettings() {
    const rawPass = this.data.settings?.gmail?.appPassword || "";
    return {
      ...this.data.settings,
      gmail: {
        ...this.data.settings.gmail,
        appPassword: rawPass ? "••••••••••••••••" : "",
        hasPassword: Boolean(rawPass),
        passwordEncrypted: isEncryptedSecret(rawPass)
      }
    };
  }

  updateSettings(updates) {
    if (updates.gmail) {
      const incomingGmail = { ...updates.gmail };
      if (incomingGmail.appPassword && incomingGmail.appPassword.includes("•••")) {
        delete incomingGmail.appPassword;
      } else if (incomingGmail.appPassword && incomingGmail.appPassword.trim() !== "") {
        incomingGmail.appPassword = encryptSecret(incomingGmail.appPassword.trim());
      }
      this.data.settings.gmail = {
        ...this.data.settings.gmail,
        ...incomingGmail
      };
    }
    if (updates.display) {
      this.data.settings.display = {
        ...this.data.settings.display,
        ...updates.display
      };
    }
    this.save();
    return this.getSettings();
  }
}
