// Default schools, teachers, student profiles, and sample high school communications
// Supports multiple UGDSB schools: Westside Secondary School (WSS - Simon) & Erin District High School (EDHS - Josie)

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

export const defaultSchools = [
  {
    id: "wss",
    name: "Westside Secondary School",
    shortName: "WSS",
    board: "Upper Grand District School Board",
    mascot: "Home of the Thunder",
    icon: "⚡",
    color: "#0ea5e9",
    hours: "8:50 AM – 2:50 PM",
    address: "300 Alder St, Orangeville, ON L9W 4A2",
    phone: "(519) 938-9355",
    attendanceExt: "ext. 100",
    officeEmail: "westside.ss@ugdsb.on.ca",
    websiteUrl: "https://www.ugdsb.ca/o/wss",
    instagramHandle: "",
    instagramUrl: "",
    emailPatterns: [
      "westside secondary",
      "westside ss",
      "westside.ss@ugdsb.on.ca",
      "westside",
      "wss",
      "300 alder",
      "938-9355",
      "westside thunder",
      "thunderbirds"
    ],
    courseCodeMarkers: ["_WSS_", "WSS_", "-WSS", "WSS "],
    bulletins: [
      { tag: "⚡ Westside Thunder", text: "Simon transferred to Westside Secondary School in October 2026." },
      { tag: "📞 Attendance Line", text: "Report absences at (519) 938-9355 ext. 100 or via the WSS Main Office." },
      { tag: "📚 UGDSB Grade 9", text: "Monitors Google Classroom digests, UGDSB teacher emails & SchoolMessenger." }
    ]
  },
  {
    id: "edhs",
    name: "Erin District High School",
    shortName: "EDHS",
    board: "Upper Grand District School Board",
    mascot: "Home of the Raiders",
    icon: "🛡️",
    color: "#7e22ce",
    hours: "8:45 AM – 3:15 PM",
    address: "14 Boland Dr, Erin, ON",
    phone: "(519) 833-9665",
    attendanceExt: "ext. 100",
    officeEmail: "erindhs@ugdsb.on.ca",
    websiteUrl: "https://www.ugdsb.ca/page/erin-district-high-school",
    instagramHandle: "@edhs.studentcouncil",
    instagramUrl: "https://www.instagram.com/edhs.studentcouncil/",
    emailPatterns: [
      "erin district high school",
      "erin district",
      "erindhs",
      "edhs",
      "14 boland",
      "833-9665",
      "raiders"
    ],
    courseCodeMarkers: ["_EDHS_", "EDHS_", "-EDHS", "EDHS "],
    bulletins: [
      { tag: "🏃 Cross-Country Team", text: "Practices daily after school with Mrs. Beukeboom & Mrs. Valade." },
      { tag: "🌈 Alliance of Colour (AOC)", text: "Meets Thursdays at lunch in Room 108 with Ms. Ovington." },
      { tag: "🌿 Fragrance-Free School", text: "EDHS is a scent-safe environment. Please avoid wearing scented products." }
    ]
  }
];

export const defaultTeachers = [
  {
    id: "wss-office",
    name: "Westside Secondary School Office",
    role: "Main Office & Student Attendance (WSS)",
    course: "General / Attendance & Guidance",
    section: "WSS_2627",
    room: "Main Office (300 Alder St)",
    email: "westside.ss@ugdsb.on.ca",
    studentId: "simon",
    schoolId: "wss",
    schoolShortName: "WSS",
    protocol: "Attendance Line: (519) 938-9355 ext. 100. New Westside teachers discovered from Gmail will automatically appear here."
  },
  {
    id: "valade",
    name: "Mrs. Lily Valade",
    role: "Functions Teacher & Cross-Country Coach",
    course: "Grade 11 Functions (MCR3U)",
    section: "MCR3U_A_EDHS_2627",
    room: "Room 106",
    email: "lily.valade@ugdsb.on.ca",
    studentId: "josie",
    schoolId: "edhs",
    schoolShortName: "EDHS",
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
    schoolId: "edhs",
    schoolShortName: "EDHS",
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
    schoolId: "edhs",
    schoolShortName: "EDHS",
    protocol: "Alliance of Colour (AOC) meetings Thursdays at lunch in Room 108."
  },
  {
    id: "edhs-office",
    name: "Erin District High School Office",
    role: "Main Office & Student Attendance (EDHS)",
    course: "General / Attendance & Guidance",
    section: "EDHS_2627",
    room: "Main Office (14 Boland Dr)",
    email: "erindhs@ugdsb.on.ca",
    studentId: "josie",
    schoolId: "edhs",
    schoolShortName: "EDHS",
    protocol: "Attendance Line: (519) 833-9665 ext. 100."
  }
];

