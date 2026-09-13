import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StorageService } from "./storage.js";
import { EmailService } from "./emailService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "../public")));

const storage = new StorageService();
const emailService = new EmailService(storage);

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

// 3. Items / Assignments endpoints
app.get("/api/items", (req, res) => {
  try {
    const { childId, type, status, search, actionRequired } = req.query;
    const filters = {
      childId,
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
      "PRODID:-//Upper Grand District School Board//EDHS Academic Hub//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:EDHS Deadlines - Simon & Josie",
      "X-WR-TIMEZONE:America/Toronto"
    ];

    for (const item of items) {
      const dueDate = item.dueDate ? new Date(item.dueDate) : new Date(now.getTime() + 86400000 * 2);
      const startDate = new Date(dueDate.getTime() - 3600000); // 1 hour before due
      const childTag = item.childName ? `[${item.childName}] ` : "";
      const location = item.room || (item.childId === "simon" ? "Salle 254, EDHS" : "Room 223, EDHS");
      const summary = `${childTag}${item.title} (${item.course || "EDHS"})`;
      const description = `Teacher: ${item.teacher || "EDHS Faculty"}\\nType: ${item.type || "Academic"}\\nDetails: ${(item.description || "").replace(/\r?\n/g, " ").replace(/[,;]/g, "\\$&")}`;

      ics.push(
        "BEGIN:VEVENT",
        `UID:${item.id || Math.random().toString(36).substring(2)}@edhs.hub`,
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
    res.setHeader("Content-Disposition", 'attachment; filename="edhs_academic_calendar.ics"');
    res.send(icsContent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. EDHS Teacher Directory & Absence Protocols
app.get("/api/teachers", (req, res) => {
  res.json([
    {
      id: "valade",
      name: "Mrs. Lily Valade",
      role: "Functions Teacher & Cross-Country Coach",
      course: "Grade 11 Functions (MCR3U)",
      section: "MCR3U_A_EDHS_2627",
      room: "Room 106",
      email: "lily.valade@ugdsb.on.ca",
      studentId: "josie",
      protocol: "Strict test excuse policy: Parents must email Mrs. Valade directly to excuse student if unexpectedly absent on test day."
    },
    {
      id: "millen",
      name: "Ms. Megan Millen",
      role: "Science / Chemistry Teacher",
      course: "Grade 11 Chemistry (SCH3U)",
      section: "SCH3U_B_EDHS_2627",
      room: "Room 223 (Chemistry Lab)",
      email: "megan.millen@ugdsb.on.ca",
      studentId: "josie",
      protocol: "Mandatory Safety Passport: Complete on BrightSpace (code SCH3U-b-2627Sem1-SSP) and return signed safety sheet before lab work."
    },
    {
      id: "ovington",
      name: "Ms. Laura Ovington",
      role: "French Immersion Teacher & AOC Lead",
      course: "Grade 11 French Immersion (FIF3U)",
      section: "FIF3U_A_EDHS_2627",
      room: "Room 108",
      email: "laura.ovington@ugdsb.on.ca",
      studentId: "josie",
      protocol: "Alliance of Colour (AOC) meetings Thursdays at lunch in Room 108."
    },
    {
      id: "sukhdeo",
      name: "Mlle Ashley Sukhdeo",
      role: "Canadian Geography Teacher",
      course: "Grade 9 Canadian Geography (CGC1W)",
      section: "CGC1W_FB_EDHS_2627",
      room: "Salle 254",
      email: "ashley.sukhdeo@ugdsb.on.ca",
      studentId: "simon",
      protocol: "Period 2 (10h25 - 11h40). Required materials: pens, pencils, eraser, binder paper."
    },
    {
      id: "filion",
      name: "Mr. Marc Filion",
      role: "Exploring Technologies Teacher",
      course: "Grade 9 Exploring Technologies (TGJ1O)",
      section: "TGJ1O_FA_EDHS_2627",
      room: "Tech Wing / Rm 112",
      email: "marc.filion@ugdsb.on.ca",
      studentId: "simon",
      protocol: "Adheres to Center for Humane Technology ethics and shop safety standards."
    }
  ]);
});

// Fallback to SPA index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🎓 Oakridge Family High School Dashboard Running`);
  console.log(`👨‍👩‍👧‍👦 Simon (Grade 9) & Josie (Grade 11)`);
  console.log(`🌐 Dashboard URL: http://localhost:${PORT}`);
  console.log(`=======================================================`);
});
