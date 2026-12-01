// Smart Multi-School Parser for High School Teacher, District (UGDSB) & Google Classroom Emails
// Supports Westside Secondary School (WSS), Erin District High School (EDHS), and any additional configured schools

const ONTARIO_COURSE_NAMES = {
  // Grade 9 (Destreamed & Open)
  MTH1W: "Grade 9 Mathematics (MTH1W)",
  MPM1D: "Grade 9 Mathematics (MPM1D)",
  MFM1P: "Grade 9 Foundations of Math (MFM1P)",
  ENL1W: "Grade 9 English (ENL1W)",
  ENG1D: "Grade 9 English (ENG1D)",
  ENG1P: "Grade 9 English (ENG1P)",
  SNC1W: "Grade 9 Science (SNC1W)",
  SNC1D: "Grade 9 Science (SNC1D)",
  SNC1P: "Grade 9 Science (SNC1P)",
  CGC1W: "Grade 9 Canadian Geography (CGC1W)",
  CGC1D: "Grade 9 Canadian Geography (CGC1D)",
  CGC1P: "Grade 9 Canadian Geography (CGC1P)",
  FIF1D: "Grade 9 French Immersion (FIF1D)",
  FSF1D: "Grade 9 Core French (FSF1D)",
  FSF1O: "Grade 9 Open French (FSF1O)",
  FSF1P: "Grade 9 Applied French (FSF1P)",
  TAS1O: "Grade 9 Technology & Skilled Trades (TAS1O)",
  TIJ1O: "Grade 9 Exploring Technologies (TIJ1O)",
  TGJ1O: "Grade 9 Communications Tech (TGJ1O)",
  TCJ1O: "Grade 9 Construction Tech (TCJ1O)",
  TTJ1O: "Grade 9 Transportation Tech (TTJ1O)",
  TMJ1O: "Grade 9 Manufacturing Tech (TMJ1O)",
  BEM1O: "Grade 9 Entrepreneurial Mindset (BEM1O)",
  BTT1O: "Grade 9 Business Technology (BTT1O)",
  PPL1O: "Grade 9 Healthy Active Living (PPL1O)",
  PAF1O: "Grade 9 Personal Fitness (PAF1O)",
  ADA1O: "Grade 9 Drama (ADA1O)",
  AVI1O: "Grade 9 Visual Arts (AVI1O)",
  NAC1O: "Grade 9 Expressing Aboriginal Cultures (NAC1O)",
  AMU1O: "Grade 9 Music (AMU1O)",
  AMI1O: "Grade 9 Instrumental Music (AMI1O)",
  AMV1O: "Grade 9 Vocal Music (AMV1O)",
  HIF1O: "Grade 9 Exploring Family Studies (HIF1O)",
  GLS1O: "Grade 9 Learning Strategies (GLS1O)",
  GLE1O: "Grade 9 Learning Strategies (GLE1O)",

  // Grade 10
  MPM2D: "Grade 10 Math (MPM2D)",
  MFM2P: "Grade 10 Math (MFM2P)",
  SNC2D: "Grade 10 Science (SNC2D)",
  ENG2D: "Grade 10 English (ENG2D)",
  CHC2D: "Grade 10 Canadian History (CHC2D)",
  CHC2P: "Grade 10 Canadian History (CHC2P)",
  FIF2D: "Grade 10 French Immersion (FIF2D)",
  GLC2O: "Grade 10 Career Studies (GLC2O)",
  CHV2O: "Grade 10 Civics & Citizenship (CHV2O)",

  // Grade 11
  MCR3U: "Grade 11 Functions (MCR3U)",
  MCF3M: "Grade 11 Functions & Applications (MCF3M)",
  SCH3U: "Grade 11 Chemistry (SCH3U)",
  SBI3U: "Grade 11 Biology (SBI3U)",
  SPH3U: "Grade 11 Physics (SPH3U)",
  FIF3U: "Grade 11 French Immersion (FIF3U)",
  NBE3U: "Grade 11 English - Indigenous Voices (NBE3U)",
  ENG3U: "Grade 11 English (ENG3U)",

  // Grade 12
  MHF4U: "Grade 12 Advanced Functions (MHF4U)",
  MCV4U: "Grade 12 Calculus & Vectors (MCV4U)",
  MDM4U: "Grade 12 Data Management (MDM4U)",
  SCH4U: "Grade 12 Chemistry (SCH4U)",
  SBI4U: "Grade 12 Biology (SBI4U)",
  SPH4U: "Grade 12 Physics (SPH4U)",
  ENG4U: "Grade 12 English (ENG4U)",
  FIF4U: "Grade 12 French Immersion (FIF4U)"
};

const EDHS_KNOWN_TEACHERS = {
  MCR3U: "Mrs. Lily Valade",
  SCH3U: "Ms. Megan Millen",
  FIF3U: "Ms. Laura Ovington"
};

export class SchoolEmailParser {
  constructor(kids = [], schools = []) {
    this.kids = kids;
    this.schools = schools;
  }

  setKids(kids) {
    this.kids = kids || [];
  }

  setSchools(schools) {
    this.schools = schools || [];
  }

  setContext(kids = [], schools = []) {
    this.kids = kids || [];
    this.schools = schools || [];
  }

