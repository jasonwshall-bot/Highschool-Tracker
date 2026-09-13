// Smart Parser for High School Teacher & District Emails

export class SchoolEmailParser {
  constructor(kids = []) {
    this.kids = kids;
  }

  setKids(kids) {
    this.kids = kids;
  }

  // Detect language: French, English, or Bilingual
  detectLanguage(text = "") {
    const t = text.toLowerCase();
    const frenchWords = [
      "le", "la", "les", "un", "une", "des", "du", "de", "dans", "pour", "avec", "sur",
      "ce", "cette", "ces", "qui", "que", "dont", "où", "est", "sont", "être", "avoir",
      "fait", "faire", "cours", "prof", "salut", "bonjour", "semestre", "tâche", "tâches",
      "devoirs", "examen", "lecture", "écoute", "rédaction", "français", "géographie",
      "lundi", "mardi", "mercredi", "jeudi", "vendredi", "septembre", "octobre", "mai", "juin",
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

    if (frScore >= 2 && enScore >= 2) return 'bilingual';
    if (frScore >= 2) return 'fr';
    return 'en';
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

  // Detect which child the email relates to
  identifyChild(subject = "", body = "", sender = "") {
    const text = `${subject} ${body} ${sender}`.toLowerCase();

    let simonScore = 0;
    let josieScore = 0;

    // Check Simon keywords
    const simonKeywords = [
      "simon", "simon cairnshall", "simon cairnhall", "cairnshall", "cairnhall",
      "freshman", "9th grade", "grade 9", "biology", "english 9",
      "algebra 1", "world history", "spanish 1", "crawford", "patel", "vance"
    ];
    for (const kw of simonKeywords) {
      const regex = new RegExp(`\\b${kw}\\b`, "i");
      if (regex.test(text)) simonScore += (kw.includes("simon") || kw.includes("cairn") ? 6 : 2);
    }

    // Check Josie keywords
    const josieKeywords = [
      "josie", "josie cairnshall", "josie cairnhall", "cairnshall", "cairnhall",
      "junior", "11th grade", "grade 11", "ap chem", "ap chemistry",
      "apush", "ap us history", "pre-calc", "pre-calculus", "ap english", "ap lang",
      "spanish 3", "henderson", "miller", "zhang", "bennett"
    ];
    for (const kw of josieKeywords) {
      const regex = new RegExp(`\\b${kw}\\b`, "i");
      if (regex.test(text)) josieScore += (kw.includes("josie") || kw.includes("cairn") ? 6 : 2);
    }

    // Direct subject match for Google Classroom digests
    const lowerSub = subject.toLowerCase();
    if (lowerSub.includes("weekly summary for josie") || lowerSub.includes("summary for josie")) {
      return { id: "josie", name: "Josie CairnsHall", grade: "Grade 11" };
    }
    if (lowerSub.includes("weekly summary for simon") || lowerSub.includes("summary for simon")) {
      return { id: "simon", name: "Simon CairnHall", grade: "Grade 9" };
    }

    // School-wide / both keywords
    const schoolWide = ["all families", "all students", "oakridge high school community", "bulletin", "conferences"];
    const isSchoolWide = schoolWide.some(kw => text.includes(kw));

    if (simonScore > 0 && josieScore > 0) {
      // Both kids are mentioned
      return { id: "both", name: "Family / Both", grade: "Simon & Josie" };
    } else if (simonScore > josieScore && simonScore >= 2) {
      return { id: "simon", name: "Simon", grade: "Grade 9" };
    } else if (josieScore > simonScore && josieScore >= 2) {
      return { id: "josie", name: "Josie", grade: "Grade 11" };
    } else if (isSchoolWide) {
      return { id: "both", name: "Family / Both", grade: "High School Wide" };
    }

    // Default fallback
    return { id: "both", name: "Family / Both", grade: "High School Wide" };
  }

  // Identify course / subject
  detectCourse(text = "", defaultChildId = "both") {
    const t = text.toLowerCase();
    const courseMap = [
      { name: "Grade 11 Functions (MCR3U)", keywords: ["mcr3u", "functions", "welcome to grade 11 functions"] },
      { name: "Grade 11 Chemistry (SCH3U)", keywords: ["sch3u", "chemistry", "safety passport", "safety training"] },
      { name: "Grade 11 French Immersion (FIF3U)", keywords: ["fif3u", "immersion", "français"] },
      { name: "Grade 9 Geography (CGC1W)", keywords: ["cgc1w", "géographie", "sukhdeo"] },
      { name: "Grade 9 Exploring Tech (TGJ1O)", keywords: ["tgj1o", "technologies", "marc filion", "filion"] },
      { name: "Grade 10 History (CHC2D)", keywords: ["chc2d", "history", "rossier"] },
      { name: "AP Chemistry", keywords: ["ap chem", "ap chemistry", "chemistry", "titration", "henderson"] },
      { name: "AP US History", keywords: ["apush", "ap us history", "dbq", "revolutionary era", "miller"] },
      { name: "Pre-Calculus", keywords: ["pre-calc", "pre-calculus", "trigonometric", "trig", "zhang"] },
      { name: "AP English Language", keywords: ["ap lang", "ap english", "rhetorical", "bennett"] },
      { name: "Biology", keywords: ["biology", "cellular respiration", "photosynthesis", "patel"] },
      { name: "English 9", keywords: ["english 9", "lord of the flies", "crawford"] },
      { name: "World History", keywords: ["world history", "ancient civilizations", "mesopotamia", "vance"] },
      { name: "Algebra 1", keywords: ["algebra 1", "algebra", "ramirez"] },
      { name: "Spanish 1", keywords: ["spanish 1", "castillo"] },
      { name: "Spanish 3 Honors", keywords: ["spanish 3", "ortiz"] },
      { name: "Guidance & Counseling", keywords: ["guidance", "psat", "college board", "counselor"] },
      { name: "Freshman Advisory", keywords: ["freshman advisory", "science center", "field trip"] }
    ];

    for (const c of courseMap) {
      if (c.keywords.some(kw => t.includes(kw))) {
        return c.name;
      }
    }

    if (t.includes("principal") || t.includes("bulletin") || t.includes("dismissal") || t.includes("conference")) {
      return "School Announcement";
    }

    if (t.includes("policy") || t.includes("electronic device") || t.includes("cellphone") || t.includes("code of conduct")) {
      return "School Policy & Guidelines";
    }

    return defaultChildId === "josie" ? "General Academics (11th)" : (defaultChildId === "simon" ? "General Academics (9th)" : "School Communication");
  }

  // Detect teacher / sender
  detectTeacher(sender = "", body = "") {
    if (sender) {
      const match = sender.match(/^([^<]+)/);
      if (match && match[1].trim().length > 2 && !match[1].toLowerCase().includes("oakridge high school")) {
        return match[1].trim();
      }
    }
    // Check for inline mentions like "Mrs. Valade assumes no responsibility"
    const inlineTeacher = body.match(/(?:Mr\.|Ms\.|Mrs\.|Dr\.)\s+[A-Z][a-z]+/);
    if (inlineTeacher) {
      return inlineTeacher[0].trim();
    }
    const signatureMatch = body.match(/(?:Sincerely|Best|Warm regards|Thanks|Mr\.|Ms\.|Mrs\.|Dr\.)[\s,]+([A-Za-z\s]+)(?:\n|$)/i);
    if (signatureMatch && signatureMatch[1]) {
      return signatureMatch[1].trim().substring(0, 30);
    }
    return "Oakridge Faculty";
  }

  // Classify type
  detectItemType(text = "") {
    const t = text.toLowerCase();
    if (
      t.includes("policy") ||
      t.includes("guidelines") ||
      t.includes("guideline") ||
      t.includes("code of conduct") ||
      t.includes("rules") ||
      t.includes("electronic device") ||
      t.includes("cellphone") ||
      t.includes("cell phone") ||
      t.includes("dress code") ||
      t.includes("handbook") ||
      t.includes("academic integrity") ||
      t.includes("syllabus policy")
    ) {
      return "policy";
    }
    if (
      t.includes("permission slip") ||
      t.includes("parent signature") ||
      t.includes("fee") ||
      t.includes("action required") ||
      t.includes("sign up for") ||
      t.includes("waiver") ||
      t.includes("register") ||
      t.includes("registration")
    ) {
      return "action_required";
    }
    if (
      t.includes("test") ||
      t.includes("quiz") ||
      t.includes("exam") ||
      t.includes("midterm") ||
      t.includes("psat") ||
      t.includes("assessment")
    ) {
      return "test_quiz";
    }
    if (
      t.includes("project") ||
      t.includes("lab report") ||
      t.includes("presentation") ||
      t.includes("poster") ||
      t.includes("essay") ||
      t.includes("draft") ||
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
      t.includes("activity sheet")
    ) {
      return "homework";
    }
    return "announcement";
  }

  // Extract relative target deadline
  extractDueDate(text = "") {
    const t = text.toLowerCase();
    const now = new Date();
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

    // Check for policy / ongoing rules
    if (t.includes("policy") || t.includes("guideline") || t.includes("code of conduct") || t.includes("electronic device")) {
      const ongoingDate = new Date();
      ongoingDate.setFullYear(ongoingDate.getFullYear() + 1);
      return {
        iso: ongoingDate.toISOString(),
        display: "Active Policy • In Effect",
        daysDiff: 0
      };
    }

    // Check for "today"
    if (t.includes("today") || t.includes("tonight")) {
      const d = new Date();
      d.setHours(23, 59, 0, 0);
      return {
        iso: d.toISOString(),
        display: "Today at 11:59 PM",
        daysDiff: 0
      };
    }

    // Check for "tomorrow"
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

    // Check for "next [day]" or "this [day]" or "due [day]"
    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const dayName = dayNames[dayIdx];
      const matchThis = new RegExp(`(?:this|due|by|on)\\s+${dayName}`, "i").test(t);
      const matchNext = new RegExp(`next\\s+${dayName}`, "i").test(t);

      if (matchNext || matchThis) {
        const currentDay = now.getDay();
        let diff = dayIdx - currentDay;
        if (matchNext) {
          diff += 7;
        } else if (diff <= 0) {
          diff += 7;
        }

        const target = new Date();
        target.setDate(target.getDate() + diff);
        const isTimeSpecified = t.includes("11:59") || t.includes("midnight");
        target.setHours(isTimeSpecified ? 23 : 15, isTimeSpecified ? 59 : 0, 0, 0);

        const capDay = dayName.charAt(0).toUpperCase() + dayName.slice(1);
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const timeLabel = isTimeSpecified ? "11:59 PM" : (target.getHours() < 12 ? "Morning" : "End of Day");

        return {
          iso: target.toISOString(),
          display: diff <= 1 ? (diff === 0 ? "Today" : "Tomorrow") : `${capDay}, ${months[target.getMonth()]} ${target.getDate()} (${timeLabel})`,
          daysDiff: diff
        };
      }
    }

    // Default: in 3 days
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 3);
    fallback.setHours(23, 59, 0, 0);
    return {
      iso: fallback.toISOString(),
      display: "In 3 days",
      daysDiff: 3
    };
  }