export const initialKids = [
  {
    id: "simon",
    name: "Simon CairnsHall",
    shortName: "Simon",
    grade: "Grade 9 (Freshman)",
    avatar: "🎒",
    color: "#3b82f6",
    schoolId: "wss",
    schoolName: "Westside Secondary School",
    schoolShortName: "WSS",
    previousSchools: [
      { schoolId: "edhs", name: "Erin District High School", until: "2026-10-01" }
    ],
    courses: [
      { name: "Grade 9 Mathematics (MTH1W)", teacher: "WSS Math Dept", email: "westside.ss@ugdsb.on.ca", schoolId: "wss" },
      { name: "Grade 9 Science (SNC1W)", teacher: "WSS Science Dept", email: "westside.ss@ugdsb.on.ca", schoolId: "wss" },
      { name: "Grade 9 English (ENL1W)", teacher: "WSS English Dept", email: "westside.ss@ugdsb.on.ca", schoolId: "wss" },
      { name: "Grade 9 Canadian Geography (CGC1W)", teacher: "WSS Geography Dept", email: "westside.ss@ugdsb.on.ca", schoolId: "wss" }
    ],
    keywords: [
      "Simon", "Simon CairnsHall", "Simon Cairns-Hall", "Simon CairnHall", "Simon Hall",
      "Westside", "WSS", "Grade 9", "MTH1W", "SNC1W", "ENL1W", "CGC1W", "TAS1O", "TGJ1O", "PPL1O"
    ]
  },
  {
    id: "josie",
    name: "Josie CairnsHall",
    shortName: "Josie",
    grade: "Grade 11 (Junior)",
    avatar: "🔬",
    color: "#8b5cf6",
    schoolId: "edhs",
    schoolName: "Erin District High School",
    schoolShortName: "EDHS",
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

export const sampleEmails = [
  {
    id: "em-001",
    sender: "Google Classroom <no-reply@classroom.google.com>",
    subject: "Weekly summary for Simon CairnsHall",
    date: new Date(Date.now() - 3600000 * 5).toISOString(),
    recipient: "parents@gmail.com",
    schoolId: "wss",
    schoolShortName: "WSS",
    body: `Google Classroom
Weekly summary for Simon CairnsHall
Westside Secondary School (WSS)

MTH1W_01_WSS_2627
New assignments
Linear Relations & Slope Practice Worksheet
Complete questions 1-14 from the Unit 3 handout and submit in class.
Due Friday
Posted on Nov 27 by WSS Math Teacher

SNC1W_02_WSS_2627
New assignments
Electricity & Circuits Lab Reflection
Submit lab observations and circuit diagram on Google Classroom.
Due Thursday
Posted on Nov 26 by WSS Science Teacher`
  },
  {
    id: "em-002",
    sender: "Westside Secondary School <westside.ss@ugdsb.on.ca>",
    subject: "Westside Secondary School Weekly Family Update - Thunder News",
    date: new Date(Date.now() - 3600000 * 14).toISOString(),
    recipient: "parents@gmail.com",
    schoolId: "wss",
    schoolShortName: "WSS",
    body: `Dear Westside Secondary School Families,

Here are the updates for our WSS Thunder community this week:

1. Grade 9 Parent-Teacher Check-In & Progress Reports:
Please review mid-term updates and sign up for conference slots through the UGDSB parent portal by this Friday.

2. Early Dismissal / PA Day Reminder:
Remember to check the UGDSB calendar for upcoming schedule adjustments.

Warm regards,
Westside Secondary School Administration
300 Alder St, Orangeville, ON • (519) 938-9355`
  },
  {
    id: "em-003",
    sender: "Ms. Megan Millen <megan.millen@ugdsb.on.ca>",
    subject: "SCH3U Chemistry (EDHS): Stoichiometry Lab & Unit Test Notice",
    date: new Date(Date.now() - 3600000 * 18).toISOString(),
    recipient: "parents@gmail.com",
    schoolId: "edhs",
    schoolShortName: "EDHS",
    body: `Hello SCH3U Chemistry Families at Erin District High School,

Here are the upcoming milestones for Josie and our Grade 11 Chemistry class (Room 223):

1. Stoichiometry Lab Report:
Submit lab calculations and percent yield analysis via BrightSpace by Thursday at 11:59 PM.

2. Unit Test Alert:
Our comprehensive Quantities in Chemical Reactions Test is scheduled for next Tuesday.

Warm regards,
Ms. Megan Millen
Erin District High School (EDHS)`
  },
  {
    id: "em-004",
    sender: "Mrs. Lily Valade <lily.valade@ugdsb.on.ca>",
    subject: "EDHS MCR3U Functions: Electronic Device Policy & Quadratic Review",
    date: new Date(Date.now() - 3600000 * 24).toISOString(),
    recipient: "parents@gmail.com",
    schoolId: "edhs",
    schoolShortName: "EDHS",
    body: `Electronic Device Policy
There is a strict no phone policy during instructional time as well as when you are leaving the classroom for a washroom break. This is Erin District High School policy.

Please also remind Josie to complete the Quadratic Functions Review set in Room 106 before Wednesday.`
  }
];

export function generateInitialItems() {
  return [
    {
      id: "item-001",
      childId: "simon",
      childName: "Simon CairnsHall",
      childGrade: "Grade 9",
      schoolId: "wss",
      schoolName: "Westside Secondary School",
      schoolShortName: "WSS",
      title: "Linear Relations & Slope Practice Worksheet",
      course: "Grade 9 Mathematics (MTH1W)",
      teacher: "WSS Math Teacher",
      room: "WSS",
      type: "homework",
      dueDate: getRelativeDate(3, 15, 0),
      dueText: formatDisplayDate(3, "3:00 PM"),
      description: "Complete questions 1-14 from the Unit 3 handout and submit in class at Westside Secondary School.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-001",
      sourceEmailSubject: "Weekly summary for Simon CairnsHall",
      actionRequired: false
    },
    {
      id: "item-002",
      childId: "simon",
      childName: "Simon CairnsHall",
      childGrade: "Grade 9",
      schoolId: "wss",
      schoolName: "Westside Secondary School",
      schoolShortName: "WSS",
      title: "Electricity & Circuits Lab Reflection",
      course: "Grade 9 Science (SNC1W)",
      teacher: "WSS Science Teacher",
      room: "WSS Science Lab",
      type: "project",
      dueDate: getRelativeDate(2, 23, 59),
      dueText: formatDisplayDate(2, "11:59 PM"),
      description: "Submit lab observations and circuit diagram on Google Classroom.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-001",
      sourceEmailSubject: "Weekly summary for Simon CairnsHall",
      actionRequired: false
    },
    {
      id: "item-003",
      childId: "simon",
      childName: "Simon CairnsHall",
      childGrade: "Parents Action",
      schoolId: "wss",
      schoolName: "Westside Secondary School",
      schoolShortName: "WSS",
      title: "WSS Grade 9 Progress Reports & Conference Sign-Up",
      course: "School Announcement",
      teacher: "Westside Secondary School",
      room: "300 Alder St",
      type: "action_required",
      dueDate: getRelativeDate(4, 17, 0),
      dueText: formatDisplayDate(4, "5:00 PM"),
      description: "Review mid-term updates and sign up for parent-teacher conference slots through the UGDSB parent portal.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-002",
      sourceEmailSubject: "Westside Secondary School Weekly Family Update - Thunder News",
      actionRequired: true
    },
    {
      id: "item-004",
      childId: "josie",
      childName: "Josie CairnsHall",
      childGrade: "Grade 11",
      schoolId: "edhs",
      schoolName: "Erin District High School",
      schoolShortName: "EDHS",
      title: "Stoichiometry Lab Report",
      course: "Grade 11 Chemistry (SCH3U)",
      teacher: "Ms. Megan Millen",
      room: "Room 223 (Chemistry Lab)",
      type: "project",
      dueDate: getRelativeDate(3, 23, 59),
      dueText: formatDisplayDate(3, "11:59 PM"),
      description: "Submit lab calculations and percent yield analysis via BrightSpace.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-003",
      sourceEmailSubject: "SCH3U Chemistry (EDHS): Stoichiometry Lab & Unit Test Notice",
      actionRequired: false
    },
    {
      id: "item-005",
      childId: "josie",
      childName: "Josie CairnsHall",
      childGrade: "Grade 11",
      schoolId: "edhs",
      schoolName: "Erin District High School",
      schoolShortName: "EDHS",
      title: "Quantities in Chemical Reactions Unit Test",
      course: "Grade 11 Chemistry (SCH3U)",
      teacher: "Ms. Megan Millen",
      room: "Room 223 (Chemistry Lab)",
      type: "test_quiz",
      dueDate: getRelativeDate(7, 9, 0),
      dueText: formatDisplayDate(7, "9:00 AM"),
      description: "Comprehensive Grade 11 Chemistry unit test at EDHS.",
      urgency: "upcoming",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-003",
      sourceEmailSubject: "SCH3U Chemistry (EDHS): Stoichiometry Lab & Unit Test Notice",
      actionRequired: false
    },
    {
      id: "item-006",
      childId: "josie",
      childName: "Josie CairnsHall",
      childGrade: "School Policy",
      schoolId: "edhs",
      schoolName: "Erin District High School",
      schoolShortName: "EDHS",
      title: "Electronic Device & Cellphone Policy (EDHS)",
      course: "School Policy & Guidelines",
      teacher: "Mrs. Lily Valade",
      room: "Room 106",
      type: "policy",
      dueDate: getRelativeDate(365, 23, 59),
      dueText: "Active Policy • In Effect",
      description: "Strict no phone policy during instructional time and washroom breaks at Erin District High School.",
      urgency: "urgent",
      status: "pending",
      completedAt: null,
      sourceEmailId: "em-004",
      sourceEmailSubject: "EDHS MCR3U Functions: Electronic Device Policy & Quadratic Review",
      actionRequired: false
    }
  ];
}
