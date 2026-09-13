import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initialKids, sampleEmails, generateInitialItems } from "./sampleData.js";
import { SchoolEmailParser } from "./parserService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "../data/store.json");

export class StorageService {
  constructor() {
    this.data = {
      kids: [],
      items: [],
      emails: [],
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
        // Ensure defaults if any property is missing
        if (!this.data.kids || this.data.kids.length === 0) this.data.kids = initialKids;
        if (!this.data.items || this.data.items.length === 0) this.data.items = generateInitialItems();
        if (!this.data.emails || this.data.emails.length === 0) this.data.emails = sampleEmails;
        // Automatically enforce August 1, 2026 date cutoff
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

  refreshItemDescriptionsFromEmails() {
    if (!this.data.emails || this.data.emails.length === 0 || !this.data.items) return;
    try {
      const parser = new SchoolEmailParser(this.data.kids || []);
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
    this.data.kids = initialKids;
    this.data.items = generateInitialItems();
    this.data.emails = sampleEmails;
    this.save();
  }

  prunePreAugust2026() {
    const CUTOFF_DATE = new Date("2026-08-01T00:00:00.000Z");

    // Filter emails
    const emailsBefore = this.data.emails.length;
    this.data.emails = this.data.emails.filter(email => {
      const d = new Date(email.date);
      return !isNaN(d.getTime()) && d >= CUTOFF_DATE;
    });

    // Valid email IDs after pruning
    const validEmailIds = new Set(this.data.emails.map(e => e.id));

    // Filter items:
    // Remove if item belongs to a pruned email OR has dueDate before August 1, 2026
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

    this.save();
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
      const isFrenchCourse = (item.course && (item.course.includes("FIF3U") || item.course.includes("CGC1W") || item.course.toLowerCase().includes("french") || item.course.toLowerCase().includes("géographie")));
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
    this.seedInitial();
    return { success: true, message: "Reset to rich sample data successfully." };
  }

  clearTestData() {
    const simonPhoto = this.getKid("simon")?.photoUrl || null;
    const josiePhoto = this.getKid("josie")?.photoUrl || null;

    this.data.items = [];
    this.data.emails = [];
    this.data.kids = [
      {
        id: "simon",
        name: "Simon CairnsHall",
        grade: "Grade 9 (Freshman)",
        avatar: "🎒",
        photoUrl: simonPhoto,
        color: "#3b82f6",
        courses: [
          { name: "Canadian Geography (CGC1W)", teacher: "Mlle Ashley Sukhdeo" },
          { name: "Exploring Technologies (TGJ1O)", teacher: "Marc Filion" }
        ],
        keywords: ["Simon", "Simon CairnsHall", "CGC1W", "TGJ1O", "Sukhdeo", "Filion"]
      },
      {
        id: "josie",
        name: "Josie CairnsHall",
        grade: "Grade 11 (Junior)",
        avatar: "🔬",
        photoUrl: josiePhoto,
        color: "#8b5cf6",
        courses: [
          { name: "Grade 11 Functions (MCR3U)", teacher: "Lily Valade" },
          { name: "Grade 11 Chemistry (SCH3U)", teacher: "Megan Millen" },
          { name: "Grade 11 French Immersion (FIF3U)", teacher: "Laura Ovington" }
        ],
        keywords: ["Josie", "Josie CairnsHall", "MCR3U", "SCH3U", "FIF3U", "Valade", "Millen", "Ovington"]
      }
    ];
    this.save();
    return { success: true, message: "All test data cleared. Ready for live email sync." };
  }

  // Kids API
  getKids() {
    return this.data.kids;
  }

  getKid(id) {
    return this.data.kids.find(k => k.id === id);
  }

  updateKid(id, updates) {
    const kidIndex = this.data.kids.findIndex(k => k.id === id);
    if (kidIndex !== -1) {
      this.data.kids[kidIndex] = { ...this.data.kids[kidIndex], ...updates };
      this.save();
      return this.data.kids[kidIndex];
    }
    return null;
  }

  // Items API
  getItems(filters = {}) {
    let result = [...this.data.items];

    if (filters.childId && filters.childId !== "all") {
      result = result.filter(item => item.childId === filters.childId || (filters.includeBoth && item.childId === "both"));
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
        item.title.toLowerCase().includes(q) ||
        item.course.toLowerCase().includes(q) ||
        item.teacher.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    }

    // Sort: urgent first, then by dueDate ascending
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
    const newItem = {
      id: item.id || `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      childId: item.childId || "both",
      childName: item.childName || "Family / Both",
      childGrade: item.childGrade || "High School",
      title: item.title || "Untitled Assignment",
      course: item.course || "General",
      teacher: item.teacher || "Staff",
      type: item.type || "homework",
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

  // Emails API
  getEmails() {
    return [...this.data.emails].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  addEmail(email, extractedItems = []) {
    // Check if this email was already added
    const existing = this.data.emails.find(e => 
      e.subject === email.subject && 
      (e.date === email.date || Math.abs(new Date(e.date).getTime() - new Date(email.date).getTime()) < 60000)
    );
    if (existing) {
      return { email: existing, itemsAdded: [] };
    }

    const newEmail = {
      id: email.id || `em-${Date.now()}`,
      sender: email.sender,
      subject: email.subject,
      date: email.date || new Date().toISOString(),
      recipient: email.recipient || "parents@gmail.com",
      body: email.body,
      extractedCount: extractedItems.length
    };
    this.data.emails.unshift(newEmail);

    for (const itm of extractedItems) {
      itm.sourceEmailId = newEmail.id;
      itm.sourceEmailSubject = newEmail.subject;
      this.createItem(itm);
    }

    this.save();
    return { email: newEmail, itemsAdded: extractedItems };
  }

  // Overview / Stats Dashboard
  getOverview() {
    const all = this.data.items;
    const now = new Date();

    const pending = all.filter(i => i.status === "pending");
    const completed = all.filter(i => i.status === "completed");

    const simonItems = all.filter(i => i.childId === "simon");
    const josieItems = all.filter(i => i.childId === "josie");
    const bothItems = all.filter(i => i.childId === "both");

    const simonPending = simonItems.filter(i => i.status === "pending");
    const simonCompleted = simonItems.filter(i => i.status === "completed");

    const josiePending = josieItems.filter(i => i.status === "pending");
    const josieCompleted = josieItems.filter(i => i.status === "completed");

    const actionRequired = pending.filter(i => i.actionRequired || i.type === "action_required");
    const missingItems = pending.filter(i => i.isMissing || i.type === "missing_work");
    const urgentItems = pending.filter(i => i.urgency === "urgent" || i.urgency === "critical");
    const testsAndExams = pending.filter(i => i.type === "test_quiz");
    const projects = pending.filter(i => i.type === "project");

    // Next 7 days agenda
    const next7DaysEnd = new Date();
    next7DaysEnd.setDate(next7DaysEnd.getDate() + 7);
    const next7DaysItems = pending.filter(i => {
      const d = new Date(i.dueDate);
      return d <= next7DaysEnd;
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
      simon: {
        name: "Simon",
        grade: "Grade 9",
        total: simonItems.length,
        pending: simonPending.length,
        completed: simonCompleted.length,
        missing: simonPending.filter(i => i.isMissing).length,
        percentDone: simonItems.length ? Math.round((simonCompleted.length / simonItems.length) * 100) : 0,
        nextItems: simonPending.slice(0, 4)
      },
      josie: {
        name: "Josie",
        grade: "Grade 11",
        total: josieItems.length,
        pending: josiePending.length,
        completed: josieCompleted.length,
        missing: josiePending.filter(i => i.isMissing).length,
        percentDone: josieItems.length ? Math.round((josieCompleted.length / josieItems.length) * 100) : 0,
        nextItems: josiePending.slice(0, 4)
      },
      missingItems: missingItems,
      actionItems: actionRequired,
      urgentItems: urgentItems,
      next7Days: next7DaysItems,
      recentEmails: this.data.emails.slice(0, 5),
      lastSync: this.data.settings.gmail.lastSync || "Just now (Sample Mode)",
      syncStatus: this.data.settings.gmail.syncStatus
    };
  }

  // Settings
  getSettings() {
    return {
      ...this.data.settings,
      gmail: {
        ...this.data.settings.gmail,
        // Mask password for security
        appPassword: this.data.settings.gmail.appPassword ? "••••••••••••••••" : ""
      }
    };
  }

  updateSettings(updates) {
    if (updates.gmail) {
      // If password wasn't modified with mask, preserve existing
      if (updates.gmail.appPassword && updates.gmail.appPassword.includes("•••")) {
        delete updates.gmail.appPassword;
      }
      this.data.settings.gmail = {
        ...this.data.settings.gmail,
        ...updates.gmail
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