  // Specialized parser for Google Classroom / School Weekly Summaries
  parseGoogleClassroomSummary(email, detectedChild) {
    const { id, subject = "", body = "" } = email;

    // 1. Remove footers & system noise
    let text = body.split(/Don\'?t see a class\?/i)[0];
    text = text.split(/Forward to only those you trust/i)[0];
    text = text.split(/Google LLC/i)[0];
    text = text.split(/BODY\[HEADER\.FIELDS/i)[0];
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "\n");

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];
    const seenTitles = new Set();

    const courseNames = {
      'MCR3U': 'Grade 11 Functions (MCR3U)',
      'SCH3U': 'Grade 11 Chemistry (SCH3U)',
      'FIF3U': 'Grade 11 French Immersion (FIF3U)',
      'CGC1W': 'Grade 9 Canadian Geography (CGC1W)',
      'TGJ1O': 'Grade 9 Exploring Technologies (TGJ1O)',
      'CHC2D': 'Grade 10 History (CHC2D)',
      'FIF2D': 'Grade 10 French (FIF2D)',
      'GLC2O': 'Grade 10 Careers (GLC2O)'
    };

    const courseTeachers = {
      'MCR3U': 'Lily Valade',
      'SCH3U': 'Megan Millen',
      'FIF3U': 'Laura Ovington',
      'CGC1W': 'Ashley Sukhdeo',
      'TGJ1O': 'Marc Filion',
      'CHC2D': 'Justin Rossier',
      'FIF2D': 'Ashley Sukhdeo',
      'GLC2O': 'Justin Rossier'
    };

    let currentCourseCode = '';
    let currentCourseName = detectedChild.id === 'simon' ? 'Grade 9 Canadian Geography (CGC1W)' : 'Grade 11 Functions (MCR3U)';
    let currentSection = '';
    let pendingTitle = '';
    let pendingDueDate = '';
    let pendingDesc = [];
    let itemCounter = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Match course header like MCR3U_A_EDHS_2627 or CGC1W_FB_EDHS_2627
      const courseMatch = line.match(/^([A-Z0-9]{5,6})_[A-Z0-9_]+/);
      if (courseMatch) {
        currentCourseCode = courseMatch[1];
        currentCourseName = courseNames[currentCourseCode] || currentCourseCode;
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }

      // Section headers
      if (/^New assignments?/i.test(line)) {
        currentSection = 'assignments';
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }
      if (/^New materials?/i.test(line)) {
        currentSection = 'materials';
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }
      if (/^New announcements?/i.test(line)) {
        currentSection = 'announcements';
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }
      if (/^Missing work/i.test(line) || /^Missing from/i.test(line)) {
        currentSection = 'missing_work';
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }
      if (/^Due next week/i.test(line) || /^Due this week/i.test(line)) {
        currentSection = 'due_overview';
        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }

      // Check for Due Date line: 'Due Sep 11' or 'Due Jun 15'
      const dueMatch = line.match(/^Due\s+([A-Za-z]+\s+\d+)/i);
      if (dueMatch) {
        pendingDueDate = dueMatch[0];
        continue;
      }

      // Check for 'Posted on ... by [Teacher]'
      const postedMatch = line.match(/Posted on (.*?) by ([\w\s\.\-]+)$/i);
      if (postedMatch) {
        const teacher = postedMatch[2].trim() || courseTeachers[currentCourseCode] || 'EDHS Faculty';
        const dateStr = postedMatch[1].trim();

        if (pendingTitle && pendingTitle.length > 2 && !pendingTitle.startsWith('Weekly summary')) {
          let cleanTitle = pendingTitle.trim();
          if (cleanTitle.startsWith('👋 WELCOME')) cleanTitle = 'Course Outline Review & Parent Agreement';
          if (cleanTitle.startsWith('Salut tout le monde')) cleanTitle = 'Course Welcome & Salle 254 Info';

          // Classify item
          const lowerTitle = cleanTitle.toLowerCase();
          const isMissing = currentSection === 'missing_work' || lowerTitle.includes('missing work') || lowerTitle.includes('missing from');
          const isPolicy = lowerTitle.includes('policy') || lowerTitle.includes('norms') || lowerTitle.includes('code of conduct');
          const isAction = lowerTitle.includes('parent') || lowerTitle.includes('safety training') || lowerTitle.includes('safety passport') || lowerTitle.includes('course outline') || lowerTitle.includes('survey') || lowerTitle.includes('permission');
          const isDailyAnnouncement = /^(lundi|mardi|mercredi|jeudi|vendredi|friday|monday|tuesday|wednesday|thursday)\b/i.test(cleanTitle) || cleanTitle.toLowerCase().startsWith('welcome to');

          let type = 'homework';
          if (isMissing) type = 'missing_work';
          else if (isPolicy) type = 'policy';
          else if (isAction) type = 'action_required';
          else if (isDailyAnnouncement || currentSection === 'announcements' || currentSection === 'materials') {
            type = (lowerTitle.includes('review') || lowerTitle.includes('figures') || lowerTitle.includes('warm up') || lowerTitle.includes('exercise')) ? 'homework' : 'announcement';
          }

          // Detect room & location
          let room = '';
          const combinedLower = `${cleanTitle} ${pendingDesc.join(' ')}`.toLowerCase();
          if (combinedLower.includes('salle 254')) room = 'Salle 254';
          else if (combinedLower.includes('room 223') || currentCourseCode === 'SCH3U') room = 'Room 223 (Chemistry Lab)';
          else if (combinedLower.includes('room 108') || currentCourseCode === 'FIF3U') room = 'Room 108';
          else if (currentCourseCode === 'MCR3U') room = 'Room 106';
          else if (currentCourseCode === 'CGC1W') room = 'Salle 254';
          else if (currentCourseCode === 'TGJ1O') room = 'Tech Wing / Rm 112';

          // Format due date
          let dueDisplay = pendingDueDate || (isPolicy ? 'Active Policy • In Effect' : 'Course Resource • In Effect');
          let dueDateIso = new Date(Date.now() + 7 * 86400000).toISOString();
          if (pendingDueDate) {
            const parsedDue = new Date(`${pendingDueDate.replace('Due ', '')} 2026`);
            if (!isNaN(parsedDue.getTime())) {
              dueDateIso = parsedDue.toISOString();
            }
          }

          const combinedText = `${cleanTitle} ${pendingDesc.join(' ')}`;
          const lang = this.detectLanguage(combinedText);
          const isImmersionCourse = currentCourseCode.startsWith('FIF') || currentCourseCode.startsWith('CGC') || currentCourseName.includes('French') || currentCourseName.includes('Géographie');
          const isFrenchImmersion = isImmersionCourse || lang === 'fr' || lang === 'bilingual';

          // Normalized key for cross-language deduplication
          const normTitle = this.normalizeTitleKey(cleanTitle);
          const dedupKey = `${detectedChild.id}:${currentCourseName}:${normTitle}`;

          if (seenTitles.has(dedupKey)) {
            // Check if existing item can be enriched into a bilingual item
            const existingItem = items.find(it => `${it.childId}:${it.course}:${this.normalizeTitleKey(it.title)}` === dedupKey);
            if (existingItem && existingItem.title !== cleanTitle) {
              if (existingItem.language !== lang) {
                existingItem.title = `${existingItem.title} • ${cleanTitle}`;
                existingItem.language = 'bilingual';
                existingItem.isFrenchImmersion = true;
                if (pendingDesc.length > 0) {
                  existingItem.description += ' | ' + pendingDesc.join(' ').substring(0, 150);
                }
              }
            }
          } else {
            seenTitles.add(dedupKey);

            // Parent English helper note for French immersion tasks
            let parentNote = '';
            const lowerC = cleanTitle.toLowerCase();
            if (lowerC.includes('manie musicale')) parentNote = ' [French Music & Culture Project]';
            else if (lowerC.includes('salle 254')) parentNote = ' [Room 254 Location]';
            else if (lowerC.includes('passé composé') || lowerC.includes('dr mrs v')) parentNote = ' [French Grammar & Past Tense Review]';
            else if (lowerC.includes('liaisons canadiennes')) parentNote = ' [Geography Textbook]';
            else if (lowerC.includes('ibrahim')) parentNote = ' [Literature Reading & Excerpt]';

            items.push({
              id: `item-${Date.now()}-${itemCounter++}`,
              childId: detectedChild.id,
              childName: detectedChild.name,
              childGrade: detectedChild.grade,
              title: (cleanTitle.length > 70 ? cleanTitle.substring(0, 70) + '...' : cleanTitle) + parentNote,
              course: currentCourseName,
              teacher: teacher,
              room: room,
              type: type,
              isMissing: isMissing,
              language: lang,
              isFrenchImmersion: isFrenchImmersion,
              dueDate: dueDateIso,
              dueText: dueDisplay,
              description: pendingDesc.join(' ').substring(0, 300) || `${cleanTitle} posted by ${teacher} in ${currentCourseName}`,
              urgency: isMissing ? 'critical' : (isPolicy || isAction ? 'urgent' : (type === 'homework' ? 'urgent' : 'upcoming')),
              status: 'pending',
              completedAt: null,
              sourceEmailId: id,
              sourceEmailSubject: subject,
              actionRequired: isAction
            });
          }
        }

        pendingTitle = '';
        pendingDueDate = '';
        pendingDesc = [];
        continue;
      }

      // If we don't have a title yet, set pendingTitle
      if (!pendingTitle) {
        if (!line.includes('Posted on') && !line.startsWith('Weekly summary') && line.length < 90) {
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
    const detectedChild = this.identifyChild(subject, body, sender);

    // If Google Classroom Weekly Summary, run specialized parser first
    if (subject.toLowerCase().includes("weekly summary for")) {
      const gcItems = this.parseGoogleClassroomSummary(email, detectedChild);
      if (gcItems && gcItems.length > 0) {
        return gcItems;
      }
    }

    const teacher = this.detectTeacher(sender, body);
    const overallCourse = this.detectCourse(`${subject} ${body}`, detectedChild.id);

    const items = [];

    // Split body into potential actionable segments
    // Look for numbered items (1. 2.), bullet points (- , *), or clear header blocks
    const lines = body.split("\n").map(l => l.trim()).filter(Boolean);
    const rawSegments = [];
    let currentSegment = [];

    for (const line of lines) {
      const isBullet = /^(\d+[\.\)]|[-*•])\s+/.test(line);
      const isHeader = /^[A-Z][A-Za-z0-9\s\/\-\#]{3,40}:$/.test(line);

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

    // Filter segments for school actionability
    const actionableKeywords = [
      "due", "quiz", "test", "exam", "lab", "homework", "hw", "project", "essay",
      "outline", "read", "problem", "worksheet", "fee", "permission slip",
      "dismissal", "conference", "tickets", "registration", "reminder", "sign", "scheduled",
      "policy", "electronic", "device", "cellphone", "phone", "guideline", "rules", "conduct"
    ];

    let itemIndex = 1;
    for (const seg of rawSegments) {
      const lower = seg.toLowerCase();
      const hasAction = actionableKeywords.some(kw => lower.includes(kw));

      if (hasAction && seg.length > 15 && seg.length < 500) {
        // Child check specifically for this item if email has both
        let itemChild = detectedChild;
        if (detectedChild.id === "both") {
          if (lower.includes("simon") || lower.includes("9th") || lower.includes("freshman")) {
            itemChild = { id: "simon", name: "Simon", grade: "Grade 9" };
          } else if (lower.includes("josie") || lower.includes("11th") || lower.includes("junior")) {
            itemChild = { id: "josie", name: "Josie", grade: "Grade 11" };
          }
        }

        const itemType = this.detectItemType(seg);
        const itemCourse = this.detectCourse(seg, itemChild.id) || overallCourse;
        const dueInfo = this.extractDueDate(seg);

        // Derive clean title
        let cleanTitle = seg
          .replace(/^(\d+[\.\)]|[-*•])\s+/, "")
          .replace(/^(Key deliverables|Homework|Note|Reminder|Please note|Important):?\s*/i, "");

        const policyMatch = cleanTitle.match(/^([A-Za-z0-9\s]{4,35}Policy)\b/i);
        if (policyMatch) {
          cleanTitle = policyMatch[1].trim();
        } else {
          const titleMatch = cleanTitle.match(/^([^:\.\?]{5,55})[:\.\?]/);
          if (titleMatch && titleMatch[1]) {
            cleanTitle = titleMatch[1].trim();
          } else {
            cleanTitle = cleanTitle.substring(0, 50).trim();
          }
        }

        const isActionReq = itemType === "action_required";
        const urgency = (dueInfo.daysDiff <= 2 || isActionReq) ? "urgent" : (dueInfo.daysDiff <= 7 ? "upcoming" : "later");

        items.push({
          id: `item-${Date.now()}-${itemIndex++}`,
          childId: itemChild.id,
          childName: itemChild.name,
          childGrade: isActionReq ? "Parents Action" : itemChild.grade,
          title: cleanTitle,
          course: itemCourse,
          teacher: teacher,
          type: itemType,
          dueDate: dueInfo.iso,
          dueText: dueInfo.display,
          description: seg.length > 300 ? seg.substring(0, 300) + "..." : seg,
          urgency: urgency,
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
      const dueInfo = this.extractDueDate(body);
      items.push({
        id: `item-${Date.now()}-1`,
        childId: detectedChild.id,
        childName: detectedChild.name,
        childGrade: itemType === "action_required" ? "Parents Action" : detectedChild.grade,
        title: subject.substring(0, 60),
        course: overallCourse,
        teacher: teacher,
        type: itemType,
        dueDate: dueInfo.iso,
        dueText: dueInfo.display,
        description: body.substring(0, 250),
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
