import tls from "node:tls";
import { SchoolEmailParser } from "./parserService.js";

export class EmailService {
  constructor(storage) {
    this.storage = storage;
    this.parser = new SchoolEmailParser(storage.getKids());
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

  // Live IMAP connection test or sync
  async syncInbox() {
    if (this.isPolling) {
      return { status: "already_running", message: "Sync already in progress" };
    }

    this.isPolling = true;
    const gmailSettings = this.storage.data.settings.gmail;

    try {
      if (!gmailSettings.enabled || !gmailSettings.user || !gmailSettings.appPassword) {
        // In simulation / demo mode
        const lastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        this.storage.data.settings.gmail.lastSync = `Today at ${lastSyncTime} (Sample Mode)`;
        this.storage.data.settings.gmail.syncStatus = "Sample Mode Active (Ready for Gmail App Password)";
        this.storage.save();
        this.isPolling = false;
        return {
          success: true,
          mode: "sample",
          message: "Sample mode active. To monitor real Gmail, enter your Gmail address and 16-letter App Password in Settings.",
          newEmailsCount: 0
        };
      }

      // Connect to Gmail IMAP via TLS
      const host = gmailSettings.host || "imap.gmail.com";
      const port = gmailSettings.port || 993;

      console.log(`[EmailService] Connecting to ${host}:${port} for ${gmailSettings.user}...`);

      const result = await this.fetchRecentEmailsIMAP(gmailSettings);
      const lastSyncTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.storage.data.settings.gmail.lastSync = `Today at ${lastSyncTime}`;
      this.storage.data.settings.gmail.syncStatus = `Connected (${result.fetchedCount} emails scanned, ${result.newItemsCount} items added)`;
      this.storage.save();
      this.isPolling = false;

      return {
        success: true,
        mode: "live",
        ...result
      };
    } catch (err) {
      console.error("[EmailService] Sync failed:", err.message);
      this.storage.data.settings.gmail.syncStatus = `Sync Error: ${err.message}`;
      this.storage.save();
      this.isPolling = false;
      return {
        success: false,
        error: err.message,
        suggestion: "Verify that 2-Step Verification is enabled on your Google Account and that you are using a 16-letter Gmail App Password (not your standard Google account password)."
      };
    }
  }

  // Lightweight native TLS IMAP client for Gmail
  fetchRecentEmailsIMAP(settings) {
    return new Promise((resolve, reject) => {
      const socket = tls.connect({
        host: settings.host || "imap.gmail.com",
        port: settings.port || 993,
        rejectUnauthorized: false
      });

      let buffer = "";
      let tagCount = 0;
      let state = "CONNECTING";
      let fetchedEmails = [];

      const sendCommand = (cmd) => {
        tagCount++;
        const tag = `A${tagCount}`;
        socket.write(`${tag} ${cmd}\r\n`);
        return tag;
      };

      const cleanPassword = (settings.appPassword || "").replace(/\s+/g, "");

      socket.on("data", (chunk) => {
        buffer += chunk.toString("utf-8");

        if (state === "CONNECTING" && buffer.includes("* OK")) {
          state = "LOGGING_IN";
          buffer = "";
          sendCommand(`LOGIN "${settings.user}" "${cleanPassword}"`);
        } else if (state === "LOGGING_IN") {
          if (buffer.includes("A1 OK")) {
            state = "SELECTING";
            buffer = "";
            sendCommand(`SELECT "${settings.mailbox || "INBOX"}"`);
          } else if (buffer.includes("A1 NO") || buffer.includes("A1 BAD")) {
            socket.destroy();
            reject(new Error("Gmail Authentication Failed. Please check your App Password."));
          }
        } else if (state === "SELECTING") {
          if (buffer.includes("A2 OK")) {
            state = "SEARCHING";
            buffer = "";
            // Search specifically for weekly summaries for Josie & Simon or recent school emails
            sendCommand(`SEARCH OR (SUBJECT "Weekly summary") (SUBJECT "summary")`);
          }
        } else if (state === "SEARCHING") {
          if (buffer.includes("A3 OK")) {
            // Find message IDs
            const searchMatch = buffer.match(/\* SEARCH ([\d\s]+)/);
            let ids = searchMatch && searchMatch[1] ? searchMatch[1].trim().split(/\s+/).filter(Boolean) : [];

            // If no weekly summary found, fallback to recent emails
            if (ids.length === 0) {
              state = "SEARCHING_ALL";
              buffer = "";
              sendCommand(`SEARCH ALL`);
              return;
            }

            const recentIds = ids.slice(-4); // Scan the 4 most recent weekly summaries (covers Simon & Josie latest digests)
            state = "FETCHING";
            buffer = "";
            const idRange = recentIds.join(",");
            const fetchTag = sendCommand(`FETCH ${idRange} (BODY[HEADER.FIELDS (FROM TO SUBJECT DATE)] BODY[TEXT])`);
            this.currentFetchTag = fetchTag;
          }
        } else if (state === "SEARCHING_ALL") {
          if (buffer.includes("A4 OK")) {
            const searchMatch = buffer.match(/\* SEARCH ([\d\s]+)/);
            const ids = searchMatch && searchMatch[1] ? searchMatch[1].trim().split(/\s+/).filter(Boolean) : [];
            const recentIds = ids.slice(-4);
            if (recentIds.length === 0) {
              sendCommand("LOGOUT");
              socket.end();
              resolve({ fetchedCount: 0, newItemsCount: 0 });
              return;
            }
            state = "FETCHING";
            buffer = "";
            const idRange = recentIds.join(",");
            const fetchTag = sendCommand(`FETCH ${idRange} (BODY[HEADER.FIELDS (FROM TO SUBJECT DATE)] BODY[TEXT])`);
            this.currentFetchTag = fetchTag;
          }
        } else if (state === "FETCHING") {
          const expectedTag = this.currentFetchTag || `A${tagCount}`;
          if (buffer.includes(`${expectedTag} OK`)) {
            // Parse fetched chunks
            socket.write(`A${++tagCount} LOGOUT\r\n`);
            socket.end();

            // Simple parser for RFC822 chunks in buffer
            const rawMessages = buffer.split(/\* \d+ FETCH/);
            let newItemsCount = 0;

            for (const raw of rawMessages) {
              if (!raw.trim()) continue;
              const subjectMatch = raw.match(/Subject:\s*([^\r\n]+)/i);
              const fromMatch = raw.match(/From:\s*([^\r\n]+)/i);
              const dateMatch = raw.match(/Date:\s*([^\r\n]+)/i);

              if (subjectMatch) {
                const subject = subjectMatch[1].trim();
                const sender = fromMatch ? fromMatch[1].trim() : "Unknown";
                const dateObj = dateMatch ? new Date(dateMatch[1].trim()) : new Date();
                const date = dateObj.toISOString();

                // Enforce August 1, 2026 cutoff: ignore any digests from prior school years
                const CUTOFF_DATE = new Date("2026-08-01T00:00:00.000Z");
                if (dateObj < CUTOFF_DATE) {
                  console.log(`[EmailService] Skipping old email before Aug 1, 2026: "${subject}" (${date})`);
                  continue;
                }
                
                // Extract clean decoded body from MIME
                let body = raw;
                const plainB64Match = raw.match(/Content-Type:\s*text\/plain[\s\S]*?base64\r?\n\r?\n([\s\S]*?)(?=\r?\n--|\r?\nContent-Type|$)/i);
                if (plainB64Match) {
                  try {
                    const clean = plainB64Match[1].replace(/[\r\n\s]/g, '');
                    const decoded = Buffer.from(clean, 'base64').toString('utf8');
                    if (decoded && decoded.trim().length > 10) {
                      body = decoded;
                    }
                  } catch (e) {}
                } else {
                  const bodyParts = raw.split(/\r?\n\r?\n/);
                  let rawBody = bodyParts.slice(1).join("\n");
                  const pureB64 = rawBody.replace(/[\r\n\s]/g, '');
                  if (/^[A-Za-z0-9+/=]{60,}$/.test(pureB64)) {
                    try {
                      const decoded = Buffer.from(pureB64, 'base64').toString('utf8');
                      if (decoded && decoded.length > 20) {
                        body = decoded;
                      }
                    } catch (e) {}
                  } else {
                    body = rawBody;
                  }
                }

                // Update parser with latest kids setup
                this.parser.setKids(this.storage.getKids());
                const items = this.parser.parseEmail({ subject, body, sender, date });
                this.storage.addEmail({ subject, body, sender, date }, items);
                newItemsCount += items.length;
                fetchedEmails.push({ subject, sender, itemsCount: items.length });
              }
            }

            resolve({ fetchedCount: fetchedEmails.length, newItemsCount });
          }
        }
      });

      socket.on("error", (err) => {
        reject(err);
      });

      setTimeout(() => {
        if (!socket.destroyed) {
          socket.destroy();
          resolve({ fetchedCount: fetchedEmails.length, newItemsCount: 0, note: "Completed stream or timed out" });
        }
      }, 15000);
    });
  }

  // Ingest manual / custom email text directly
  ingestCustomEmail({ subject, body, sender, recipient, date }) {
    this.parser.setKids(this.storage.getKids());
    const emailObj = {
      id: `em-custom-${Date.now()}`,
      subject: subject || "High School Update",
      body: body || "",
      sender: sender || "Oakridge High School <school@oakridgehs.edu>",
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