  // Detect language: French, English, or Bilingual
  detectLanguage(text = "") {
    const t = text.toLowerCase();
    const frenchWords = [
      "le", "la", "les", "un", "une", "des", "du", "de", "dans", "pour", "avec", "sur",
      "ce", "cette", "ces", "qui", "que", "dont", "où", "est", "sont", "être", "avoir",
      "fait", "faire", "cours", "prof", "salut", "bonjour", "semestre", "tâche", "tâches",
      "devoirs", "examen", "lecture", "écoute", "rédaction", "français", "géographie",
      "lundi", "mardi", "mercredi", "jeudi", "vendredi", "septembre", "octobre", "novembre", "décembre",
      "salle", "remise", "matériaux", "amusez-vous", "normes", "droit", "travail", "sécurité"
    ];
    const frenchAccents = /[éàèùâêîôûëïüçœæ]/i;

    let frScore = 0;
    if (frenchAccents.test(text)) frScore += 3;

    const words = t.split(/[\s,.'";:!?()[\]{}/\-]+/);
    for (const w of words) {
      if (frenchWords.includes(w)) frScore++;
    }

    const enWords = ["the", "and", "is", "in", "to", "for", "with", "due", "class", "assignment", "homework", "policy", "welcome"];
    let enScore = 0;
    for (const w of words) {
      if (enWords.includes(w)) enScore++;
    }

    if (frScore >= 2 && enScore >= 2) return "bilingual";
    if (frScore >= 2) return "fr";
    return "en";
  }

  // Normalize titles across languages for cross-language deduplication
  normalizeTitleKey(title = "") {
    return title.toLowerCase()
      .replace(/description du cours/g, "courseoutline")
      .replace(/plan de cours/g, "courseoutline")
      .replace(/course outline/g, "courseoutline")
      .replace(/politique des appareils/g, "devicepolicy")
      .replace(/electronic device policy/g, "devicepolicy")
      .replace(/normes technologiques/g, "technorms")
      .replace(/technology class norms/g, "technorms")
      .replace(/passeport de sécurité/g, "safetytraining")
      .replace(/safety training/g, "safetytraining")
      .replace(/safety passport/g, "safetytraining")
      .replace(/feuille du premier jour/g, "firstdaysheet")
      .replace(/first day sheet/g, "firstdaysheet")
      .replace(/manuel de géographie/g, "geographytextbook")
      .replace(/geography textbook/g, "geographytextbook")
      .replace(/examen finale/g, "finalexam")
      .replace(/final exam/g, "finalexam")
      .replace(/[^a-z0-9]/g, "");
  }

  getSchoolById(schoolId) {
    if (!schoolId) return null;
    return (this.schools || []).find(s => s.id === schoolId) || null;
  }

  // Detect which school an email or course block belongs to
  detectSchool(subject = "", body = "", sender = "", emailDate = null, childId = null) {
    const raw = `${subject || ""} ${body || ""} ${sender || ""}`;
    const lower = raw.toLowerCase();
    const upper = raw.toUpperCase();

    const schools = this.schools && this.schools.length > 0
      ? this.schools
      : [
          {
            id: "wss",
            name: "Westside Secondary School",
            shortName: "WSS",
            emailPatterns: ["westside secondary", "westside ss", "westside.ss@ugdsb.on.ca", "westside", "wss", "300 alder", "938-9355", "westside thunder"],
            courseCodeMarkers: ["_WSS_", "WSS_", "-WSS", "WSS "]
          },
          {
            id: "edhs",
            name: "Erin District High School",
            shortName: "EDHS",
            emailPatterns: ["erin district high school", "erin district", "erindhs", "edhs", "14 boland", "833-9665", "raiders"],
            courseCodeMarkers: ["_EDHS_", "EDHS_", "-EDHS", "EDHS "]
          }
        ];

    let bestSchool = null;
    let bestScore = 0;

    for (const school of schools) {
      let score = 0;

      // Strong match: course section code marker like _WSS_ or _EDHS_
      for (const marker of (school.courseCodeMarkers || [])) {
        if (upper.includes(marker.toUpperCase())) {
          score += 10;
        }
      }

      // Check configured emailPatterns
      for (const pattern of (school.emailPatterns || [])) {
        const p = pattern.toLowerCase().trim();
        if (!p) continue;
        if (p.length <= 4) {
          // Word-boundary check for short acronyms (wss, edhs)
          const re = new RegExp(`(?:^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i");
          if (re.test(lower)) score += 6;
        } else if (lower.includes(p)) {
          score += p.includes("@") || p.includes(" ") ? 8 : 5;
        }
      }

      // Also check officeEmail explicitly
      if (school.officeEmail && lower.includes(school.officeEmail.toLowerCase())) {
        score += 12;
      }

      if (score > bestScore) {
        bestScore = score;
        bestSchool = school;
      }
    }

    if (bestSchool && bestScore >= 5) {
      return {
        id: bestSchool.id,
        name: bestSchool.name,
        shortName: bestSchool.shortName
      };
    }

    // Fallback: infer from assigned child (respecting Simon's October 2026 transfer from EDHS to WSS)
    if (childId && childId !== "both") {
      const kid = (this.kids || []).find(k => k.id === childId);
      if (kid) {
        if (emailDate && Array.isArray(kid.previousSchools) && kid.previousSchools.length > 0) {
          const dt = new Date(emailDate);
          if (!isNaN(dt.getTime())) {
            for (const prev of kid.previousSchools) {
              const untilDate = new Date(prev.until);
              if (!isNaN(untilDate.getTime()) && dt < untilDate) {
                const prevSchool = this.getSchoolById(prev.schoolId);
                if (prevSchool) {
                  return { id: prevSchool.id, name: prevSchool.name, shortName: prevSchool.shortName };
                }
              }
            }
          }
        }
        const assignedSchool = this.getSchoolById(kid.schoolId);
        if (assignedSchool) {
          return { id: assignedSchool.id, name: assignedSchool.name, shortName: assignedSchool.shortName };
        }
        if (kid.schoolId) {
          return {
            id: kid.schoolId,
            name: kid.schoolName || kid.schoolId.toUpperCase(),
            shortName: kid.schoolShortName || kid.schoolId.toUpperCase()
          };
        }
      }
    }

    return {
      id: "ugdsb",
      name: "Upper Grand District School Board",
      shortName: "UGDSB"
    };
  }

  // Detect which child the email relates to (multi-school aware; avoids shared surname bug)
  identifyChild(subject = "", body = "", sender = "", emailDate = null) {
    const text = `${subject} ${body} ${sender}`.toLowerCase();
    const lowerSub = (subject || "").toLowerCase();

    const simonKid = (this.kids || []).find(k => k.id === "simon");
    const josieKid = (this.kids || []).find(k => k.id === "josie");
    const simonName = simonKid?.name || "Simon CairnsHall";
    const josieName = josieKid?.name || "Josie CairnsHall";

    // 1. Direct subject match for Google Classroom guardian summaries (weekly OR daily)
    if (/(?:weekly|daily|guardian)?\s*summary\s+for\s+josie/i.test(lowerSub)) {
      return { id: "josie", name: josieName, grade: "Grade 11" };
    }
    if (/(?:weekly|daily|guardian)?\s*summary\s+for\s+simon/i.test(lowerSub)) {
      return { id: "simon", name: simonName, grade: "Grade 9" };
    }

    // 2. Explicit first-name mentions (never match shared last name alone!)
    const mentionsSimon = /\bsimon\b/i.test(text);
    const mentionsJosie = /\bjosie\b/i.test(text);

    if (mentionsSimon && !mentionsJosie) {
      return { id: "simon", name: simonName, grade: "Grade 9" };
    }
    if (mentionsJosie && !mentionsSimon) {
      return { id: "josie", name: josieName, grade: "Grade 11" };
    }
    if (mentionsSimon && mentionsJosie) {
      return { id: "both", name: "Family / Both", grade: "Simon & Josie" };
    }

    // 3. School-based routing!
    // If an email clearly comes from a school attended by ONLY ONE child (e.g. Westside -> Simon, EDHS -> Josie),
    // route directly to that student!
    const detectedSchool = this.detectSchool(subject, body, sender, emailDate, null);
    if (detectedSchool && detectedSchool.id !== "ugdsb") {
      const enrolledAtSchool = (this.kids || []).filter(k => k.schoolId === detectedSchool.id);
      if (enrolledAtSchool.length === 1) {
        const onlyKid = enrolledAtSchool[0];
        // Respect Simon's pre-October 2026 EDHS history: don't force pre-Oct EDHS general emails to Josie alone
        const dt = emailDate ? new Date(emailDate) : new Date();
        const isPreOctEdhs = detectedSchool.id === "edhs" && !isNaN(dt.getTime()) && dt < new Date("2026-10-01T00:00:00.000Z");
        if (!isPreOctEdhs) {
          return {
            id: onlyKid.id,
            name: onlyKid.name || onlyKid.shortName,
            grade: onlyKid.id === "simon" ? "Grade 9" : "Grade 11"
          };
        }
      }
    }

    // 4. Score by grade, course codes, and teacher names (excluding shared surnames)
    let simonScore = 0;
    let josieScore = 0;

    const simonKeywords = [
      "freshman", "9th grade", "grade 9", "gr 9", "gr. 9",
      "mth1w", "enl1w", "snc1w", "cgc1w", "tas1o", "tgj1o", "tij1o", "ppl1o", "bem1o", "btt1o", "fif1d", "fsf1d",
      "westside", "wss"
    ];
    for (const c of (simonKid?.courses || [])) {
      if (c.teacher && !/dept|faculty|teacher/i.test(c.teacher)) {
        simonKeywords.push(c.teacher.toLowerCase());
      }
    }

    const josieKeywords = [
      "junior", "11th grade", "grade 11", "gr 11", "gr. 11",
      "mcr3u", "sch3u", "fif3u", "sbi3u", "sph3u", "nbe3u",
      "valade", "millen", "ovington"
    ];
    for (const c of (josieKid?.courses || [])) {
      if (c.teacher && !/dept|faculty|teacher/i.test(c.teacher)) {
        josieKeywords.push(c.teacher.toLowerCase());
      }
    }

    for (const kw of simonKeywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
      if (regex.test(text)) simonScore += 3;
    }

    for (const kw of josieKeywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
      if (regex.test(text)) josieScore += 3;
    }

    if (simonScore > 0 && josieScore === 0) {
      return { id: "simon", name: simonName, grade: "Grade 9" };
    }
    if (josieScore > 0 && simonScore === 0) {
      return { id: "josie", name: josieName, grade: "Grade 11" };
    }
    if (simonScore > josieScore && simonScore >= 6) {
      return { id: "simon", name: simonName, grade: "Grade 9" };
    }
    if (josieScore > simonScore && josieScore >= 6) {
      return { id: "josie", name: josieName, grade: "Grade 11" };
    }

    return { id: "both", name: "Family / Both", grade: "High School Wide" };
  }

  // Extract Ontario 5-character course code (e.g., MTH1W, SNC1W, ENL1W, MCR3U, SCH3U)
  extractOntarioCourseCode(text = "") {
    const match = text.toUpperCase().match(/\b([A-Z]{3}[1-4][WDUPOEM])\b/);
    return match ? match[1] : "";
  }

  // Identify course / subject
  detectCourse(text = "", defaultChildId = "both", schoolShortName = "") {
    const code = this.extractOntarioCourseCode(text);
    if (code) {
      if (ONTARIO_COURSE_NAMES[code]) {
        return ONTARIO_COURSE_NAMES[code];
      }
      return `Course ${code}${schoolShortName ? ` (${schoolShortName})` : ""}`;
    }

    const t = text.toLowerCase();
    const courseMap = [
      { name: "Grade 11 Functions (MCR3U)", keywords: ["mcr3u", "grade 11 functions", "welcome to grade 11 functions", "valade"] },
      { name: "Grade 11 Chemistry (SCH3U)", keywords: ["sch3u", "grade 11 chemistry", "safety passport", "millen"] },
      { name: "Grade 11 French Immersion (FIF3U)", keywords: ["fif3u", "ovington"] },
      { name: "Grade 9 Mathematics (MTH1W)", keywords: ["mth1w", "grade 9 math", "math 9", "linear relations"] },
      { name: "Grade 9 Science (SNC1W)", keywords: ["snc1w", "grade 9 science", "science 9"] },
      { name: "Grade 9 English (ENL1W)", keywords: ["enl1w", "eng1d", "grade 9 english", "english 9"] },
      { name: "Grade 9 Canadian Geography (CGC1W)", keywords: ["cgc1w", "canadian geography", "géographie", "sukhdeo"] },
      { name: "Grade 9 Exploring Technologies (TGJ1O)", keywords: ["tgj1o", "tij1o", "tas1o", "exploring technologies", "marc filion", "filion"] },
      { name: "Grade 9 Healthy Active Living (PPL1O)", keywords: ["ppl1o", "phys ed", "physical education", "healthy active living"] },
      { name: "Grade 9 French (FSF1D/FIF1D)", keywords: ["fif1d", "fsf1d", "grade 9 french"] },
      { name: "Guidance & Counseling", keywords: ["guidance", "counselor", "counsellor", "course selection", "timetable"] }
    ];

    for (const c of courseMap) {
      if (c.keywords.some(kw => t.includes(kw))) {
        return c.name;
      }
    }

    if (t.includes("principal") || t.includes("bulletin") || t.includes("dismissal") || t.includes("conference") || t.includes("thunder news") || t.includes("weekly update")) {
      return "School Announcement";
    }

    if (t.includes("policy") || t.includes("electronic device") || t.includes("cellphone") || t.includes("code of conduct")) {
      return "School Policy & Guidelines";
    }

    const suffix = schoolShortName ? ` (${schoolShortName})` : "";
    return defaultChildId === "josie"
      ? `Grade 11 Academics${suffix}`
      : (defaultChildId === "simon" ? `Grade 9 Academics${suffix}` : `School Communication${suffix}`);
  }

  // Detect teacher / sender
  detectTeacher(sender = "", body = "", school = null) {
    if (sender) {
      const match = sender.match(/^([^<]+)/);
      if (match) {
        const cleaned = match[1].replace(/["']/g, "").trim();
        if (cleaned.length > 2 && !/google classroom|no-?reply|classroom/i.test(cleaned)) {
          return cleaned;
        }
      }
    }

    const inlineTeacher = body.match(/(?:Mr\.|Ms\.|Mrs\.|Mlle\.?|Dr\.)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/);
    if (inlineTeacher) {
      return inlineTeacher[0].trim();
    }

    const signatureMatch = body.match(/(?:Sincerely|Best|Warm regards|Thanks|Regards),?\s*\n+([A-Z][a-zA-Z\.\-\s]{2,35})(?:\n|$)/);
    if (signatureMatch && signatureMatch[1]) {
      return signatureMatch[1].trim();
    }

    return school ? `${school.shortName} Faculty` : "UGDSB Faculty";
  }

  // Extract room number dynamically from text
  extractRoom(text = "", courseCode = "", schoolId = "") {
    const roomMatch = text.match(/\b((?:Room|Rm\.?|Salle)\s*[A-Z]?\d{2,3}[A-Z]?)\b/i);
    if (roomMatch) {
      return roomMatch[1].replace(/^rm\.?\s*/i, "Room ").trim();
    }
    // Only apply known EDHS classroom defaults when the item is from EDHS
    if (schoolId === "edhs") {
      if (courseCode === "SCH3U") return "Room 223 (Chemistry Lab)";
      if (courseCode === "FIF3U") return "Room 108";
      if (courseCode === "MCR3U") return "Room 106";
      if (courseCode === "CGC1W") return "Salle 254";
      if (courseCode === "TGJ1O") return "Tech Wing / Rm 112";
    }
    return "";
  }

  // Classify type
  detectItemType(text = "") {
    const t = text.toLowerCase();
    if (
      t.includes("policy") ||
      t.includes("guidelines") ||
      t.includes("guideline") ||
      t.includes("code of conduct") ||
      t.includes("electronic device") ||
      t.includes("cellphone") ||
      t.includes("cell phone") ||
      t.includes("dress code") ||
      t.includes("handbook") ||
      t.includes("academic integrity")
    ) {
      return "policy";
    }
    if (
      t.includes("permission slip") ||
      t.includes("parent signature") ||
      t.includes("fee") ||
      t.includes("action required") ||
      t.includes("sign up for") ||
      t.includes("conference") ||
      t.includes("waiver") ||
      t.includes("register") ||
      t.includes("registration") ||
      t.includes("school cash") ||
      t.includes("schoolcash")
    ) {
      return "action_required";
    }
    if (
      t.includes("test") ||
      t.includes("quiz") ||
      t.includes("exam") ||
      t.includes("midterm") ||
      t.includes("assessment")
    ) {
      return "test_quiz";
    }
    if (
      t.includes("project") ||
      t.includes("lab report") ||
      t.includes("lab ") ||
      t.includes("presentation") ||
      t.includes("poster") ||
      t.includes("essay") ||
      t.includes("draft") ||
      t.includes("reflection") ||
      t.includes("dbq")
    ) {
      return "project";
    }
    if (
      t.includes("homework") ||
      t.includes("hw") ||
      t.includes("problem set") ||
      t.includes("problems") ||
      t.includes("worksheet") ||
      t.includes("read") ||
      t.includes("questions") ||
      t.includes("activity sheet") ||
      t.includes("assignment") ||
      t.includes("practice")
    ) {
      return "homework";
    }
    return "announcement";
  }

  // Extract relative target deadline
  extractDueDate(text = "", refDate = null) {
    const t = text.toLowerCase();
    const base = refDate && !isNaN(new Date(refDate).getTime()) ? new Date(refDate) : new Date();
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    if (t.includes("policy") || t.includes("guideline") || t.includes("code of conduct") || t.includes("electronic device")) {
      const ongoingDate = new Date();
      ongoingDate.setFullYear(ongoingDate.getFullYear() + 1);
      return {
        iso: ongoingDate.toISOString(),
        display: "Active Policy • In Effect",
        daysDiff: 0
      };
    }

    // Explicit month + day match (e.g., "Due Oct 18", "Nov 25", "December 4")
    const explicitDateMatch = text.match(/(?:due|by|on)?\s*\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:,?\s*(\d{4}))?/i);
    if (explicitDateMatch) {
      const year = explicitDateMatch[3] || String(base.getFullYear());
      const parsed = new Date(`${explicitDateMatch[1]} ${explicitDateMatch[2]}, ${year} 23:59:00`);
      if (!isNaN(parsed.getTime())) {
        const diffDays = Math.ceil((parsed.getTime() - Date.now()) / 86400000);
        return {
          iso: parsed.toISOString(),
          display: `Due ${months[parsed.getMonth()]} ${parsed.getDate()}`,
          daysDiff: diffDays
        };
      }
    }

    if (t.includes("today") || t.includes("tonight")) {
      const d = new Date();
      d.setHours(23, 59, 0, 0);
      return { iso: d.toISOString(), display: "Today at 11:59 PM", daysDiff: 0 };
    }

    if (t.includes("tomorrow")) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(t.includes("class") || t.includes("morning") ? 8 : 23, t.includes("morning") ? 30 : 59, 0, 0);
      return {
        iso: d.toISOString(),
        display: `Tomorrow at ${d.getHours() < 12 ? "8:30 AM" : "11:59 PM"}`,
        daysDiff: 1
      };
    }

    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const dayName = dayNames[dayIdx];
      const matchThis = new RegExp(`(?:this|due|by|on)\\s+${dayName}`, "i").test(t);
      const matchNext = new RegExp(`next\\s+${dayName}`, "i").test(t);

      if (matchNext || matchThis) {
        const currentDay = base.getDay();
        let diff = dayIdx - currentDay;
        if (matchNext) {
          diff += 7;
        } else if (diff <= 0) {
          diff += 7;
        }

        const target = new Date(base);
        target.setDate(target.getDate() + diff);
        const isTimeSpecified = t.includes("11:59") || t.includes("midnight");
        target.setHours(isTimeSpecified ? 23 : 15, isTimeSpecified ? 59 : 0, 0, 0);

        const capDay = dayName.charAt(0).toUpperCase() + dayName.slice(1);
        const timeLabel = isTimeSpecified ? "11:59 PM" : (target.getHours() < 12 ? "Morning" : "End of Day");

        return {
          iso: target.toISOString(),
          display: `${capDay}, ${months[target.getMonth()]} ${target.getDate()} (${timeLabel})`,
          daysDiff: Math.ceil((target.getTime() - Date.now()) / 86400000)
        };
      }
    }

    const fallback = new Date(base);
    fallback.setDate(fallback.getDate() + 3);
    fallback.setHours(23, 59, 0, 0);
    return {
      iso: fallback.toISOString(),
      display: "Upcoming",
      daysDiff: 3
    };
  }

  // Check if a line in a Google Classroom digest is a course header
  parseClassroomCourseHeader(line = "", defaultSchool = null) {
    // Format 1: UGDSB section codes like MTH1W_01_WSS_2627, MCR3U_A_EDHS_2627, CGC1W_FB_WSS_2627
    const ugdsbMatch = line.match(/^([A-Z]{3}[1-4][A-Z0-9])[_-]([A-Z0-9_-]+)/);
    if (ugdsbMatch) {
      const code = ugdsbMatch[1];
      const section = line.trim();
      const detectedSchool = this.detectSchool(section, "", "", null, null);
      const school = detectedSchool.id !== "ugdsb" ? detectedSchool : defaultSchool;
      return {
        courseCode: code,
        courseSection: section,
        courseName: ONTARIO_COURSE_NAMES[code] || `${code} (${section})`,
        school
      };
    }

    // Format 2: Line containing an Ontario 5-char course code (e.g., "Grade 9 Math - MTH1W", "SNC1W Period 2", "ENL1W1-01")
    if (line.length <= 75 && !/^Posted on/i.test(line) && !/^Due\s/i.test(line)) {
      const codeMatch = line.toUpperCase().match(/\b([A-Z]{3}[1-4][WDUPOEM])\b/);
      if (codeMatch) {
        const code = codeMatch[1];
        const detectedSchool = this.detectSchool(line, "", "", null, null);
        const school = detectedSchool.id !== "ugdsb" ? detectedSchool : defaultSchool;
        const friendly = ONTARIO_COURSE_NAMES[code];
        return {
          courseCode: code,
          courseSection: line.trim(),
          courseName: friendly || line.trim(),
          school
        };
      }
    }

    return null;
  }

  // Specialized parser for Google Classroom Weekly / Daily Guardian Summaries (multi-school)
  parseGoogleClassroomSummary(email, detectedChild, emailSchool) {
    const { id, subject = "", body = "", date = new Date().toISOString() } = email;

    // 1. Remove footers & system noise
    let text = body.split(/Don\'?t see a class\?/i)[0];
    text = text.split(/Forward to only those you trust/i)[0];
    text = text.split(/Google LLC/i)[0];
    text = text.split(/If you don\'?t want to receive these emails/i)[0];
    text = text.split(/BODY\[HEADER\.FIELDS/i)[0];
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "\n");

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];
    const seenTitles = new Set();

    let currentSchool = emailSchool;
    let currentCourseCode = "";
    let currentCourseSection = "";
    let currentCourseName = `${detectedChild.id === "simon" ? "Grade 9" : "Grade 11"} Course (${emailSchool.shortName})`;
    let currentSection = "";
    let pendingTitle = "";
    let pendingDueDate = "";
    let pendingDesc = [];
    let itemCounter = 1;

    const pushClassroomItem = (teacherRaw) => {
      if (!pendingTitle || pendingTitle.length <= 2 || /^weekly summary|^daily summary|^google classroom/i.test(pendingTitle)) {
        return;
      }

      let cleanTitle = pendingTitle.trim();
      if (cleanTitle.startsWith("👋 WELCOME")) cleanTitle = "Course Outline Review & Parent Agreement";
      if (cleanTitle.startsWith("Salut tout le monde")) cleanTitle = "Course Welcome & Classroom Info";

      const courseSchool = currentSchool || emailSchool;
      const fallbackTeacher =
        (courseSchool.id === "edhs" && EDHS_KNOWN_TEACHERS[currentCourseCode]) ||
        `${courseSchool.shortName} Faculty`;
      const teacher = (teacherRaw || "").trim() || fallbackTeacher;

      const lowerTitle = cleanTitle.toLowerCase();
      const isMissing = currentSection === "missing_work" || lowerTitle.includes("missing work") || lowerTitle.includes("missing from");
      const isPolicy = lowerTitle.includes("policy") || lowerTitle.includes("norms") || lowerTitle.includes("code of conduct");
      const isAction = lowerTitle.includes("parent") || lowerTitle.includes("safety training") || lowerTitle.includes("safety passport") || lowerTitle.includes("course outline") || lowerTitle.includes("survey") || lowerTitle.includes("permission");
      const isDailyAnnouncement = /^(lundi|mardi|mercredi|jeudi|vendredi|friday|monday|tuesday|wednesday|thursday)\b/i.test(cleanTitle) || lowerTitle.startsWith("welcome to");

      let type = "homework";
      if (isMissing) type = "missing_work";
      else if (isPolicy) type = "policy";
      else if (isAction) type = "action_required";
      else if (/\b(test|quiz|exam|assessment)\b/i.test(cleanTitle)) type = "test_quiz";
      else if (/\b(lab|project|essay|presentation|reflection|poster)\b/i.test(cleanTitle)) type = "project";
      else if (isDailyAnnouncement || currentSection === "announcements" || currentSection === "materials") {
        type = (lowerTitle.includes("review") || lowerTitle.includes("figures") || lowerTitle.includes("warm up") || lowerTitle.includes("exercise") || lowerTitle.includes("worksheet")) ? "homework" : "announcement";
      }

      const combinedText = `${cleanTitle} ${pendingDesc.join(" ")}`;
      const room = this.extractRoom(combinedText, currentCourseCode, courseSchool.id);

      let dueDisplay = pendingDueDate || (isPolicy ? "Active Policy • In Effect" : "Course Resource • In Effect");
      let dueDateIso = new Date(Date.now() + 7 * 86400000).toISOString();
      if (pendingDueDate) {
        const extracted = this.extractDueDate(pendingDueDate, date);
        dueDateIso = extracted.iso;
        if (!/^Due\s+[A-Za-z]+\s+\d+/i.test(pendingDueDate)) {
          dueDisplay = extracted.display;
        }
      }

      const lang = this.detectLanguage(combinedText);
      const isImmersionCourse = currentCourseCode.startsWith("FIF") || currentCourseCode.startsWith("FSF") || currentCourseName.includes("French") || currentCourseName.includes("Géographie");
      const isFrenchImmersion = isImmersionCourse || lang === "fr" || lang === "bilingual";

      const normTitle = this.normalizeTitleKey(cleanTitle);
      const dedupKey = `${detectedChild.id}:${currentCourseName}:${normTitle}`;

      if (seenTitles.has(dedupKey)) {
        const existingItem = items.find(it => `${it.childId}:${it.course}:${this.normalizeTitleKey(it.title)}` === dedupKey);
        if (existingItem && existingItem.title !== cleanTitle && existingItem.language !== lang) {
          existingItem.title = `${existingItem.title} • ${cleanTitle}`;
          existingItem.language = "bilingual";
          existingItem.isFrenchImmersion = true;
          if (pendingDesc.length > 0) {
            existingItem.description += "\n\n" + pendingDesc.join("\n").trim();
          }
        }
      } else {
        seenTitles.add(dedupKey);

        let parentNote = "";
        if (lowerTitle.includes("manie musicale")) parentNote = " [French Music & Culture Project]";
        else if (lowerTitle.includes("passé composé") || lowerTitle.includes("dr mrs v")) parentNote = " [French Grammar & Past Tense Review]";
        else if (lowerTitle.includes("liaisons canadiennes")) parentNote = " [Geography Textbook]";

        items.push({
          id: `item-${Date.now()}-${itemCounter++}`,
          childId: detectedChild.id,
          childName: detectedChild.name,
          childGrade: detectedChild.grade,
          schoolId: courseSchool.id,
          schoolName: courseSchool.name,
          schoolShortName: courseSchool.shortName,
          title: (cleanTitle.length > 75 ? cleanTitle.substring(0, 72) + "..." : cleanTitle) + parentNote,
          course: currentCourseName,
          courseCode: currentCourseCode,
          courseSection: currentCourseSection,
          teacher,
          room,
          type,
          isMissing,
          language: lang,
          isFrenchImmersion,
          dueDate: dueDateIso,
          dueText: dueDisplay,
          description: pendingDesc.join("\n").trim() || `${cleanTitle} posted by ${teacher} in ${currentCourseName} (${courseSchool.shortName})`,
          urgency: isMissing ? "critical" : (isPolicy || isAction ? "urgent" : (type === "homework" || type === "test_quiz" ? "urgent" : "upcoming")),
          status: "pending",
          completedAt: null,
          sourceEmailId: id,
          sourceEmailSubject: subject,
          actionRequired: isAction
        });
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Skip noise date ranges like "Nov 23 – Nov 30, 2026"
      if (/^[A-Z][a-z]{2}\s+\d+\s*[–\-]\s*[A-Z][a-z]{2}\s+\d+/.test(line)) continue;
      if (/^Google Classroom$/i.test(line)) continue;
      if (/^(?:Weekly|Daily)\s+summary\s+for/i.test(line)) continue;

      // Check course header
      const header = this.parseClassroomCourseHeader(line, emailSchool);
      if (header) {
        currentCourseCode = header.courseCode;
        currentCourseSection = header.courseSection;
        currentCourseName = header.courseName;
        if (header.school) currentSchool = header.school;
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }

      // Section headers
      if (/^New assignments?/i.test(line)) {
        currentSection = "assignments";
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }
      if (/^New materials?/i.test(line)) {
        currentSection = "materials";
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }
      if (/^New announcements?/i.test(line) || /^Class activity/i.test(line)) {
        currentSection = "announcements";
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }
      if (/^Missing work/i.test(line) || /^Missing from/i.test(line)) {
        currentSection = "missing_work";
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }
      if (/^Due next week/i.test(line) || /^Due this week/i.test(line)) {
        currentSection = "due_overview";
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }

      // Summary-style compact line in "Due next week" or "Missing work": "Course - Due Friday, Oct 16"
      const compactDueMatch = line.match(/^(.+?)\s*[-–]\s*(Due\s+.+)$/i);
      if (compactDueMatch && pendingTitle && (currentSection === "due_overview" || currentSection === "missing_work")) {
        const coursePart = compactDueMatch[1].trim();
        const code = this.extractOntarioCourseCode(coursePart);
        if (code) {
          currentCourseCode = code;
          currentCourseName = ONTARIO_COURSE_NAMES[code] || coursePart;
        } else if (coursePart.length > 2) {
          currentCourseName = coursePart;
        }
        pendingDueDate = compactDueMatch[2].trim();
        pushClassroomItem("");
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }

      // Standalone Due Date line: 'Due Sep 11', 'Due Friday', 'Due Oct 18, 11:59 PM'
      const dueMatch = line.match(/^Due\s+(.+)$/i);
      if (dueMatch) {
        pendingDueDate = dueMatch[0].trim();
        continue;
      }

      // 'Posted on ... by [Teacher]'
      const postedMatch = line.match(/Posted on (.*?) by ([\w\s\.\-']+)$/i);
      if (postedMatch) {
        pushClassroomItem(postedMatch[2].trim());
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }

      // If next line is a section header ("New assignments" / "New materials"), treat this line as a plain course title!
      const nextLine = lines[i + 1] || "";
      if (/^(?:New assignments?|New materials?|New announcements?)/i.test(nextLine) && line.length < 75) {
        currentCourseName = line;
        currentCourseCode = this.extractOntarioCourseCode(line);
        currentCourseSection = line;
        const lineSchool = this.detectSchool(line, "", "", date, detectedChild.id);
        if (lineSchool.id !== "ugdsb") currentSchool = lineSchool;
        pendingTitle = "";
        pendingDueDate = "";
        pendingDesc = [];
        continue;
      }

      if (!pendingTitle) {
        if (!line.includes("Posted on") && !line.startsWith("Weekly summary") && !line.startsWith("Daily summary") && line.length < 100) {
          pendingTitle = line;
        }
      } else {
        pendingDesc.push(line);
      }
    }

    return items;
  }

  // Main parsing function
  parseEmail(email) {
    const { id, subject = "", body = "", sender = "", date = new Date().toISOString() } = email;
    const detectedChild = this.identifyChild(subject, body, sender, date);
    const detectedSchool = this.detectSchool(subject, body, sender, date, detectedChild.id);

    // Attach detected metadata back onto email object for caller convenience
    email.childId = detectedChild.id;
    email.schoolId = detectedSchool.id;
    email.schoolName = detectedSchool.name;
    email.schoolShortName = detectedSchool.shortName;

    // If Google Classroom Guardian Summary (Weekly OR Daily), run specialized parser first
    const isClassroomDigest =
      /(?:weekly|daily|guardian)\s+summary\s+for/i.test(subject) ||
      (sender.toLowerCase().includes("classroom") && subject.toLowerCase().includes("summary"));

    if (isClassroomDigest) {
      const gcItems = this.parseGoogleClassroomSummary(email, detectedChild, detectedSchool);
      if (gcItems && gcItems.length > 0) {
        return gcItems;
      }
    }

    const teacher = this.detectTeacher(sender, body, detectedSchool);
    const overallCourse = this.detectCourse(`${subject} ${body}`, detectedChild.id, detectedSchool.shortName);
    const overallCourseCode = this.extractOntarioCourseCode(`${subject} ${body}`);
    const overallRoom = this.extractRoom(`${subject} ${body}`, overallCourseCode, detectedSchool.id);

    const items = [];
    const lines = body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const rawSegments = [];
    let currentSegment = [];

    for (const line of lines) {
      const isBullet = /^(\d+[\.\)]|[-*•])\s+/.test(line);
      const isHeader = /^[A-Z][A-Za-z0-9\s\/\-\#]{3,45}:$/.test(line);

      if ((isBullet || isHeader) && currentSegment.length > 0) {
        rawSegments.push(currentSegment.join(" "));
        currentSegment = [line];
      } else {
        currentSegment.push(line);
      }
    }
    if (currentSegment.length > 0) {
      rawSegments.push(currentSegment.join(" "));
    }

    const actionableKeywords = [
      "due", "quiz", "test", "exam", "lab", "homework", "hw", "project", "essay", "assignment",
      "outline", "read", "problem", "worksheet", "fee", "permission slip", "progress report",
      "report card", "dismissal", "pa day", "pd day", "conference", "parent-teacher", "tickets",
      "registration", "reminder", "sign", "scheduled", "policy", "electronic", "device",
      "cellphone", "phone", "guideline", "rules", "conduct", "schoolcash", "school cash", "attendance"
    ];

    let itemIndex = 1;
    for (const seg of rawSegments) {
      const lower = seg.toLowerCase();
      const hasAction = actionableKeywords.some(kw => lower.includes(kw));

      if (hasAction && seg.length > 15 && seg.length < 600) {
        let itemChild = detectedChild;
        if (detectedChild.id === "both") {
          if (/\bsimon\b|\bgrade 9\b|\b9th\b|\bfreshman\b|\bwestside\b|\bwss\b/i.test(lower)) {
            itemChild = { id: "simon", name: "Simon CairnsHall", grade: "Grade 9" };
          } else if (/\bjosie\b|\bgrade 11\b|\b11th\b|\bjunior\b|\bedhs\b|\berin district\b/i.test(lower)) {
            itemChild = { id: "josie", name: "Josie CairnsHall", grade: "Grade 11" };
          }
        }

        const itemSchool = this.detectSchool(seg, "", sender, date, itemChild.id);
        const itemType = this.detectItemType(seg);
        const itemCourseCode = this.extractOntarioCourseCode(seg) || overallCourseCode;
        const itemCourse = this.detectCourse(seg, itemChild.id, itemSchool.shortName) || overallCourse;
        const itemRoom = this.extractRoom(seg, itemCourseCode, itemSchool.id) || overallRoom;
        const dueInfo = this.extractDueDate(seg, date);

        let cleanTitle = seg
          .replace(/^(\d+[\.\)]|[-*•])\s+/, "")
          .replace(/^(Key deliverables|Homework|Note|Reminder|Please note|Important):?\s*/i, "");

        const policyMatch = cleanTitle.match(/^([A-Za-z0-9\s]{4,35}Policy)\b/i);
        if (policyMatch) {
          cleanTitle = policyMatch[1].trim();
        } else {
          const titleMatch = cleanTitle.match(/^([^:\.\?]{5,60})[:\.\?]/);
          if (titleMatch && titleMatch[1]) {
            cleanTitle = titleMatch[1].trim();
          } else {
            cleanTitle = cleanTitle.substring(0, 58).trim();
          }
        }

        const isActionReq = itemType === "action_required";
        const urgency = (dueInfo.daysDiff <= 2 || isActionReq) ? "urgent" : (dueInfo.daysDiff <= 7 ? "upcoming" : "later");

        items.push({
          id: `item-${Date.now()}-${itemIndex++}`,
          childId: itemChild.id,
          childName: itemChild.name,
          childGrade: isActionReq ? "Parents Action" : itemChild.grade,
          schoolId: itemSchool.id,
          schoolName: itemSchool.name,
          schoolShortName: itemSchool.shortName,
          title: cleanTitle,
          course: itemCourse,
          courseCode: itemCourseCode,
          teacher,
          room: itemRoom,
          type: itemType,
          dueDate: dueInfo.iso,
          dueText: dueInfo.display,
          description: seg.trim(),
          urgency,
          status: "pending",
          completedAt: null,
          sourceEmailId: id,
          sourceEmailSubject: subject,
          actionRequired: isActionReq
        });
      }
    }

    // If no distinct segments were picked up, generate a single summary item
    if (items.length === 0 && subject) {
      const itemType = this.detectItemType(`${subject} ${body}`);
      const dueInfo = this.extractDueDate(body, date);
      items.push({
        id: `item-${Date.now()}-1`,
        childId: detectedChild.id,
        childName: detectedChild.name,
        childGrade: itemType === "action_required" ? "Parents Action" : detectedChild.grade,
        schoolId: detectedSchool.id,
        schoolName: detectedSchool.name,
        schoolShortName: detectedSchool.shortName,
        title: subject.substring(0, 70),
        course: overallCourse,
        courseCode: overallCourseCode,
        teacher,
        room: overallRoom,
        type: itemType,
        dueDate: dueInfo.iso,
        dueText: dueInfo.display,
        description: body.trim().substring(0, 1200),
        urgency: dueInfo.daysDiff <= 2 ? "urgent" : "upcoming",
        status: "pending",
        completedAt: null,
        sourceEmailId: id,
        sourceEmailSubject: subject,
        actionRequired: itemType === "action_required"
      });
    }

    return items;
  }
}
