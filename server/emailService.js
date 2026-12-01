import tls from "node:tls";
import { SchoolEmailParser } from "./parserService.js";

// Decode RFC 2047 MIME encoded-word headers (=?UTF-8?B?...?= and =?UTF-8?Q?...?=)
function decodeMimeHeader(str = "") {
  if (!str) return "";
  // Unfold folded headers
  const unfolded = str.replace(/\r?\n[ \t]+/g, " ");
  return unfolded.replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, charset, encoding, text) => {
    try {
      if (encoding.toUpperCase() === "B") {
        return Buffer.from(text, "base64").toString("utf8");
      }
      // Q-encoding
      const qDecoded = text
        .replace(/_/g, " ")
        .replace(/=([0-9A-Fa-f]{2})/g, (__, hex) => String.fromCharCode(parseInt(hex, 16)));
      return Buffer.from(qDecoded, "latin1").toString("utf8");
    } catch {
      return text;
    }
  });
}

// Decode quoted-printable transfer encoding
function decodeQuotedPrintable(str = "") {
  const softUnwrapped = str.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < softUnwrapped.length; i++) {
    if (softUnwrapped[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(softUnwrapped.slice(i + 1, i + 3))) {
      bytes.push(parseInt(softUnwrapped.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const code = softUnwrapped.charCodeAt(i);
      if (code < 128) {
        bytes.push(code);
      } else {
        for (const b of Buffer.from(softUnwrapped[i], "utf8")) bytes.push(b);
      }
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

function stripHtmlToText(html = "") {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li|h[1-6]|section)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Decode a single MIME part based on Content-Transfer-Encoding
function decodeMimePart(partHeaders = "", partBody = "") {
  const encMatch = partHeaders.match(/Content-Transfer-Encoding:\s*([^\r\n;]+)/i);
  const enc = encMatch ? encMatch[1].trim().toLowerCase() : "7bit";

  if (enc === "base64") {
    try {
      const clean = partBody.replace(/[\r\n\s]/g, "");
      return Buffer.from(clean, "base64").toString("utf8");
    } catch {
      return partBody;
    }
  }
  if (enc === "quoted-printable") {
    return decodeQuotedPrintable(partBody);
  }
  return partBody;
}

// Extract readable plain-text body from raw IMAP FETCH payload (supports multipart, base64, quoted-printable, HTML)
function extractEmailBody(raw = "") {
  // Isolate BODY[TEXT] portion if present
  let textSection = raw;
  const bodyTextMarker = raw.match(/BODY\[TEXT\]\s*\{\d+\}\r?\n([\s\S]*)/i);
  if (bodyTextMarker) {
    textSection = bodyTextMarker[1];
  } else {
    const parts = raw.split(/\r?\n\r?\n/);
    if (parts.length > 1) textSection = parts.slice(1).join("\n\n");
  }

  // Strip trailing IMAP closing paren
  textSection = textSection.replace(/\r?\n\)\r?\n?$/, "").trim();

  // Check for MIME parts with Content-Type headers inside textSection
  const mimePartRegex = /Content-Type:\s*(text\/(?:plain|html))[^\r\n]*(?:\r?\n[^\r\n]+)*\r?\n\r?\n([\s\S]*?)(?=\r?\n--[A-Za-z0-9'()+_,\-./:=?]+|$)/gi;
  let plainCandidate = "";
  let htmlCandidate = "";
  let m;

  while ((m = mimePartRegex.exec(textSection)) !== null) {
    const contentType = m[1].toLowerCase();
    const fullHeaderBlock = m[0].split(/\r?\n\r?\n/)[0];
    const decoded = decodeMimePart(fullHeaderBlock, m[2]).trim();
    if (!decoded) continue;

    if (contentType === "text/plain" && decoded.length > plainCandidate.length) {
      plainCandidate = decoded;
    } else if (contentType === "text/html" && decoded.length > htmlCandidate.length) {
      htmlCandidate = decoded;
    }
  }

  if (plainCandidate && plainCandidate.length > 15) {
    return plainCandidate;
  }
  if (htmlCandidate && htmlCandidate.length > 15) {
    return stripHtmlToText(htmlCandidate);
  }

  // Single-part base64 check
  const pureB64 = textSection.replace(/[\r\n\s]/g, "");
  if (/^[A-Za-z0-9+/=]{60,}$/.test(pureB64)) {
    try {
      const decoded = Buffer.from(pureB64, "base64").toString("utf8");
      if (decoded && decoded.length > 20) {
        return /<html|<body|<div/i.test(decoded) ? stripHtmlToText(decoded) : decoded;
      }
    } catch {}
  }

  // Single-part quoted-printable check
  if (/=[0-9A-F]{2}|=\r?\n/.test(textSection)) {
    const qp = decodeQuotedPrintable(textSection);
    return /<html|<body|<div/i.test(qp) ? stripHtmlToText(qp) : qp;
  }

  return /<html|<body|<div/i.test(textSection) ? stripHtmlToText(textSection) : textSection;
}

// Build nested binary IMAP OR query (RFC 3501 requires OR to take exactly 2 operands)
function buildImapOr(clauses = []) {
  const valid = clauses.filter(Boolean);
  if (valid.length === 0) return "ALL";
  if (valid.length === 1) return valid[0];
  let expr = valid[valid.length - 1];
  for (let i = valid.length - 2; i >= 0; i--) {
    expr = `OR (${valid[i]}) (${expr})`;
  }
  return expr;
}

export class EmailService {
  constructor(storage) {
    this.storage = storage;
    this.parser = new SchoolEmailParser(storage.getKids(), storage.getSchools());
    this.pollTimer = null;
    this.isPolling = false;
  }

  startPolling() {
    this.stopPolling();
    const settings = this.storage.data.settings.gmail;
    const intervalMs = (settings.pollIntervalMinutes || 15) * 60 * 1000;

    console.log(`[EmailService] Polling runner started (interval: ${settings.pollIntervalMinutes || 15}m)`);
    this.pollTimer = setInterval(() => {
      this.syncInbox().catch(err => console.error("[EmailService] Background sync error:", err));
    }, intervalMs);
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  // Check if an email is genuinely school/academic related (guards against unrelated marketing emails)
  isRelevantSchoolEmail(subject = "", body = "", sender = "") {
    const senderLower = sender.toLowerCase();
    const subjectLower = subject.toLowerCase();
    const combinedLower = `${subject} ${sender} ${body.slice(0, 1500)}`.toLowerCase();

    // Always allow trusted school/board/classroom domains & services
    const trustedSenders = [
      "classroom.google.com",
      "ugdsb.on.ca",
      "ugdsb.ca",
      "ugcloud.ca",
      "schoolmessenger",
      "brightspace",
      "elearningontario",
      "schoolcashonline",
      "edhs",
      "westside"
    ];
    if (trustedSenders.some(s => senderLower.includes(s))) return true;

    // Always allow Google Classroom guardian summaries
    if (/(?:weekly|daily|guardian)\s+summary\s+for\s+(?:simon|josie)/i.test(subjectLower)) return true;

    // Check configured school email patterns
    const schools = this.storage.getSchools();
    for (const sch of schools) {
      for (const pat of (sch.emailPatterns || [])) {
        const p = pat.toLowerCase().trim();
        if (p.length >= 4 && combinedLower.includes(p)) return true;
        if (p.length > 0 && p.length < 4) {
          const re = new RegExp(`(?:^|[^a-z0-9])${p}(?:$|[^a-z0-9])`, "i");
          if (re.test(subjectLower)) return true;
        }
      }
    }

    // If Simon or Josie is mentioned AND there's at least one school/academic signal
    const mentionsKid = /\b(simon|josie)\b/i.test(combinedLower);
    const hasAcademicSignal = /\b(school|teacher|class|course|grade 9|grade 11|assignment|homework|quiz|test|exam|guidance|principal|attendance|report card|google classroom|brightspace|ugdsb)\b/i.test(combinedLower);
    return mentionsKid && hasAcademicSignal;
  }

  // Live IMAP connection test or sync
  async syncInbox() {
    if (this.isPolling) {
      return { status: "already_running", message: "Sync already in progress" };
    }

    this.isPolling = true;
    const gmailSettings = this.storage.data.settings.gmail;

    try {
      const decryptedPassword = this.storage.getDecryptedGmailPassword();
      if (!gmailSettings.enabled || !gmailSettings.user || !decryptedPassword) {
        const lastSyncTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        this.storage.data.settings.gmail.lastSync = `Today at ${lastSyncTime} (Sample Mode)`;
        this.storage.data.settings.gmail.syncStatus = "Sample Mode Active (Ready for Gmail App Password)";
        this.storage.setSyncReport({
          mode: "sample",
          success: true,
          fetchedCount: this.storage.data.emails.length,
          newItemsCount: 0,
          skippedCount: 0,
          bySchool: this.storage.data.emails.reduce((acc, e) => {
            const k = e.schoolShortName || "UGDSB";
            acc[k] = (acc[k] || 0) + 1;
            return acc;
          }, {}),
          byStudent: this.storage.data.emails.reduce((acc, e) => {
            const k = e.childId || "both";
            acc[k] = (acc[k] || 0) + 1;
            return acc;
          }, { simon: 0, josie: 0, both: 0 }),
          emailLog: this.storage.data.emails.slice(0, 15).map(e => ({
            subject: e.subject,
            sender: e.sender,
            date: e.date,
            status: "matched",
            childId: e.childId || "both",
            schoolShortName: e.schoolShortName || "UGDSB",
            itemsCount: e.extractedCount ?? 0,
            reason: "Sample mode"
          }))
        });
        this.storage.save();
        this.isPolling = false;
        return {
          success: true,
          mode: "sample",
          message: "Sample mode active. To monitor real Gmail, enter your Gmail address and 16-letter App Password in Settings.",
          newEmailsCount: 0
        };
      }

      const host = gmailSettings.host || "imap.gmail.com";
      const port = gmailSettings.port || 993;

      console.log(`[EmailService] Connecting to ${host}:${port} for ${gmailSettings.user} (Multi-School WSS & EDHS sync)...`);

      const result = await this.fetchRecentEmailsIMAP({ ...gmailSettings, appPassword: decryptedPassword });
      const lastSyncTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      this.storage.data.settings.gmail.lastSync = `Today at ${lastSyncTime}`;

      const schoolBreakdown = Object.entries(result.bySchool || {})
        .filter(([, count]) => count > 0)
        .map(([k, count]) => `${count} ${k.toUpperCase()}`)
        .join(", ");
      const breakdownSuffix = schoolBreakdown ? ` [${schoolBreakdown}]` : "";

      this.storage.data.settings.gmail.syncStatus =
        `Connected (${result.fetchedCount} school emails scanned${breakdownSuffix}, ${result.newItemsCount} new items)`;
      this.storage.setSyncReport({
        mode: "live",
        success: true,
        fetchedCount: result.fetchedCount,
        newItemsCount: result.newItemsCount,
        skippedCount: result.skippedCount || 0,
        bySchool: result.bySchool || {},
        byStudent: result.byStudent || { simon: 0, josie: 0, both: 0 },
        searchSummary: result.searchSummary || [],
        emailLog: result.emailLog || []
      });
      this.storage.save();
      this.isPolling = false;

      return {
        success: true,
        mode: "live",
        message: `Synced ${result.fetchedCount} school emails${breakdownSuffix} — added ${result.newItemsCount} new item(s).`,
        ...result
      };
    } catch (err) {
      console.error("[EmailService] Sync failed:", err.message);
      this.storage.data.settings.gmail.syncStatus = `Sync Error: ${err.message}`;
      this.storage.setSyncReport({
        mode: "live",
        success: false,
        error: err.message,
        fetchedCount: 0,
        newItemsCount: 0,
        skippedCount: 0,
        bySchool: {},
        byStudent: { simon: 0, josie: 0, both: 0 },
        emailLog: []
      });
      this.storage.save();
      this.isPolling = false;
      return {
        success: false,
        error: err.message,
        suggestion: "Verify that 2-Step Verification is enabled on your Google Account and that you are using a 16-letter Gmail App Password (not your standard Google account password)."
      };
    }
  }

  // Lightweight native TLS IMAP client with dedicated multi-school & Simon/WSS search passes
  fetchRecentEmailsIMAP(settings) {
    return new Promise((resolve, reject) => {
      const socket = tls.connect({
        host: settings.host || "imap.gmail.com",
        port: settings.port || 993,
        rejectUnauthorized: false
      });

      let buffer = "";
      let tagCount = 0;
      let currentTag = "";
      let state = "CONNECTING";
      let settled = false;

      const fetchedEmails = [];
      const emailLog = [];
      const searchSummary = [];
      const collectedIds = new Set();
      let skippedCount = 0;

      // Build multi-pass IMAP SEARCH queries (all scoped to current school year SINCE 01-Aug-2026)
      const searchPasses = [
        {
          name: "classroom",
          limit: 10,
          query: `SEARCH SINCE 01-Aug-2026 ${buildImapOr([
            'FROM "classroom.google.com"',
            'SUBJECT "Weekly summary"',
            'SUBJECT "Daily summary"'
          ])}`
        },
        {
          name: "simon_westside",
          limit: 10,
          query: `SEARCH SINCE 01-Aug-2026 ${buildImapOr([
            'SUBJECT "Simon"',
            'SUBJECT "Westside"',
            'SUBJECT "WSS"',
            'FROM "westside"',
            'TEXT "Westside Secondary"'
          ])}`
        },
        {
          name: "ugdsb_edhs_josie",
          limit: 10,
          query: `SEARCH SINCE 01-Aug-2026 ${buildImapOr([
            'FROM "ugdsb"',
            'FROM "ugcloud"',
            'FROM "schoolmessenger"',
            'SUBJECT "EDHS"',
            'SUBJECT "Erin District"',
            'SUBJECT "Josie"'
          ])}`
        }
      ];

      // Add a dynamic search pass for any extra user-added schools beyond WSS & EDHS
      const customSchools = (this.storage.getSchools() || []).filter(s => s.id !== "wss" && s.id !== "edhs");
      if (customSchools.length > 0) {
        const customClauses = [];
        for (const cs of customSchools) {
          if (cs.name) customClauses.push(`SUBJECT "${cs.name.replace(/"/g, "")}"`);
          if (cs.shortName) customClauses.push(`SUBJECT "${cs.shortName.replace(/"/g, "")}"`);
          if (cs.officeEmail) customClauses.push(`FROM "${cs.officeEmail.replace(/"/g, "")}"`);
        }
        if (customClauses.length > 0) {
          searchPasses.push({
            name: "custom_schools",
            limit: 8,
            query: `SEARCH SINCE 01-Aug-2026 ${buildImapOr(customClauses)}`
          });
        }
      }

      let searchPassIndex = 0;

      const sendCommand = (cmd) => {
        tagCount++;
        currentTag = `A${tagCount}`;
        socket.write(`${currentTag} ${cmd}\r\n`);
        return currentTag;
      };

      const hasTaggedResponse = (buf, tag) => {
        const okRe = new RegExp(`(?:^|\\r?\\n)${tag} OK\\b`);
        const errRe = new RegExp(`(?:^|\\r?\\n)${tag} (?:NO|BAD)\\b`);
        if (okRe.test(buf)) return "OK";
        if (errRe.test(buf)) return "ERR";
        return null;
      };

      const startNextSearchOrFetch = () => {
        if (searchPassIndex < searchPasses.length) {
          const pass = searchPasses[searchPassIndex];
          state = "SEARCHING";
          buffer = "";
          sendCommand(pass.query);
          return;
        }

        // All search passes completed — fetch unique IDs (up to 25 most recent)
        const uniqueSortedIds = Array.from(collectedIds)
          .map(n => parseInt(n, 10))
          .filter(n => !isNaN(n))
          .sort((a, b) => a - b)
          .slice(-25);

        if (uniqueSortedIds.length === 0) {
          sendCommand("LOGOUT");
          socket.end();
          settled = true;
          resolve({ fetchedCount: 0, newItemsCount: 0, bySchool: {}, byStudent: {} });
          return;
        }

        state = "FETCHING";
        buffer = "";
        sendCommand(`FETCH ${uniqueSortedIds.join(",")} (BODY[HEADER.FIELDS (FROM TO SUBJECT DATE)] BODY[TEXT])`);
      };

      const cleanPassword = (settings.appPassword || "").replace(/\s+/g, "");

      socket.on("data", (chunk) => {
        buffer += chunk.toString("utf-8");

        if (state === "CONNECTING" && buffer.includes("* OK")) {
          state = "LOGGING_IN";
          buffer = "";
          sendCommand(`LOGIN "${settings.user}" "${cleanPassword}"`);
        } else if (state === "LOGGING_IN") {
          const status = hasTaggedResponse(buffer, currentTag);
          if (status === "OK") {
            state = "SELECTING";
            buffer = "";
            sendCommand(`SELECT "${settings.mailbox || "INBOX"}"`);
          } else if (status === "ERR") {
            socket.destroy();
            settled = true;
            reject(new Error("Gmail Authentication Failed. Please check your App Password."));
          }
        } else if (state === "SELECTING") {
          const status = hasTaggedResponse(buffer, currentTag);
          if (status === "OK") {
            startNextSearchOrFetch();
          } else if (status === "ERR") {
            socket.destroy();
            settled = true;
            reject(new Error(`Could not open mailbox "${settings.mailbox || "INBOX"}".`));
          }
        } else if (state === "SEARCHING") {
          const status = hasTaggedResponse(buffer, currentTag);
          if (status === "OK" || status === "ERR") {
            const pass = searchPasses[searchPassIndex];
            if (status === "OK") {
              const searchMatch = buffer.match(/\* SEARCH([ \d]+)/);
              const ids = searchMatch && searchMatch[1]
                ? searchMatch[1].trim().split(/\s+/).filter(Boolean)
                : [];
              const limited = ids.slice(-(pass.limit || 10));
              for (const id of limited) collectedIds.add(id);
              searchSummary.push({ pass: pass.name, matched: ids.length, queued: limited.length });
              console.log(`[EmailService] Search pass "${pass.name}" matched ${ids.length} message(s), queued ${limited.length}.`);
            } else {
              searchSummary.push({ pass: pass.name, matched: 0, queued: 0, note: "non-OK" });
              console.warn(`[EmailService] Search pass "${pass.name}" returned non-OK, continuing.`);
            }
            searchPassIndex++;
            startNextSearchOrFetch();
          }
        } else if (state === "FETCHING") {
          const status = hasTaggedResponse(buffer, currentTag);
          if (status === "OK" || status === "ERR") {
            socket.write(`A${++tagCount} LOGOUT\r\n`);
            socket.end();

            const rawMessages = buffer.split(/(?:^|\r?\n)\* \d+ FETCH /);
            let newItemsCount = 0;
            const bySchool = {};
            const byStudent = { simon: 0, josie: 0, both: 0 };

            // Refresh parser with latest kids & schools
            this.parser.setContext(this.storage.getKids(), this.storage.getSchools());

            for (const raw of rawMessages) {
              if (!raw.trim() || !/Subject:/i.test(raw)) continue;

              const headerPart = raw.split(/\r?\n\r?\n/)[0] || raw;
              const subjectMatch = headerPart.match(/^Subject:\s*([\s\S]*?)(?=\r?\n[^\s]|$)/im);
              const fromMatch = headerPart.match(/^From:\s*([\s\S]*?)(?=\r?\n[^\s]|$)/im);
              const dateMatch = headerPart.match(/^Date:\s*([^\r\n]+)/im);

              if (!subjectMatch) continue;

              const subject = decodeMimeHeader(subjectMatch[1]).trim();
              const sender = fromMatch ? decodeMimeHeader(fromMatch[1]).trim() : "Unknown";
              const dateObj = dateMatch ? new Date(dateMatch[1].trim()) : new Date();
              const validDateObj = isNaN(dateObj.getTime()) ? new Date() : dateObj;
              const date = validDateObj.toISOString();

              // Enforce active semester / school year cutoff
              const cal = this.storage.getAcademicCalendar();
              const cutoffStr = cal?.activeSemester === "Semester 2" && cal?.semesterStart
                ? `${cal.semesterStart}T00:00:00.000Z`
                : "2026-08-01T00:00:00.000Z";
              const CUTOFF_DATE = new Date(cutoffStr);
              if (validDateObj < CUTOFF_DATE) {
                skippedCount++;
                emailLog.push({ subject, sender, date, status: "skipped", reason: `Before active semester cutoff (${cutoffStr.split("T")[0]})` });
                continue;
              }

              const body = extractEmailBody(raw);

              if (!this.isRelevantSchoolEmail(subject, body, sender)) {
                skippedCount++;
                emailLog.push({ subject, sender, date, status: "skipped", reason: "Non-school email (no UGDSB/Classroom/school signal)" });
                console.log(`[EmailService] Skipping non-school email: "${subject}" from ${sender}`);
                continue;
              }

              const emailObj = { subject, body, sender, date };
              const items = this.parser.parseEmail(emailObj);
              const added = this.storage.addEmail(emailObj, items);
              newItemsCount += added.itemsAdded.length;

              const sKey = emailObj.schoolShortName || emailObj.schoolId || "ugdsb";
              bySchool[sKey] = (bySchool[sKey] || 0) + 1;
              const cKey = emailObj.childId || "both";
              byStudent[cKey] = (byStudent[cKey] || 0) + 1;

              const entry = {
                subject,
                sender,
                date,
                status: "matched",
                childId: emailObj.childId,
                schoolId: emailObj.schoolId,
                schoolShortName: emailObj.schoolShortName,
                itemsCount: items.length,
                newItemsCount: added.itemsAdded.length,
                reason: added.itemsAdded.length > 0 ? `Added ${added.itemsAdded.length} new task(s)` : "Already synced / no new tasks"
              };
              fetchedEmails.push(entry);
              emailLog.push(entry);
            }

            settled = true;
            resolve({ fetchedCount: fetchedEmails.length, newItemsCount, skippedCount, bySchool, byStudent, searchSummary, emailLog });
          }
        }
      });

      socket.on("error", (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      });

      setTimeout(() => {
        if (!settled) {
          settled = true;
          if (!socket.destroyed) socket.destroy();
          resolve({
            fetchedCount: fetchedEmails.length,
            newItemsCount: 0,
            bySchool: {},
            byStudent: {},
            note: "IMAP connection timed out after 30s"
          });
        }
      }, 30000);
    });
  }

  // Ingest manual / custom email text directly
  ingestCustomEmail({ subject, body, sender, recipient, date }) {
    this.parser.setContext(this.storage.getKids(), this.storage.getSchools());
    const emailObj = {
      id: `em-custom-${Date.now()}`,
      subject: subject || "High School Update",
      body: body || "",
      sender: sender || "Westside Secondary School <westside.ss@ugdsb.on.ca>",
      recipient: recipient || "parents@gmail.com",
      date: date || new Date().toISOString()
    };

    const extractedItems = this.parser.parseEmail(emailObj);
    const result = this.storage.addEmail(emailObj, extractedItems);
    return {
      success: true,
      email: result.email,
      items: extractedItems,
      count: extractedItems.length
    };
  }
}
