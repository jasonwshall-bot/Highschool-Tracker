import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StorageService } from "./storage.js";
import { EmailService } from "./emailService.js";
import { StwdstsService } from "./stwdstsService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "../public")));

const storage = new StorageService();
const emailService = new EmailService(storage);
const stwdstsService = new StwdstsService();

// Start background poller
emailService.startPolling();

// API Routes

// 1. Overview dashboard data
app.get("/api/overview", (req, res) => {
  try {
    const overview = storage.getOverview();
    res.json(overview);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Kids endpoints
app.get("/api/kids", (req, res) => {
  res.json(storage.getKids());
});

app.put("/api/kids/:id", (req, res) => {
  const updated = storage.updateKid(req.params.id, req.body);
  if (updated) {
    res.json(updated);
  } else {
    res.status(404).json({ error: "Kid not found" });
  }
});

app.post("/api/kids/:id/photo", (req, res) => {
  try {
    const { id } = req.params;
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: "Image data required" });
    }

    const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    const mime = matches ? matches[1] : "image/png";
    const ext = mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : (mime.includes("webp") ? "webp" : "png");
    const buffer = matches ? Buffer.from(matches[2], "base64") : Buffer.from(image, "base64");

    const uploadsDir = path.join(__dirname, "../public/uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filename = `${id}_photo.${ext}`;
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, buffer);

    const photoUrl = `/uploads/${filename}?v=${Date.now()}`;
    const updated = storage.updateKid(id, { photoUrl });
    res.json({ success: true, kid: updated, photoUrl });
  } catch (err) {
    console.error("Photo upload error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 2b. Schools endpoints (Multi-School Management)
app.get("/api/schools", (req, res) => {
  res.json(storage.getSchools());
});

app.post("/api/schools", (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "School name is required" });
    }
    const created = storage.addSchool(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/schools/:id", (req, res) => {
  const updated = storage.updateSchool(req.params.id, req.body);
  if (updated) {
    res.json(updated);
  } else {
    res.status(404).json({ error: "School not found" });
  }
});

app.delete("/api/schools/:id", (req, res) => {
  const deleted = storage.deleteSchool(req.params.id);
  if (deleted) {
    res.json({ success: true, id: req.params.id });
  } else {
    res.status(400).json({ error: "Cannot delete school (not found or last remaining school)" });
  }
});

// 3. Items / Assignments endpoints
app.get("/api/items", (req, res) => {
  try {
    const { childId, schoolId, type, status, search, actionRequired } = req.query;
    const filters = {
      childId,
      schoolId,
      type,
      status,
      search,
      actionRequired: actionRequired !== undefined ? actionRequired === "true" : undefined
    };
    const items = storage.getItems(filters);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/items", (req, res) => {
  try {
    const newItem = storage.createItem(req.body);
    res.status(201).json(newItem);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/items/:id", (req, res) => {
  const updated = storage.updateItem(req.params.id, req.body);
  if (updated) {
    res.json(updated);
  } else {
    res.status(404).json({ error: "Item not found" });
  }
});

app.patch("/api/items/:id/toggle", (req, res) => {
  const toggled = storage.toggleItemStatus(req.params.id);
  if (toggled) {
    res.json(toggled);
  } else {
    res.status(404).json({ error: "Item not found" });
  }
});

app.delete("/api/items/:id", (req, res) => {
  const success = storage.deleteItem(req.params.id);
  if (success) {
    res.json({ success: true, id: req.params.id });
  } else {
    res.status(404).json({ error: "Item not found" });
  }
});

// 4. Email logs and manual ingestion tester
app.get("/api/emails", (req, res) => {
  res.json(storage.getEmails());
});

app.post("/api/emails/ingest", (req, res) => {
  try {
    const { subject, body, sender, recipient, date } = req.body;
    if (!subject && !body) {
      return res.status(400).json({ error: "Email subject or body is required" });
    }
    const result = emailService.ingestCustomEmail({ subject, body, sender, recipient, date });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Gmail sync trigger
app.post("/api/sync", async (req, res) => {
  try {
    const result = await emailService.syncInbox();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Settings
app.get("/api/settings", (req, res) => {
  res.json(storage.getSettings());
});

app.post("/api/settings", (req, res) => {
  try {
    const updated = storage.updateSettings(req.body);
    // Restart poller if interval changed
    emailService.startPolling();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Reset sample data or Clear test data
app.post("/api/reset-sample", (req, res) => {
  const result = storage.resetToSample();
  res.json(result);
});

app.post("/api/clear-test-data", (req, res) => {
  const result = storage.clearTestData();
  res.json(result);
});

// 8. Calendar .ics Export
app.get("/api/calendar/export.ics", (req, res) => {
  try {
    const items = storage.getItems().filter(i => i.status === "pending" || !i.status);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const formatIcsDate = (d) => {
      const dt = new Date(d);
      return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}${pad(dt.getUTCSeconds())}Z`;
    };
    const nowStr = formatIcsDate(now);

    let ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Upper Grand District School Board//Family Academic Hub//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:UGDSB Deadlines - Simon (WSS) & Josie (EDHS)",
      "X-WR-TIMEZONE:America/Toronto"
    ];

    for (const item of items) {
      const dueDate = item.dueDate ? new Date(item.dueDate) : new Date(now.getTime() + 86400000 * 2);
      const startDate = new Date(dueDate.getTime() - 3600000); // 1 hour before due
      const schoolTag = item.schoolShortName ? `[${item.schoolShortName}] ` : "";
      const childTag = item.childName ? `[${item.childName}] ` : "";
      const location = item.room
        ? `${item.room}${item.schoolShortName && !item.room.includes(item.schoolShortName) ? `, ${item.schoolShortName}` : ""}`
        : (item.schoolName || "UGDSB Secondary School");
      const summary = `${childTag}${schoolTag}${item.title} (${item.course || item.schoolShortName || "UGDSB"})`;
      const description = `School: ${item.schoolName || "UGDSB"}\\nTeacher: ${item.teacher || "School Faculty"}\\nType: ${item.type || "Academic"}\\nDetails: ${(item.description || "").replace(/\r?\n/g, " ").replace(/[,;]/g, "\\$&")}`;

      ics.push(
        "BEGIN:VEVENT",
        `UID:${item.id || Math.random().toString(36).substring(2)}@ugdsb.familyhub`,
        `DTSTAMP:${nowStr}`,
        `DTSTART:${formatIcsDate(startDate)}`,
        `DTEND:${formatIcsDate(dueDate)}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${description}`,
        `LOCATION:${location}`,
        "STATUS:CONFIRMED",
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:Reminder: ${summary} due tomorrow!`,
        "END:VALARM",
        "END:VEVENT"
      );
    }

    ics.push("END:VCALENDAR");
    const icsContent = ics.join("\r\n");

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="family_highschool_calendar.ics"');
    res.send(icsContent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Multi-School Teacher Directory & Absence Protocols (Dynamic + Auto-Discovered)
app.get("/api/teachers", (req, res) => {
  const { studentId, schoolId } = req.query;
  res.json(storage.getTeachers({ studentId, schoolId }));
});

app.post("/api/teachers", (req, res) => {
  try {
    const created = storage.addTeacher(req.body);
    if (!created) return res.status(400).json({ error: "Teacher name is required" });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/teachers/:id", (req, res) => {
  const ok = storage.deleteTeacher(req.params.id);
  if (ok) res.json({ success: true, id: req.params.id });
  else res.status(404).json({ error: "Teacher not found" });
});

// 10. Course Editor for Student Profiles
app.post("/api/kids/:id/courses", (req, res) => {
  try {
    const updated = storage.addKidCourse(req.params.id, req.body);
    if (!updated) return res.status(400).json({ error: "Student not found or course name missing" });
    res.status(201).json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/kids/:id/courses/:index", (req, res) => {
  const updated = storage.removeKidCourse(req.params.id, req.params.index);
  if (updated) res.json(updated);
  else res.status(404).json({ error: "Student or course not found" });
});

// 11. STWDSTS Snow Day & Bus Delay Monitor (Division 4 WSS & Division 2 EDHS)
app.get("/api/stwdsts", async (req, res) => {
  try {
    const force = req.query.refresh === "true";
    const status = await stwdstsService.getStatus(force);
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Academic Calendar, Exam Countdown & Semester Rollover / Archive
app.get("/api/semesters", (req, res) => {
  res.json({
    academicCalendar: storage.getAcademicCalendar(),
    archivedSemesters: storage.getArchivedSemesters()
  });
});

app.put("/api/semesters/calendar", (req, res) => {
  try {
    const updated = storage.updateAcademicCalendar(req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/api/semesters/rollover", (req, res) => {
  try {
    const result = storage.rolloverSemester(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 13. Gmail Sync Inspector Report
app.get("/api/sync/report", (req, res) => {
  res.json(storage.getSyncReport() || { empty: true });
});

// Fallback to SPA index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🎓 UGDSB Multi-School Family Academic Hub Running`);
  console.log(`⚡ Simon (Grade 9 • Westside Secondary School - WSS)`);
  console.log(`🛡️ Josie (Grade 11 • Erin District High School - EDHS)`);
  console.log(`🌐 Dashboard URL: http://localhost:${PORT}`);
  console.log(`=======================================================`);
});
