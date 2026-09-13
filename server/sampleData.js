// Sample data with realistic high school communications for Simon (Grade 9) and Josie (Grade 11)

function getRelativeDate(daysFromNow, hour = 17, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function formatDisplayDate(daysFromNow, timeStr = "11:59 PM") {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dayName = days[d.getDay()];
  const monthName = months[d.getMonth()];
  const dateNum = d.getDate();
  
  if (daysFromNow === 0) return `Today at ${timeStr}`;
  if (daysFromNow === 1) return `Tomorrow at ${timeStr}`;
  if (daysFromNow < 7) return `${dayName}, ${monthName} ${dateNum} (${timeStr})`;
  return `${dayName}, ${monthName} ${dateNum}`;
}

export const initialKids = [
  {
    id: "simon",
    name: "Simon",
    grade: "Grade 9 (Freshman)",
    avatar: "🎓",
    color: "#3b82f6", // Electric Blue
    courses: [
      { name: "English 9", teacher: "Mr. Crawford", email: "jcrawford@oakridgehs.edu" },
      { name: "Biology", teacher: "Dr. Patel", email: "spatel@oakridgehs.edu" },
      { name: "Algebra 1", teacher: "Ms. Ramirez", email: "mramirez@oakridgehs.edu" },
      { name: "World History", teacher: "Mrs. Vance", email: "rvance@oakridgehs.edu" },
      { name: "Spanish 1", teacher: "Sr. Castillo", email: "rcastillo@oakridgehs.edu" },
      { name: "PE & Health", teacher: "Coach Taylor", email: "mtaylor@oakridgehs.edu" }
    ],
    keywords: ["Simon", "Freshman", "9th Grade", "Biology", "English 9", "Algebra 1", "World History", "Spanish 1"]
  },
  {
    id: "josie",
    name: "Josie",
    grade: "Grade 11 (Junior)",
    avatar: "🔬",
    color: "#8b5cf6", // Purple / Violet
    courses: [
      { name: "AP Chemistry", teacher: "Ms. Henderson", email: "ehenderson@oakridgehs.edu" },
      { name: "AP US History", teacher: "Mr. Miller", email: "dmiller@oakridgehs.edu" },
      { name: "Pre-Calculus", teacher: "Mrs. Zhang", email: "lzhang@oakridgehs.edu" },
      { name: "AP English Language", teacher: "Dr. Bennett", email: "abennett@oakridgehs.edu" },
      { name: "Spanish 3 Honors", teacher: "Sra. Ortiz", email: "mortiz@oakridgehs.edu" },
      { name: "Intro to Computer Science", teacher: "Mr. Lin", email: "klin@oakridgehs.edu" }
    ],
    keywords: ["Josie", "Junior", "11th Grade", "AP Chem", "AP Chemistry", "APUSH", "AP US History", "Pre-Calculus", "AP Lang", "Spanish 3"]
  }
];

export const sampleEmails = [
  {
    id: "em-001",
    sender: "Ms. Henderson <ehenderson@oakridgehs.edu>",
    subject: "AP Chemistry: Week 4 Syllabus, Titration Lab & Unit 3 Exam Notice",
    date: new Date(Date.now() - 3600000 * 6).toISOString(),
    recipient: "parents-apchem@oakridgehs.edu",
    body: `Hello AP Chem Families and Students,

Hope you all had a restful weekend! Here are the core academic milestones for Josie and our AP Chemistry period this coming week:

1. Acid/Base Titration Lab Report:
Students must submit their formal lab calculations, error analysis, and graph through Canvas by Thursday at 11:59 PM. Late reports will receive a 10% penalty per day.

2. Problem Set #4 (Equilibrium Constants):
Complete problems 14-38 on page 182. Due Friday in class.

3. Unit 3 Exam Alert:
Mark your calendars: Our comprehensive Unit 3 Exam covering Thermodynamics and Kinetics is scheduled for next Tuesday. Review sessions will be held after school on Monday.

Please ensure students bring their scientific calculators every day this week.

Warm regards,
Ms. Emily Henderson
Science Dept Chair, Oakridge High School`
  },
  {
    id: "em-002",
    sender: "Dr. Sanjay Patel <spatel@oakridgehs.edu>",
    subject: "Biology 9: Cellular Respiration Lab & Quiz Announcement",
    date: new Date(Date.now() - 3600000 * 14).toISOString(),
    recipient: "freshman-bio@oakridgehs.edu",
    body: `Dear 9th Grade Biology Parents and Students,

Welcome to Week 4! We are exploring cellular respiration and photosynthesis.

Key deliverables for Simon and classmates this week:
- Cellular Respiration Activity Sheet: Due this Wednesday at the start of class.
- Chapter 6 Vocabulary & Diagram Quiz: Scheduled for this Friday. Quizlet link has been shared on Google Classroom.
- Safety Reminder: We have a hands-on yeast lab on Thursday. Students must wear closed-toe shoes and tie long hair back to participate.

Feel free to reach out if Simon needs extra help during Tuesday tutorial period!

Best,
Dr. Patel`
  },
  {
    id: "em-003",
    sender: "Oakridge Administration <principal@oakridgehs.edu>",
    subject: "Principal's Weekly Bulletin: Early Dismissal, Conferences & Homecoming Info",
    date: new Date(Date.now() - 3600000 * 26).toISOString(),
    recipient: "all-families@oakridgehs.edu",
    body: `Dear Oakridge High School Community,

Here is your weekly school-wide bulletin for the week ahead:

1. Early Dismissal (Minimum Day):
This Wednesday is a staff professional development day. All students (both 9th and 11th graders) will be dismissed at 1:15 PM. Buses will run on the early schedule.

2. Fall Parent-Teacher Conferences:
Registration is now open in the Parent Portal. Please sign up for 10-minute conference slots with your student's teachers before Friday, Sept 25.

3. Homecoming Dance Tickets:
Tickets go on sale online starting Monday. Guest passes must be signed and turned in to the dean's office by next Thursday.

Thank you for your ongoing partnership!
Dr. Marcus Ward
Principal, Oakridge High School`
  },
  {
    id: "em-004",
    sender: "Mrs. Rachel Vance <rvance@oakridgehs.edu>",
    subject: "World History 9: Ancient Civilizations Research Project & Timeline",
    date: new Date(Date.now() - 3600000 * 32).toISOString(),
    recipient: "simon-parents@gmail.com",
    body: `Hi Simon's Parents,

I wanted to share details regarding our major term project for 9th Grade World History:

- Ancient Civilizations Research Project:
Students have chosen their civilization (Egypt, Mesopotamia, or Indus Valley). The thesis statement and 3 primary sources are due this Friday. The final visual presentation poster board will be due next Wednesday.

- Homework tonight:
Read pages 94-102 and answer discussion questions 1-5. Due tomorrow Tuesday.

Simon is participating very nicely in our group debates!

Sincerely,
Mrs. Rachel Vance`
  },
  {
    id: "em-005",
    sender: "Mr. David Miller <dmiller@oakridgehs.edu>",
    subject: "AP US History: Chapter 8 DBQ Essay Outline Due Friday",
    date: new Date(Date.now() - 3600000 * 48).toISOString(),
    recipient: "apush-period3@oakridgehs.edu",
    body: `APUSH Students and Parents,

Quick update for Josie and our period 3 students:

- Document-Based Question (DBQ) Essay:
The annotated document outline for the Revolutionary Era DBQ is due this Friday by 11:59 PM on Canvas. Please refer to the AP historical rubric for thesis and sourcing criteria.

- Daily Reading:
Finish Chapter 8 sections 1-3 by Wednesday. Expect a quick 5-question reading check at the bell.

Mr. Miller`
  },
  {
    id: "em-006",
    sender: "Oakridge Guidance Dept <guidance@oakridgehs.edu>",
    subject: "ACTION REQUIRED: Junior Year PSAT/NMSQT Exam Registration & 9th Grade Field Trip Slips",
    date: new Date(Date.now() - 3600000 * 55).toISOString(),
    recipient: "parents@gmail.com",
    body: `Dear High School Parents,

Please note two critical time-sensitive administrative actions for your students:

1. For 11th Grade (Junior) Parents - Josie:
The PSAT/NMSQT exam will take place in October. To secure a test seat and college board booklet, parent registration and $25 exam fee must be submitted through the parent portal by next Monday.

2. For 9th Grade (Freshman) Parents - Simon:
The annual Freshman Science Center Field Trip permission slip and $15 transport waiver must be signed by a parent/guardian and returned to the homeroom teacher by this Friday.

Please let us know if you need financial assistance forms.

Oakridge Guidance Office`
  },
  {
    id: "em-007",
    sender: "Mrs. Linda Zhang <lzhang@oakridgehs.edu>",
    subject: "Pre-Calculus: Weekly Problem Set #5 & Quiz Preparation",
    date: new Date(Date.now() - 3600000 * 70).toISOString(),
    recipient: "precalc-fam@oakridgehs.edu",
    body: `Pre-Calculus Families,

Homework update for Josie:
- Trigonometric Identities Practice Set (Textbook p. 210, questions 1-27 odd): Due Wednesday in class.
- Trig Identities Partner Quiz will take place this Thursday. Students may bring one 3x5 index card of formulas.

Have a great week!
Mrs. Zhang`
  },
  {
    id: "em-008",
    sender: "Mrs. Valade <mvalade@oakridgehs.edu>",
    subject: "Oakridge High: Electronic Device Policy & Classroom Guidelines",
    date: new Date(Date.now() - 3600000 * 4).toISOString(),
    recipient: "parents-all@oakridgehs.edu",
    body: `Electronic Device Policy
There is a strict no phone policy during instructional time as well as when you are leaving the classroom for a washroom break. This is school policy.

Cellphones are brought to class at student's own risk of lost/stolen/damage. Mrs. Valade assumes no responsibility over your personal electronic devices. 

Please read the Electronic Devices Policy thoroughly.`
  }
];

// Generates initial parsed items from sample emails with realistic dynamic dates
export function generateInitialItems() {
  return [
    {
      id: "item-001",
      childId: "josie",
      childName: "Josie",
      childGrade: "Grade 11",
      title: "Acid/Base Titration Lab Report",
      course: "AP Chemistry",
      teacher: "Ms. Henderson",
      type: "project",
      dueDate: getRelativeDate(3, 23, 59),
      dueText: formatDisplayDate(3, "11:59 PM"),
      description: "Submit formal lab calculations, error analysis, and graph through Canvas. 10% penalty per day late.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-001",
      sourceEmailSubject: "AP Chemistry: Week 4 Syllabus, Titration Lab & Unit 3 Exam Notice",
      actionRequired: false
    },
    {
      id: "item-002",
      childId: "josie",
      childName: "Josie",
      childGrade: "Grade 11",
      title: "AP Chem Unit 3 Exam (Thermodynamics & Kinetics)",
      course: "AP Chemistry",
      teacher: "Ms. Henderson",
      type: "test_quiz",
      dueDate: getRelativeDate(8, 9, 0),
      dueText: formatDisplayDate(8, "9:00 AM"),
      description: "Comprehensive exam covering Thermodynamics and Kinetics. Review session after school on Monday.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-001",
      sourceEmailSubject: "AP Chemistry: Week 4 Syllabus, Titration Lab & Unit 3 Exam Notice",
      actionRequired: false
    },
    {
      id: "item-003",
      childId: "simon",
      childName: "Simon",
      childGrade: "Grade 9",
      title: "Cellular Respiration Activity Sheet",
      course: "Biology",
      teacher: "Dr. Patel",
      type: "homework",
      dueDate: getRelativeDate(2, 8, 30),
      dueText: formatDisplayDate(2, "8:30 AM"),
      description: "Exploration of cellular respiration and photosynthesis. Due at the start of class.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-002",
      sourceEmailSubject: "Biology 9: Cellular Respiration Lab & Quiz Announcement",
      actionRequired: false
    },
    {
      id: "item-004",
      childId: "simon",
      childName: "Simon",
      childGrade: "Grade 9",
      title: "Chapter 6 Vocab & Diagram Quiz",
      course: "Biology",
      teacher: "Dr. Patel",
      type: "test_quiz",
      dueDate: getRelativeDate(4, 10, 15),
      dueText: formatDisplayDate(4, "10:15 AM"),
      description: "Study Quizlet cards posted on Google Classroom. Closed-toe shoes also required for Thursday yeast lab.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-002",
      sourceEmailSubject: "Biology 9: Cellular Respiration Lab & Quiz Announcement",
      actionRequired: false
    },
    {
      id: "item-005",
      childId: "both",
      childName: "Family / Both",
      childGrade: "High School Wide",
      title: "Early Dismissal (Staff Development - 1:15 PM)",
      course: "School Announcement",
      teacher: "Principal Ward",
      type: "announcement",
      dueDate: getRelativeDate(2, 13, 15),
      dueText: formatDisplayDate(2, "1:15 PM"),
      description: "Minimum day for professional development. All 9th & 11th grade students dismissed at 1:15 PM. Buses on early schedule.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-003",
      sourceEmailSubject: "Principal's Weekly Bulletin: Early Dismissal, Conferences & Homecoming Info",
      actionRequired: false
    },
    {
      id: "item-006",
      childId: "both",
      childName: "Family / Both",
      childGrade: "Parents Action",
      title: "Sign up for Fall Parent-Teacher Conferences",
      course: "Administration",
      teacher: "Principal Ward",
      type: "action_required",
      dueDate: getRelativeDate(11, 23, 59),
      dueText: formatDisplayDate(11, "11:59 PM"),
      description: "Sign up for 10-minute conference slots with Simon and Josie's teachers in the Parent Portal.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-003",
      sourceEmailSubject: "Principal's Weekly Bulletin: Early Dismissal, Conferences & Homecoming Info",
      actionRequired: true
    },
    {
      id: "item-007",
      childId: "simon",
      childName: "Simon",
      childGrade: "Grade 9",
      title: "Ancient Civilizations Thesis & 3 Sources",
      course: "World History",
      teacher: "Mrs. Vance",
      type: "project",
      dueDate: getRelativeDate(4, 15, 0),
      dueText: formatDisplayDate(4, "3:00 PM"),
      description: "Submit thesis statement and 3 primary sources for chosen civilization. Final visual poster board due next Wednesday.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-004",
      sourceEmailSubject: "World History 9: Ancient Civilizations Research Project & Timeline",
      actionRequired: false
    },
    {
      id: "item-008",
      childId: "simon",
      childName: "Simon",
      childGrade: "Grade 9",
      title: "Read pp. 94-102 & Questions 1-5",
      course: "World History",
      teacher: "Mrs. Vance",
      type: "homework",
      dueDate: getRelativeDate(1, 8, 30),
      dueText: formatDisplayDate(1, "8:30 AM"),
      description: "Textbook reading on ancient river valley civilizations and answer discussion questions 1-5.",
      urgency: "urgent",
      status: "completed",
      completedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      sourceEmailId: "em-004",
      sourceEmailSubject: "World History 9: Ancient Civilizations Research Project & Timeline",
      actionRequired: false
    },
    {
      id: "item-009",
      childId: "josie",
      childName: "Josie",
      childGrade: "Grade 11",
      title: "Chapter 8 DBQ Essay Annotated Outline",
      course: "AP US History",
      teacher: "Mr. Miller",
      type: "project",
      dueDate: getRelativeDate(4, 23, 59),
      dueText: formatDisplayDate(4, "11:59 PM"),
      description: "Annotated document outline for Revolutionary Era DBQ on Canvas adhering to AP scoring rubric.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-005",
      sourceEmailSubject: "AP US History: Chapter 8 DBQ Essay Outline Due Friday",
      actionRequired: false
    },
    {
      id: "item-010",
      childId: "josie",
      childName: "Josie",
      childGrade: "Parents Action",
      title: "Register & Pay $25 Fee for PSAT/NMSQT Exam",
      course: "Guidance",
      teacher: "Oakridge Guidance",
      type: "action_required",
      dueDate: getRelativeDate(7, 17, 0),
      dueText: formatDisplayDate(7, "5:00 PM"),
      description: "Parent portal registration and payment for 11th Grade PSAT/NMSQT seat. Critical for National Merit qualification.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-006",
      sourceEmailSubject: "ACTION REQUIRED: Junior Year PSAT/NMSQT Exam Registration & 9th Grade Field Trip Slips",
      actionRequired: true
    },
    {
      id: "item-011",
      childId: "simon",
      childName: "Simon",
      childGrade: "Parents Action",
      title: "Sign & Return 9th Grade Science Field Trip Slip + $15 Fee",
      course: "Freshman Advisory",
      teacher: "Oakridge Guidance",
      type: "action_required",
      dueDate: getRelativeDate(4, 15, 0),
      dueText: formatDisplayDate(4, "3:00 PM"),
      description: "Parent signature required on science center transport waiver and $15 bus fee to homeroom teacher.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-006",
      sourceEmailSubject: "ACTION REQUIRED: Junior Year PSAT/NMSQT Exam Registration & 9th Grade Field Trip Slips",
      actionRequired: true
    },
    {
      id: "item-012",
      childId: "josie",
      childName: "Josie",
      childGrade: "Grade 11",
      title: "Trig Practice Set (p. 210 #1-27 odd)",
      course: "Pre-Calculus",
      teacher: "Mrs. Zhang",
      type: "homework",
      dueDate: getRelativeDate(2, 9, 30),
      dueText: formatDisplayDate(2, "9:30 AM"),
      description: "Complete textbook practice set on Trigonometric Identities. Bring formula index card for Thursday quiz.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-007",
      sourceEmailSubject: "Pre-Calculus: Weekly Problem Set #5 & Quiz Preparation",
      actionRequired: false
    },
    {
      id: "item-013",
      childId: "both",
      childName: "Family / Both",
      childGrade: "School Policy",
      title: "Electronic Device & Cellphone Policy",
      course: "School Policy & Guidelines",
      teacher: "Mrs. Valade",
      type: "policy",
      dueDate: getRelativeDate(365, 23, 59),
      dueText: "Active Policy • In Effect",
      description: "Strict no phone policy during instructional time and washroom breaks. Cellphones brought to class at student's own risk. Read thoroughly.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-008",
      sourceEmailSubject: "Oakridge High: Electronic Device Policy & Classroom Guidelines",
      actionRequired: false
    }
  ];
}
