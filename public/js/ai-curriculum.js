// AI Curriculum Bank & Practice Test Generator for Ontario High School Curriculum
// Erin District High School (EDHS) - Grade 9 & Grade 11 Specialization

export const CURRICULUM_TOPICS = {
  // 1. Grade 11 Chemistry (SCH3U) - Megan Millen
  CHEM_SIG_FIGS: {
    id: 'chem_sig_figs',
    match: (text) => /significant figure|scientific notation|measurement|sd problem/i.test(text),
    title: 'Significant Figures & Scientific Notation (SCH3U)',
    intro: 'Master significant figures, rounding rules, scientific notation, and precision in scientific measurements according to Ontario SCH3U standards.',
    promptTemplate: (item) => `You are an expert Ontario High School Chemistry teacher specializing in Grade 11 University Chemistry (SCH3U) at Erin District High School.
The student is preparing for an assessment on: "${item.title}".
Topic focus: Significant figures, measurement precision, multiplication/division vs addition/subtraction rules, and scientific notation conversions.
Please act as an interactive Socratic tutor:
1. Present 5 practice problems of varying difficulty (including measurements with uncertainty, zero rules, and metric unit conversions).
2. Wait for my answer to each question before providing the next one.
3. If my answer is incorrect, explain the rule gently without giving away the answer directly.
4. Highlight common pitfalls that cost EDHS students marks on Unit 1 chemistry tests.
Let's start with Question 1!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>📐 Rules for Counting Significant Figures (SDs)</h4>
        <ul class="cheatsheet-list">
          <li><strong>Non-zero digits:</strong> Always significant (e.g. <code>24.7 mL</code> has 3 SDs).</li>
          <li><strong>Captive zeros (between non-zeros):</strong> Always significant (e.g. <code>7003 g</code> has 4 SDs).</li>
          <li><strong>Leading zeros (placeholders):</strong> Never significant (e.g. <code>0.0045 L</code> has 2 SDs).</li>
          <li><strong>Trailing zeros with decimal:</strong> Always significant (e.g. <code>50.00 mL</code> has 4 SDs; <code>0.0300 g</code> has 3 SDs).</li>
          <li><strong>Trailing zeros without decimal:</strong> Ambiguous; assumed non-significant (e.g. <code>500 m</code> has 1 SD, use scientific notation <code>5.00 × 10² m</code> for 3 SDs).</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>➗ Calculation Operations</h4>
        <ul class="cheatsheet-list">
          <li><strong>Multiplication & Division:</strong> The answer must have the same number of significant figures as the measurement with the <em>fewest significant figures</em>.</li>
          <li><strong>Addition & Subtraction:</strong> The answer must have the same number of decimal places as the measurement with the <em>fewest decimal places</em>.</li>
          <li><strong>Rounding Rule:</strong> Round only at the very end of multi-step calculations to avoid compounding errors.</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🔬 Scientific Notation</h4>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 0.5rem;">
          Format: <code>M × 10ⁿ</code> where <code>1 ≤ M < 10</code> and <code>n</code> is an integer.
        </p>
        <ul class="cheatsheet-list">
          <li><code>0.000450 s</code> = <code>4.50 × 10⁻⁴ s</code> (3 sig figs).</li>
          <li><code>6,200,000 m</code> (to 4 sig figs) = <code>6.200 × 10⁶ m</code>.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'How many significant figures are in the measurement 0.04500 g?',
        options: [
          '2 significant figures (4 and 5 only)',
          '4 significant figures (4, 5, and the two trailing zeros)',
          '5 significant figures (including the zero before the decimal)',
          '3 significant figures'
        ],
        correctIndex: 1,
        explanation: 'Leading zeros (0.0...) are merely placeholders and never count. The digits 4 and 5 count, and the trailing zeros count because there is an explicit decimal point in the measurement. Thus, there are 4 significant figures.'
      },
      {
        question: 'Calculate: 14.2 g + 8.125 g + 0.65 g. Following SCH3U significant figure rules, what is the correct reported sum?',
        options: [
          '22.975 g',
          '23 g',
          '23.0 g',
          '22.98 g'
        ],
        correctIndex: 2,
        explanation: 'For addition and subtraction, the answer is determined by the fewest decimal places (not total sig figs). 14.2 has 1 decimal place. The raw sum is 22.975 g, which rounds to 1 decimal place: 23.0 g.'
      },
      {
        question: 'A student multiplies 3.52 cm by 1.2 cm on a lab test. The raw calculator value is 4.224 cm². How should the student report the final result on their lab sheet?',
        options: [
          '4.2 cm²',
          '4.22 cm²',
          '4.224 cm²',
          '4 cm²'
        ],
        correctIndex: 0,
        explanation: 'For multiplication and division, the result must match the measurement with the fewest significant figures. 3.52 cm has 3 sig figs, while 1.2 cm has only 2 sig figs. The result must be rounded to 2 sig figs: 4.2 cm².'
      },
      {
        question: 'Express 0.00780 mol in scientific notation with the correct number of significant figures:',
        options: [
          '7.8 × 10⁻³ mol',
          '7.80 × 10⁻³ mol',
          '78.0 × 10⁻⁴ mol',
          '7.80 × 10³ mol'
        ],
        correctIndex: 1,
        explanation: 'The measurement 0.00780 has 3 significant figures (the trailing zero is significant). In standard scientific notation (M × 10ⁿ where 1 ≤ M < 10), moving the decimal 3 places to the right yields 7.80 × 10⁻³ mol, retaining all 3 sig figs.'
      }
    ]
  },

  // 2. Grade 11 Chemistry (SCH3U) - Lab Safety & Safety Passport
  CHEM_SAFETY: {
    id: 'chem_safety',
    match: (text) => /safety|passport|brightspace|whmis|lab/i.test(text) && /chem|sch3u|science/i.test(text),
    title: 'Lab Safety Passport & WHMIS 2015 (SCH3U)',
    intro: 'Preparation for the UGCloud BrightSpace Safety Passport and mandatory laboratory hazard protocols in room 223.',
    promptTemplate: (item) => `You are the Science Department safety officer for Upper Grand District School Board (UGDSB) and Erin District High School.
Josie is completing her mandatory SCH3U Chemistry Safety Passport and preparing for lab procedures.
Generate a study review:
1. Quiz me on the WHMIS 2015 pictograms (flame, flame over circle, corrosion, health hazard, exclamation mark).
2. Test my emergency response knowledge (eyewash 15-minute protocol, safety shower, chemical burns, glass disposal).
3. Ask me scenario-based questions (e.g. handling concentrated HCl, hot glassware, spill protocols).
Wait for my answers one by one and critique my safety responses!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>🛡️ Core EDHS Science Lab Safety Protocols</h4>
        <ul class="cheatsheet-list">
          <li><strong>Eye Protection:</strong> ANSI-approved splash goggles must be worn at all times during chemical manipulations, even while cleaning up.</li>
          <li><strong>AAA Rule:</strong> <em>Always Add Acid</em> to water. Never pour water into concentrated acid, as the localized exothermic reaction can cause violent acid boiling and splashing!</li>
          <li><strong>Emergency Eyewash Station:</strong> Flush eyes continuously for a minimum of <strong>15 minutes</strong> with eyelids held wide open. Seek immediate medical attention.</li>
          <li><strong>Broken Glassware:</strong> Never pick up broken glass with bare hands. Use a dustpan and brush, and dispose of it exclusively in the designated yellow/white broken glass receptacle.</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🏷️ WHMIS 2015 Key Pictograms</h4>
        <ul class="cheatsheet-list">
          <li><strong>Flame over Circle:</strong> Oxidizing hazards (provides oxygen, accelerates burning of combustibles).</li>
          <li><strong>Corrosion:</strong> Corrosive to metals as well as severe skin/eye damage.</li>
          <li><strong>Health Hazard (silhouette with star):</strong> Carcinogenicity, respiratory sensitization, target organ toxicity.</li>
          <li><strong>Exclamation Mark:</strong> Acute toxicity (harmful), skin irritation, eye damage.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'Under WHMIS 2015, what does the "flame over circle" symbol represent?',
        options: [
          'Flammable liquids and solids',
          'Oxidizing materials (substances that release oxygen and intensify fires)',
          'Explosive or self-reactive substances',
          'Biohazardous infectious materials'
        ],
        correctIndex: 1,
        explanation: 'A flame over a circle specifically designates an oxidizing substance (like potassium permanganate or concentrated nitric acid). A simple flame without a circle denotes flammable materials.'
      },
      {
        question: 'If a chemical splashes directly into a student\'s eye in the EDHS chemistry lab, what is the mandatory emergency eyewash procedure?',
        options: [
          'Rinse for 2 minutes with cold water and blink repeatedly',
          'Dab the eye gently with a paper towel and apply eye drops',
          'Flush eyes continuously at the eyewash station for at least 15 minutes with eyelids held open',
          'Rinse with dilute baking soda solution to neutralize the chemical'
        ],
        correctIndex: 2,
        explanation: 'Standard safety protocols require flushing for a full 15 minutes continuously while holding eyelids open, ensuring all residual chemical is washed away. Never attempt to neutralize an acid or base in the eye!'
      },
      {
        question: 'Why does Mrs. Millen enforce the "AAA Rule" (Always Add Acid to Water)?',
        options: [
          'Adding acid to water increases the reaction speed',
          'Water has a higher boiling point than all acids',
          'Adding water to concentrated acid releases concentrated heat, which can cause violent boiling and dangerous acid splatter',
          'It preserves the shelf life of the chemical reagent'
        ],
        correctIndex: 2,
        explanation: 'Dissolving concentrated acid in water is strongly exothermic. Water has a high heat capacity; adding acid dropwise to a large volume of water safely absorbs the heat. Adding water into acid causes the top layer to boil instantly, causing dangerous splashes.'
      }
    ]
  },

  // 3. Grade 11 Functions (MCR3U) - Lily Valade
  MATH_FUNCTIONS: {
    id: 'math_functions',
    match: (text) => /mcr3u|functions|grade 10 review|whiteboard|solve it|drafting|quadratic/i.test(text),
    title: 'Functions & Prerequisite Algebra (MCR3U)',
    intro: 'Comprehensive practice covering factoring quadratics, vertex form, function notation f(x), and domain & range in Ontario MCR3U.',
    promptTemplate: (item) => `You are Mrs. Valade, an enthusiastic and structured Grade 11 Functions (MCR3U) teacher at Erin District High School.
Josie is preparing for: "${item.title}".
Topic: Grade 10 quadratic mastery, whiteboard drafting skills, function vs relation, and algebraic precision.
Please act as a coach:
1. Provide a step-by-step problem (factoring complex trinomials, converting to vertex form by completing the square, or evaluating f(g(x))).
2. Ask me to show my intermediate steps.
3. If I miss a sign or factor, prompt me with a guiding hint.
4. Give me a typical Ontario exam question for this topic.
Let's begin!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>📈 Quadratic Forms</h4>
        <ul class="cheatsheet-list">
          <li><strong>Standard Form:</strong> <code>y = ax² + bx + c</code> (y-intercept is <code>(0, c)</code>).</li>
          <li><strong>Factored Form:</strong> <code>y = a(x - r)(x - s)</code> (roots/zeros are <code>x = r</code> and <code>x = s</code>).</li>
          <li><strong>Vertex Form:</strong> <code>y = a(x - h)² + k</code> (vertex is <code>(h, k)</code>, axis of symmetry is <code>x = h</code>).</li>
          <li><strong>Quadratic Formula:</strong> <code>x = [-b ± √(b² - 4ac)] / (2a)</code>.</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🎯 Function Definition & Notation</h4>
        <ul class="cheatsheet-list">
          <li><strong>Function:</strong> A relation where each input <code>x</code> has <em>exactly one</em> output <code>y</code> (passes Vertical Line Test).</li>
          <li><strong>Domain & Range Notation:</strong> <code>{x ∈ ℝ | x ≥ 0}</code> (read: "the set of all real numbers x such that x is greater than or equal to 0").</li>
          <li><strong>Function Evaluation:</strong> If <code>f(x) = 2x² - 3</code>, then <code>f(-4) = 2(-4)² - 3 = 32 - 3 = 29</code>.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'What are the roots (zeros) of the quadratic equation: 2x² - 10x = 0?',
        options: [
          'x = 0 and x = 5',
          'x = 2 and x = 10',
          'x = -5 and x = 5',
          'x = 0 and x = -5'
        ],
        correctIndex: 0,
        explanation: 'Factor out the greatest common factor (GCF): 2x(x - 5) = 0. Setting each factor to zero gives 2x = 0 → x = 0, and x - 5 = 0 → x = 5.'
      },
      {
        question: 'For the quadratic function in vertex form y = -3(x - 4)² + 7, which statement is true?',
        options: [
          'The vertex is (-4, 7) and the parabola opens upward',
          'The vertex is (4, 7) and it has a maximum value of 7',
          'The vertex is (4, -7) and it has a minimum value of 7',
          'The axis of symmetry is x = -4'
        ],
        correctIndex: 1,
        explanation: 'In y = a(x - h)² + k, the vertex is (h, k) = (4, 7). Since a = -3 is negative, the parabola opens downward, meaning the vertex represents the maximum value (y = 7).'
      },
      {
        question: 'Which of the following sets of ordered pairs represents a FUNCTION?',
        options: [
          '{(1, 2), (2, 3), (1, 4), (5, 6)}',
          '{(3, 7), (4, 7), (5, 7), (6, 7)}',
          '{(0, 1), (0, 2), (0, 3), (0, 4)}',
          '{(2, 5), (4, 9), (2, -1), (8, 3)}'
        ],
        correctIndex: 1,
        explanation: 'A relation is a function if each x-value is paired with exactly one y-value. In set B, inputs {3, 4, 5, 6} are all unique and each points to 7 (a horizontal line, which passes the vertical line test). Sets A, C, and D repeat x-values with different y-values.'
      },
      {
        question: 'Given f(x) = 3x² - 5x + 2, determine the value of f(-2):',
        options: [
          '0',
          '16',
          '24',
          '4'
        ],
        correctIndex: 2,
        explanation: 'Substitute x = -2: f(-2) = 3(-2)² - 5(-2) + 2 = 3(4) - (-10) + 2 = 12 + 10 + 2 = 24.'
      }
    ]
  },

  // 4. Grade 11 French Immersion (FIF3U) - Laura Ovington
  FRENCH_IMMERSION: {
    id: 'french_immersion',
    match: (text) => /fif3u|french|manie musicale|passé composé|dr mrs|ibrahim|grammaire/i.test(text),
    title: 'Français d\'Immersion - Grammaire & Analyse (FIF3U)',
    intro: 'Entraînement sur le passé composé, la liste DR MRS VANDERTRAMP, l\'accord du participe passé, et l\'analyse culturelle pour Mme Ovington.',
    promptTemplate: (item) => `Tu es un tuteur bilingue d'excellence pour le programme d'immersion française en 11e année (FIF3U) à l'école secondaire Erin District High School (EDHS).
Josie prépare une tâche sur : "${item.title}".
Domaine : Grammaire avancée (passé composé, accords avec être/avoir/verbes pronominaux, DR MRS VANDERTRAMP), analyse littéraire et expression orale.
S'il te plaît, agis comme entraîneur linguistique interactif :
1. Donne-moi des phrases modèles à compléter ou à corriger en français soutenu.
2. Explique précisément la règle d'accord (ex. COD placé avant vs après le verbe).
3. Corrige les anglicismes fréquents (ex. « regarder pour » au lieu de « chercher »).
4. Pose-moi une question d'analyse textuelle sur le style littéraire.
Commençons par la première question !`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>🏰 Les 17 Verbes de DR & MRS VANDERTRAMP (Auxiliaire ÊTRE)</h4>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 0.4rem;">
          Ces verbes de mouvement ou de changement d'état s'accordent toujours en genre et en nombre avec le <strong>sujet</strong> :
        </p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 0.82rem; font-family: monospace;">
          <span><strong>D</strong>evenir (devenu)</span><span><strong>R</strong>evenir (revenu)</span>
          <span><strong>M</strong>onter (monté)</span><span><strong>R</strong>ester (resté)</span>
          <span><strong>S</strong>ortir (sorti)</span><span><strong>V</strong>enir (venu)</span>
          <span><strong>A</strong>ller (allé)</span><span><strong>N</strong>aître (né)</span>
          <span><strong>D</strong>escendre (descendu)</span><span><strong>E</strong>ntrer (entré)</span>
          <span><strong>R</strong>entrer (rentré)</span><span><strong>T</strong>omber (tombé)</span>
          <span><strong>R</strong>etourner (retourné)</span><span><strong>A</strong>rriver (arrivé)</span>
          <span><strong>M</strong>ourir (mort)</span><span><strong>P</strong>artir (parti)</span>
          <span><strong>P</strong>asser par (passé)</span>
        </div>
      </div>
      <div class="cheatsheet-section">
        <h4>✍️ Règle d'or avec l'auxiliaire AVOIR</h4>
        <ul class="cheatsheet-list">
          <li>Le participe passé avec <em>avoir</em> ne s'accorde <strong>JAMAIS</strong> avec le sujet.</li>
          <li>Il s'accorde uniquement si le Complément d'Objet Direct (<strong>COD</strong>) est placé <strong>AVANT</strong> le verbe (ex. « Les pommes que j'ai <em>mangées</em> »).</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🚫 Anglicismes à éviter</h4>
        <ul class="cheatsheet-list">
          <li>❌ <em>J'ai regardé pour mes clés</em> → ✅ <em>J'ai cherché mes clés</em> (chercher est transitif direct).</li>
          <li>❌ <em>C'est sur la télévision</em> → ✅ <em>C'est à la télévision</em>.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'Laquelle des phrases suivantes est correctement accordée au passé composé ?',
        options: [
          'Elles sont allé au cinéma hier soir.',
          'Elles sont allées au cinéma hier soir.',
          'Elles ont allées au cinéma hier soir.',
          'Elles sont allée au cinéma hier soir.'
        ],
        correctIndex: 1,
        explanation: 'Le verbe « aller » fait partie de DR MRS VANDERTRAMP et utilise l\'auxiliaire « être ». Avec être, le participe passé s\'accorde en genre (féminin: +e) et en nombre (pluriel: +s) avec le sujet « elles » → « allées ».'
      },
      {
        question: 'Pourquoi l\'expression « J\'ai regardé pour mon manuel » est-elle considérée comme un anglicisme erroné dans la classe de Mme Ovington ?',
        options: [
          'Le verbe regarder doit toujours être conjugué avec être',
          'En français, le verbe « chercher » est transitif direct et s\'emploie sans la préposition « pour »',
          'Le mot manuel n\'existe pas en français',
          'La phrase manque un adjectif qualificatif'
        ],
        correctIndex: 1,
        explanation: 'C\'est un calque de l\'anglais « I looked for ». En français correct, on dit « J\'ai cherché mon manuel ». Le verbe chercher ne prend pas la préposition « pour ».'
      },
      {
        question: 'Complétez la phrase avec l\'accord approprié : « Voici les chansons que nous avons _________ pour la Manie Musicale. »',
        options: [
          'choisi',
          'choisie',
          'choisis',
          'choisies'
        ],
        correctIndex: 3,
        explanation: 'Avec l\'auxiliaire « avoir », le participe passé s\'accorde si le COD est placé avant le verbe. Ici, le pronom relatif « que » remplace l\'antécédent « les chansons » (féminin pluriel) placé avant le verbe. Donc: « choisies ».'
      }
    ]
  },

  // 5. Grade 9 Canadian Geography (CGC1W)
  GEO_CANADA: {
    id: 'geo_canada',
    match: (text) => /cgc1w|geography|géographie|liaisons|landform|physiographic|ecozone|salle 254/i.test(text),
    title: 'Canadian Geography & Spatial Analysis (CGC1W)',
    intro: 'Preparation for Ontario Grade 9 Canadian Geography (CGC1W), covering Canada\'s landform regions, ecozones, and topographic mapping.',
    promptTemplate: (item) => `You are an expert Ontario Grade 9 Canadian Geography (CGC1W) teacher at ${item.schoolName || 'Westside Secondary School'} (UGDSB).
Simon is working on his geography course: "${item.title}".
Topic: Canadian physiographic regions, topographic contour lines, ecozones, and demographic analysis.
Please act as an interactive tutor:
1. Ask me questions testing my knowledge of Canada's 3 primary landform classes (Shield, Highlands, Lowlands).
2. Present a map reading or scale calculation question.
3. Challenge me to explain how latitude, ocean currents, and elevation create different climate regions (LOWERN).
Ask one question at a time and guide me to full mastery!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>🗺️ Canada's 3 Main Landform Divisions</h4>
        <ul class="cheatsheet-list">
          <li><strong>The Canadian Shield:</strong> Ancient geological foundation (Precambrian igneous/metamorphic rock); rich in minerals; covers over 50% of Canada.</li>
          <li><strong>Lowlands:</strong> Great Lakes-St. Lawrence Lowlands (where EDHS is located!), Interior Plains, and Hudson Bay Lowlands (sedimentary rock, flat fertile terrain).</li>
          <li><strong>Highlands:</strong> Western Cordillera (young rugged mountains), Appalachian Mountains (older eroded rounded peaks), and Innuitian Mountains.</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🧭 LOWERN: Factors Affecting Climate</h4>
        <ul class="cheatsheet-list">
          <li><strong>L</strong>atitude (distance from equator)</li>
          <li><strong>O</strong>cean Currents (warm vs cold currents)</li>
          <li><strong>W</strong>inds & Air Masses (jet stream, prevailing westerlies)</li>
          <li><strong>E</strong>levation (temperature drops ~6.5°C per 1000m)</li>
          <li><strong>R</strong>elief (orographic precipitation on windward side of mountains)</li>
          <li><strong>N</strong>ear Water (moderating continental vs maritime climate)</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'Which physiographic landform region forms the ancient geological nucleus covering more than half of Canada\'s landmass?',
        options: [
          'The Western Cordillera',
          'The Great Lakes - St. Lawrence Lowlands',
          'The Canadian Shield',
          'The Interior Plains'
        ],
        correctIndex: 2,
        explanation: 'The Canadian Shield is the ancient core of North America made of Precambrian igneous and metamorphic rock. It covers over 4.8 million square kilometers and is renowned for vast boreal forests and mineral wealth.'
      },
      {
        question: 'On a Canadian National Topographic System (NTS) map, what do closely spaced contour lines represent?',
        options: [
          'A flat grassy plain or agricultural valley',
          'A steep slope or cliff',
          'A body of deep open water',
          'A provincial administrative boundary'
        ],
        correctIndex: 1,
        explanation: 'Contour lines connect points of equal elevation above sea level. When contour lines are packed tightly together, it indicates a rapid change in elevation over a short horizontal distance—a steep hill or cliff.'
      },
      {
        question: 'In the climate acronym LOWERN, what does the letter "E" stand for and how does it affect temperature?',
        options: [
          'Equator; closer proximity increases cloud cover',
          'Elevation; temperatures decrease as altitude increases due to thinner air pressure',
          'Ecozone; denser vegetation causes higher heat absorption',
          'Evaporation; precipitation cools the ground temperature'
        ],
        correctIndex: 1,
        explanation: 'E stands for Elevation. As air rises and expands under lower atmospheric pressure, it cools at an average lapse rate of approximately 6.5°C per 1,000 meters of elevation.'
      }
    ]
  },

  // 6. Grade 9 Exploring Technologies (TGJ1O / TAS1O / TIJ1O)
  TECH_EXPLORING: {
    id: 'tech_exploring',
    match: (text) => /tgj1o|tas1o|tij1o|technolog|humane technology|filion|adobe|graphic/i.test(text),
    title: 'Grade 9 Technology & Digital Design',
    intro: 'Preparation for Ontario Grade 9 Technology design concepts, digital workflows, and shop safety principles.',
    promptTemplate: (item) => `You are an expert Grade 9 Technology teacher at ${item.schoolName || 'Westside Secondary School'} (UGDSB).
Simon is preparing for: "${item.title}".
Topic: Technological problem-solving process, digital design principles, graphic software concepts (vector vs raster), and safe shop habits.
Quiz me interactively:
1. Ask questions on ethical design, attention extraction, and persuasive tech patterns.
2. Ask technical design questions (vector vs pixel, resolution 72dpi vs 300dpi, color spaces RGB vs CMYK).
3. Provide actionable design challenges for a Grade 9 student.
Let's begin with Question 1!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>💡 Center for Humane Technology Core Principles</h4>
        <ul class="cheatsheet-list">
          <li><strong>The Attention Economy:</strong> Business models that monetize human time and engagement through infinite scrolls, pull-to-refresh, and notifications.</li>
          <li><strong>Persuasive Technology:</strong> Design techniques that intentionally exploit psychological vulnerabilities (dopamine loops, variable rewards) to maximize screen time.</li>
          <li><strong>Humane Tech Solution:</strong> Designing tools that respect human agency, enhance genuine connection, and empower user well-being over metrics.</li>
        </ul>
      </div>
      <div class="cheatsheet-section">
        <h4>🎨 Digital Media & Graphics Fundamentals</h4>
        <ul class="cheatsheet-list">
          <li><strong>Vector Graphics (e.g. Adobe Illustrator / .svg):</strong> Mathematical formulas; resolution-independent; never pixelates when scaled.</li>
          <li><strong>Raster Graphics (e.g. Adobe Photoshop / .jpg, .png):</strong> Grid of pixels; fixed resolution; pixelates if enlarged beyond native size.</li>
          <li><strong>Color Spaces:</strong> <code>RGB</code> (Red, Green, Blue) for digital screens; <code>CMYK</code> (Cyan, Magenta, Yellow, Key Black) for physical print.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'According to the Center for Humane Technology, what is the primary business incentive of the "Attention Economy"?',
        options: [
          'To minimize server bandwidth costs by encouraging shorter sessions',
          'To keep users engaged for as long as possible in order to collect data and monetize attention via advertising',
          'To replace human programmers with autonomous generative agents',
          'To distribute free public education to students globally'
        ],
        correctIndex: 1,
        explanation: 'The attention economy treats human focus as a finite, scarce commodity. Digital platforms design persuasive algorithms to maximize time spent on screen to maximize ad impressions and behavioral tracking.'
      },
      {
        question: 'When creating a logo that needs to scale from a tiny business card up to a huge gymnasium banner, why should a designer use VECTOR graphics rather than RASTER graphics?',
        options: [
          'Vector graphics take up 10 times more hard drive storage space',
          'Vector graphics are defined by mathematical curves and can scale to any size without losing crispness or pixelating',
          'Raster graphics cannot display more than 16 colors simultaneously',
          'Vector files can only be viewed in black and white'
        ],
        correctIndex: 1,
        explanation: 'Vector graphics store shapes, lines, and curves as mathematical formulas rather than a fixed grid of colored pixels. You can scale a vector graphic infinitely and the edges will remain perfectly sharp.'
      },
      {
        question: 'What is the standard digital color space used for artwork viewed on computer monitors and mobile devices?',
        options: [
          'CMYK (Cyan, Magenta, Yellow, Key Black)',
          'RGB (Red, Green, Blue)',
          'Pantone Spot Color Matching',
          'Greyscale Monochromatic'
        ],
        correctIndex: 1,
        explanation: 'Screens emit light using pixels comprised of Red, Green, and Blue (RGB) subpixels. CMYK is a subtractive color model specifically used for physical ink printing.'
      }
    ]
  },

  // 7. General Fallback for Any Assignment or Course
  GENERAL_ACADEMIC: {
    id: 'general_academic',
    match: () => true,
    title: 'High School Academic Review & AI Tutor',
    intro: 'Curriculum-grounded study questions and AI prompts tailored to your current high school course deliverables.',
    promptTemplate: (item) => `You are an expert high school academic coach for Ontario secondary students at ${item.schoolName || 'Upper Grand District School Board (UGDSB)'}.
The student is preparing for: "${item.title}" in course "${item.course}" (${item.childGrade}).
Teacher: ${item.teacher || (item.schoolShortName ? item.schoolShortName + ' Faculty' : 'UGDSB Faculty')}.
Details: ${item.description || 'General course assessment'}.
Please act as an active study tutor:
1. Provide 4 comprehensive diagnostic review questions on the fundamental concepts required for this assignment.
2. Provide step-by-step guidance and common mistakes students make.
3. Offer study techniques and memory strategies.
Please present Question 1 to start!`,
    cheatsheetHtml: `
      <div class="cheatsheet-section">
        <h4>📚 Effective High School Study Strategies</h4>
        <ul class="cheatsheet-list">
          <li><strong>Active Recall:</strong> Test yourself without looking at notes. Formulating answers from memory strengthens neural pathways.</li>
          <li><strong>Spaced Repetition:</strong> Review difficult formulas or vocabulary across 3–4 days rather than cramming the night before.</li>
          <li><strong>Feynman Technique:</strong> Explain the concept aloud in plain, simple language as if teaching a classmate.</li>
          <li><strong>Rubric Alignment:</strong> Double check that every specific criterion listed in the teacher's instructions is answered directly.</li>
        </ul>
      </div>
    `,
    questions: [
      {
        question: 'When preparing for a high school assessment or lab submission, what is the most effective first step?',
        options: [
          'Memorize every word in the textbook in alphabetical order',
          'Deconstruct the assignment rubric, verify due dates, and identify the core concepts being evaluated',
          'Wait until the morning of the due date to ensure ideas are fresh',
          'Write the conclusion paragraph before reading the problem prompt'
        ],
        correctIndex: 1,
        explanation: 'Reviewing the rubric and learning goals ensures your study efforts directly align with the grading criteria specified by your teacher.'
      },
      {
        question: 'Which learning strategy produces the highest long-term retention according to educational research?',
        options: [
          'Rereading class notes passively with a highlighter',
          'Active retrieval practice (answering practice problems and self-testing without notes)',
          'Listening to instrumental music while glancing at summary slides',
          'Copying word-for-word from a classmate\'s study sheet'
        ],
        correctIndex: 1,
        explanation: 'Active retrieval practice forces your brain to recall information, which significantly boosts retention compared to passive rereading.'
      }
    ]
  }
};

// Helper to determine the best matching topic for an item
export function getCurriculumTopic(item) {
  const searchableText = `${item.title} ${item.course} ${item.description || ''} ${item.teacher || ''}`.toLowerCase();

  for (const key of ['CHEM_SIG_FIGS', 'CHEM_SAFETY', 'MATH_FUNCTIONS', 'FRENCH_IMMERSION', 'GEO_CANADA', 'TECH_EXPLORING']) {
    const topic = CURRICULUM_TOPICS[key];
    if (topic && topic.match(searchableText)) {
      return topic;
    }
  }

  return CURRICULUM_TOPICS.GENERAL_ACADEMIC;
}
