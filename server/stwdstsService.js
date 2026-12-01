// STWDSTS (Student Transportation Services of Wellington-Dufferin) Bus & Weather Monitor
// Tracks Division 4 (Green - Orangeville / Dufferin -> Westside Secondary School)
// and Division 2 (Blue - Town of Erin / Centre Wellington -> Erin District High School)

const STWDSTS_CANCELLATIONS_URL = "https://stwdsts.ca/bus-cancellations/";
const STWDSTS_DELAYS_URL = "https://stwdsts.ca/bus-delays/";
const STWDSTS_PORTAL_URL = "https://stwdsts.ca/parent-portal/";

export class StwdstsService {
  constructor() {
    this.cache = null;
    this.cacheExpiry = 0;
    this.ttlMs = 10 * 60 * 1000; // 10 minutes
  }

  buildBaseDivisions() {
    return [
      {
        id: "div4",
        divisionNumber: 4,
        name: "Division 4 (Green)",
        zoneColor: "Green",
        badgeColor: "#10b981",
        region: "Orangeville & Dufferin County",
        schoolId: "wss",
        schoolShortName: "WSS",
        schoolName: "Westside Secondary School",
        studentId: "simon",
        studentName: "Simon",
        status: "normal",
        statusLabel: "Running Normally",
        detail: "No Division 4 (Green) bus cancellations reported."
      },
      {
        id: "div2",
        divisionNumber: 2,
        name: "Division 2 (Blue)",
        zoneColor: "Blue",
        badgeColor: "#3b82f6",
        region: "Town of Erin & Centre Wellington",
        schoolId: "edhs",
        schoolShortName: "EDHS",
        schoolName: "Erin District High School",
        studentId: "josie",
        studentName: "Josie",
        status: "normal",
        statusLabel: "Running Normally",
        detail: "No Division 2 (Blue) bus cancellations reported."
      }
    ];
  }

  parseHtmlStatus(html = "") {
    const plain = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, "\n")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+\n/g, "\n")
      .replace(/\n{2,}/g, "\n")
      .trim();

    const lower = plain.toLowerCase();
    const divisions = this.buildBaseDivisions();

    // Check global all-divisions cancellation / no-cancellations signals
    const allCancelled = /all\s+(?:school\s+)?buses\s+(?:and\s+taxis\s+)?(?:are\s+)?cancel|all\s+divisions\s+(?:are\s+)?cancel|all\s+ugdsb\s+schools\s+closed/i.test(lower);
    const explicitlyNone = /no\s+(?:bus\s+)?cancellations|there\s+are\s+currently\s+no\s+(?:bus\s+)?cancellations|all\s+buses\s+are\s+running/i.test(lower);

    const checkDivisionCancel = (divNum, colorWord, regionKeywords) => {
      if (allCancelled) return true;
      const patterns = [
        new RegExp(`division\\s*${divNum}[^.\\n]{0,120}(?:cancel|closed|no\\s+bus)`, "i"),
        new RegExp(`(?:cancel|closed)[^.\\n]{0,120}division\\s*${divNum}`, "i"),
        new RegExp(`${colorWord}\\s*(?:division|zone)[^.\\n]{0,100}(?:cancel|closed)`, "i"),
        ...regionKeywords.map(k => new RegExp(`${k}[^.\\n]{0,100}buses\\s+(?:are\\s+)?cancel`, "i"))
      ];
      return patterns.some(re => re.test(lower));
    };

    const div4Cancelled = !explicitlyNone && checkDivisionCancel(4, "green", ["dufferin", "orangeville", "westside"]);
    const div2Cancelled = !explicitlyNone && checkDivisionCancel(2, "blue", ["centre wellington", "erin", "rockwood"]);

    if (div4Cancelled) {
      divisions[0].status = "cancelled";
      divisions[0].statusLabel = "Buses Cancelled";
      divisions[0].detail = "Inclement weather alert detected for Division 4 (Green / Orangeville–Dufferin). Check STWDSTS for school open/closed notice.";
    }

    if (div2Cancelled) {
      divisions[1].status = "cancelled";
      divisions[1].statusLabel = "Buses Cancelled";
      divisions[1].detail = "Inclement weather alert detected for Division 2 (Blue / Erin–Centre Wellington). Check STWDSTS for school open/closed notice.";
    }

    const overallStatus = (div4Cancelled || div2Cancelled) ? "alert" : "normal";

    // Extract a short relevant snippet if there is an alert
    let noticeText = "All STWDSTS buses in Division 4 (WSS) & Division 2 (EDHS) appear to be operating normally.";
    if (overallStatus === "alert") {
      const alertLine = plain.split("\n").find(l => /cancel|division\s*[24]|inclement|closed/i.test(l) && l.length > 20 && l.length < 240);
      noticeText = alertLine || "Active STWDSTS inclement weather / bus cancellation notice detected. Open STWDSTS portal for full details.";
    }

    return {
      source: "live",
      overallStatus,
      noticeText,
      divisions
    };
  }

  async getStatus(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this.cache && now < this.cacheExpiry) {
      return this.cache;
    }

    const links = {
      cancellations: STWDSTS_CANCELLATIONS_URL,
      delays: STWDSTS_DELAYS_URL,
      parentPortal: STWDSTS_PORTAL_URL
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(STWDSTS_CANCELLATIONS_URL, {
        signal: controller.signal,
        headers: {
          "User-Agent": "UGDSB-Family-Academic-Hub/1.0"
        }
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const html = await res.text();
      const parsed = this.parseHtmlStatus(html);
      const result = {
        ...parsed,
        checkedAt: new Date().toISOString(),
        links
      };
      this.cache = result;
      this.cacheExpiry = now + this.ttlMs;
      return result;
    } catch (err) {
      const divisions = this.buildBaseDivisions().map(d => ({
        ...d,
        status: "check_portal",
        statusLabel: "Check Portal",
        detail: `Live check unavailable (${err.message}). Click STWDSTS link to verify ${d.name}.`
      }));

      return {
        source: "fallback",
        overallStatus: "check_portal",
        noticeText: `Could not reach stwdsts.ca directly (${err.message}). Use quick links below to check Division 4 (WSS) & Division 2 (EDHS).`,
        divisions,
        checkedAt: new Date().toISOString(),
        links
      };
    }
  }
}
