import type { ExamTrack, McqQuestion } from '../types/portal';

/**
 * High-value Visual, Diagram-Based, Bloom's-Tagged & PYQ MCQs across Indian exams.
 * Demonstrates full image/diagram support inside:
 *  - Question stems (generated textbook illustrations & scientific vector diagrams)
 *  - Answer options A / B / C / D (option-level visual graphs, logic gates, molecular & geometric diagrams)
 *  - Solution explanations (visual step-by-step free-body, circuit, tree & economic shift diagrams)
 */
export const VISUAL_SPOTLIGHT_TRACK: ExamTrack = {
  id: 'visual-pyq-blooms-spotlight',
  categoryId: 'engineering',
  name: 'Visual Diagrams, PYQ & Bloom’s Taxonomy CBT',
  branch: 'Physics · Biology · Chemistry · GATE · UPSC · Quant',
  code: 'CT-VIS-PYQ',
  description:
    'Illustrated competitive exam questions featuring textbook diagrams in questions, visual option choices (A–D), and diagram-backed explanations mapped to Bloom’s cognitive levels.',
  durationMinutes: 18,
  markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1' },
  subjects: ['Physics', 'Biology', 'Chemistry', 'Digital Logic', 'Geography', 'Geometry'],
};

export const VISUAL_RICH_QUESTIONS: McqQuestion[] = [
  // 1. Question Image + Solution Diagram (Physics Inclined Plane - JEE Main PYQ)
  {
    id: 'vis-phy-inclined-1',
    categoryId: 'engineering',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Engineering (JEE PCM)',
    subject: 'Physics',
    topic: 'Laws of Motion & Friction',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'JEE Main', year: 2023 },
    question:
      'Refer to the free-body diagram of a block of mass m resting on a rough inclined plane making angle θ with the horizontal. If the block is just on the verge of sliding downward, which expression gives the minimum coefficient of static friction μₛ?',
    questionMedia: {
      type: 'image',
      src: './src/assets/images/mcq_physics_inclined_plane_1798177731102.jpg',
      alt: 'Free-body diagram of a block on an inclined plane at angle theta showing normal force N, friction force f, and weight mg.',
      caption: 'Fig 1.1 — Forces acting on a block of mass m on an inclined plane at angle θ.',
    },
    options: ['μₛ = sin θ', 'μₛ = cos θ', 'μₛ = tan θ', 'μₛ = cot θ'],
    correctIndex: 2,
    explanation:
      'Resolving weight mg along and perpendicular to the incline gives mg sin θ down the plane and N = mg cos θ perpendicular to it. At limiting equilibrium, f_max = μₛ N = mg sin θ, hence μₛ = (mg sin θ) / (mg cos θ) = tan θ (the angle of repose).',
    explanationMedia: {
      type: 'diagram',
      diagramId: 'sol-fbd-components',
      alt: 'Force component resolution diagram showing mg sin theta parallel to plane and mg cos theta perpendicular to plane.',
      caption: 'Solution Visual — Resolving weight mg into parallel (mg sin θ) and normal (mg cos θ) components.',
    },
    sourceAttribution: 'ClassTurn Illustrated STEM Bank',
    license: 'CC-BY 4.0',
  },

  // 2. Option-Level Visual Diagrams (A, B, C, D graphs!) — Physics Kinematics PYQ
  {
    id: 'vis-phy-vtgraph-2',
    categoryId: 'engineering',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Engineering (JEE PCM)',
    subject: 'Physics',
    topic: 'Kinematics — Velocity-Time Graphs',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'JEE Main', year: 2022 },
    question:
      'A particle starts from rest at t = 0 and moves along a straight line with constant positive acceleration. Which of the following velocity–time (v–t) graphs correctly represents its motion?',
    options: [
      'Graph A: Straight line from origin with positive slope',
      'Graph B: Horizontal line above time axis',
      'Graph C: Straight line sloping downward',
      'Graph D: Flat line along v = 0 axis',
    ],
    optionMedia: [
      {
        type: 'diagram',
        diagramId: 'vt-uniform-accel',
        alt: 'Velocity-time graph starting at origin and rising linearly with positive slope',
      },
      {
        type: 'diagram',
        diagramId: 'vt-constant-vel',
        alt: 'Velocity-time graph showing a constant horizontal line at positive velocity',
      },
      {
        type: 'diagram',
        diagramId: 'vt-retardation',
        alt: 'Velocity-time graph starting at positive velocity and sloping linearly downward to zero',
      },
      {
        type: 'diagram',
        diagramId: 'vt-at-rest',
        alt: 'Velocity-time graph lying flat on the time axis at v equals zero',
      },
    ],
    correctIndex: 0,
    explanation:
      'For motion starting from rest (u = 0) with constant positive acceleration a > 0, v = u + at = at. This is a straight line passing through the origin (0, 0) with a constant positive slope equal to acceleration a (Graph A).',
    sourceAttribution: 'ClassTurn Illustrated STEM Bank',
    license: 'CC-BY 4.0',
  },

  // 3. Question Image + Solution Diagram (NEET Biology Human Heart PYQ)
  {
    id: 'vis-bio-heart-3',
    categoryId: 'medical',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Medical (NEET PCB)',
    subject: 'Biology',
    topic: 'Body Fluids & Circulation',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Understand',
    pyq: { askedPreviously: true, examTag: 'NEET UG', year: 2023 },
    question:
      'Examine the anatomical cross-section of the human heart shown below. Which blood vessel carries oxygenated blood directly from the lungs into the left atrium?',
    questionMedia: {
      type: 'image',
      src: './src/assets/images/mcq_biology_human_heart_1798177730602.jpg',
      alt: 'Anatomical cross-section of the human heart showing chambers, valves, aorta, pulmonary artery, and pulmonary veins.',
      caption: 'Fig 2.1 — Internal chambers, valves, and double-circulation pathways of the human heart.',
    },
    options: ['Pulmonary Artery', 'Pulmonary Veins', 'Superior Vena Cava', 'Coronary Sinus'],
    correctIndex: 1,
    explanation:
      'In human double circulation, the Pulmonary Veins are the only veins that carry oxygenated blood, delivering it from the lungs into the left atrium. The pulmonary artery carries deoxygenated blood from the right ventricle to the lungs.',
    explanationMedia: {
      type: 'diagram',
      diagramId: 'sol-cardiac-cycle',
      alt: 'Double circulation flow schematic from right ventricle to lungs via pulmonary artery and back to left atrium via pulmonary veins.',
      caption: 'Solution Visual — Pulmonary vs. Systemic circuit flow direction.',
    },
    sourceAttribution: 'ClassTurn Open Medical Diagrams',
    license: 'CC-BY 4.0',
  },

  // 4. Question Image (JEE / NEET Chemistry Daniell Cell PYQ)
  {
    id: 'vis-chem-daniell-4',
    categoryId: 'medical',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Chemistry (JEE / NEET)',
    subject: 'Chemistry',
    topic: 'Electrochemistry — Galvanic Cells',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'NEET UG', year: 2022 },
    question:
      'In the standard Daniell galvanic cell illustrated below (E°cell = 1.10 V), what happens to electron flow and electrode mass if an opposing external potential E_ext > 1.10 V is applied across the cell?',
    questionMedia: {
      type: 'image',
      src: './src/assets/images/mcq_chemistry_electrochemical_cell_1798177730921.jpg',
      alt: 'Daniell galvanic cell diagram showing zinc anode in ZnSO4, copper cathode in CuSO4, KCl agar salt bridge, and 1.10 V voltmeter.',
      caption: 'Fig 3.1 — Standard Daniell Cell: Zn(s) | Zn²⁺(1 M) || Cu²⁺(1 M) | Cu(s).',
    },
    options: [
      'Electrons continue flowing from Zn to Cu at a faster rate',
      'Cell reaction stops completely and zero current flows',
      'Cell reverses into an electrolytic cell: electrons flow from Cu to Zn and Zn deposits at the zinc electrode',
      'Salt bridge dissolves and cell EMF doubles to 2.20 V',
    ],
    correctIndex: 2,
    explanation:
      'When E_ext > 1.10 V, the Daniell cell acts as an electrolytic cell: the spontaneous reaction reverses, electrons are driven from Cu to Zn, copper dissolves at the Cu anode, and Zn²⁺ ions are reduced and deposited onto the zinc electrode.',
    sourceAttribution: 'ClassTurn Illustrated Chemistry Bank',
    license: 'CC-BY 4.0',
  },

  // 5. Option-Level Visual Diagrams (Chemistry Molecular Geometry VSEPR)
  {
    id: 'vis-chem-vsepr-5',
    categoryId: 'engineering',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Chemistry (JEE / NEET)',
    subject: 'Chemistry',
    topic: 'Chemical Bonding & VSEPR Theory',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Remember',
    pyq: { askedPreviously: true, examTag: 'JEE Main', year: 2021 },
    question:
      'Identify the 3D VSEPR molecular geometry diagram representing methane (CH₄), which has four bond pairs, zero lone pairs, and an ideal bond angle of 109.5°.',
    options: [
      'Linear (180°)',
      'Trigonal Planar (120°)',
      'Tetrahedral (109.5°)',
      'Bent / Angular (104.5°)',
    ],
    optionMedia: [
      { type: 'diagram', diagramId: 'mol-linear', alt: 'Linear molecular geometry diagram with 180 degree bond angle' },
      { type: 'diagram', diagramId: 'mol-trigonal-planar', alt: 'Trigonal planar molecular geometry with 120 degree bond angles' },
      { type: 'diagram', diagramId: 'mol-tetrahedral', alt: 'Tetrahedral molecular geometry with 109.5 degree bond angles' },
      { type: 'diagram', diagramId: 'mol-bent', alt: 'Bent angular molecular geometry with 104.5 degree bond angle' },
    ],
    correctIndex: 2,
    explanation:
      'Carbon in CH₄ undergoes sp³ hybridization with four equivalent C–H σ-bonds and no lone pairs on the central atom, adopting a symmetric tetrahedral geometry with H–C–H bond angles of 109.5°.',
    sourceAttribution: 'ClassTurn Illustrated Chemistry Bank',
    license: 'CC0 1.0 Public Domain',
  },

  // 6. Option-Level Visual Diagrams (GATE Digital Logic Gates)
  {
    id: 'vis-gate-logic-6',
    categoryId: 'gate',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'GATE CSE / ECE',
    subject: 'Digital Logic',
    topic: 'Logic Gates & Boolean Algebra',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Remember',
    pyq: { askedPreviously: true, examTag: 'GATE CS', year: 2021 },
    question:
      'Which standard IEEE/ANSI logic gate symbol shown below outputs HIGH (1) if and only if its two binary inputs A and B have opposite logic values (Y = A ⊕ B)?',
    options: ['AND Gate', 'OR Gate', 'NAND Gate', 'XOR Gate'],
    optionMedia: [
      { type: 'diagram', diagramId: 'gate-and', alt: 'Standard AND logic gate symbol' },
      { type: 'diagram', diagramId: 'gate-or', alt: 'Standard OR logic gate symbol' },
      { type: 'diagram', diagramId: 'gate-nand', alt: 'Standard NAND logic gate symbol with inversion bubble' },
      { type: 'diagram', diagramId: 'gate-xor', alt: 'Standard Exclusive-OR (XOR) logic gate symbol with double curved input line' },
    ],
    correctIndex: 3,
    explanation:
      'The Exclusive-OR (XOR) gate is identified by the extra curved input bar on the OR shape. Its Boolean output is Y = A′B + AB′ = A ⊕ B, which equals 1 exclusively when A ≠ B.',
    sourceAttribution: 'ClassTurn Open Engineering Bank',
    license: 'CC0 1.0 Public Domain',
  },

  // 7. Question Image (UPSC Geography Southwest Monsoon Map PYQ)
  {
    id: 'vis-upsc-monsoon-7',
    categoryId: 'civil-services',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Civil Services (UPSC / State PSC)',
    subject: 'Geography',
    topic: 'Indian Climate & Monsoon Mechanism',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'UPSC CSE Prelims', year: 2022 },
    question:
      'Study the Southwest Monsoon circulation map of India shown below. Why does the Tamil Nadu (Coromandel) coast remain comparatively dry during the June–September Southwest Monsoon season?',
    questionMedia: {
      type: 'image',
      src: './src/assets/images/mcq_geography_monsoon_india_1798177731028.jpg',
      alt: 'Map of the Indian subcontinent showing Arabian Sea and Bay of Bengal branches of the Southwest Monsoon winds.',
      caption: 'Fig 4.1 — Arabian Sea and Bay of Bengal branches of the Indian Southwest Monsoon.',
    },
    options: [
      'It lies parallel to the Bay of Bengal branch and in the rain-shadow region of the Western Ghats for the Arabian Sea branch',
      'Cold ocean currents from the Arctic suppress evaporation along the Bay of Bengal',
      'The Himalayas block all winds before they reach peninsular India',
      'High-pressure anticyclones persist over the Bay of Bengal throughout July',
    ],
    correctIndex: 0,
    explanation:
      'During June–September, the Coromandel coast lies on the leeward (rain-shadow) side of the Western Ghats for the Arabian Sea branch, and runs nearly parallel to the Bay of Bengal branch. It receives most of its rainfall later from the Retreating (Northeast) Monsoon in October–December.',
    sourceAttribution: 'ClassTurn Indian Geography Bank',
    license: 'CC-BY 4.0',
  },

  // 8. Question & Solution Diagram (JEE/GATE Wheatstone Bridge - Hard / Evaluate)
  {
    id: 'vis-phy-bridge-8',
    categoryId: 'engineering',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Engineering (JEE / GATE EE)',
    subject: 'Physics',
    topic: 'Current Electricity — Wheatstone Bridge',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'JEE Main', year: 2024 },
    question:
      'In the Wheatstone bridge circuit shown below, R₁ = 4 Ω, R₂ = 8 Ω, R₃ = 6 Ω, R₄ = 12 Ω, and the central galvanometer arm has resistance R_g = 10 Ω. Evaluate the equivalent resistance between terminals A and B.',
    questionMedia: {
      type: 'diagram',
      diagramId: 'sol-ohm-bridge',
      alt: 'Balanced Wheatstone bridge circuit with R1=4 ohm, R2=8 ohm, R3=6 ohm, R4=12 ohm and central resistor Rg=10 ohm.',
      caption: 'Fig 5.1 — Bridge network with R₁ = 4 Ω, R₂ = 8 Ω, R₃ = 6 Ω, R₄ = 12 Ω, and R_g = 10 Ω.',
    },
    options: ['6.0 Ω', '7.2 Ω', '8.5 Ω', '10.0 Ω'],
    correctIndex: 1,
    explanation:
      'First test the bridge balance ratio: R₁/R₂ = 4/8 = 1/2 and R₃/R₄ = 6/12 = 1/2. Because the bridge is balanced, zero current flows through the central 10 Ω branch. The top path is 4 + 8 = 12 Ω in parallel with the bottom path 6 + 12 = 18 Ω: R_eq = (12 × 18) / (12 + 18) = 216 / 30 = 7.2 Ω.',
    sourceAttribution: 'ClassTurn Illustrated STEM Bank',
    license: 'CC-BY 4.0',
  },

  // 9. Option-Level Visual Diagrams (SSC / CAT Circle Geometry)
  {
    id: 'vis-quant-geom-9',
    categoryId: 'ssc-railways',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Quantitative Aptitude (SSC / CAT)',
    subject: 'Geometry',
    topic: 'Circle Theorems',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'SSC CGL Tier-2', year: 2023 },
    question:
      'Which geometric diagram below illustrates the Inscribed Angle Theorem (central angle ∠AOB = 2 × inscribed angle ∠ACB on the same arc AB)?',
    options: [
      'Diagram A: Central angle 2θ and inscribed angle θ',
      'Diagram B: Radius perpendicular to tangent at point of contact',
      'Diagram C: Intersecting chords inside circle',
      'Diagram D: Parallel line creating similar triangles',
    ],
    optionMedia: [
      { type: 'diagram', diagramId: 'geom-inscribed-angle', alt: 'Circle diagram showing central angle 2 theta and circumference angle theta' },
      { type: 'diagram', diagramId: 'geom-tangent-radius', alt: 'Circle diagram showing radius meeting tangent at 90 degrees' },
      { type: 'diagram', diagramId: 'geom-secant-chord', alt: 'Circle diagram showing two intersecting chords' },
      { type: 'diagram', diagramId: 'geom-similar-triangles', alt: 'Triangle diagram with parallel line forming similar sub-triangle' },
    ],
    correctIndex: 0,
    explanation:
      'Diagram A illustrates the Inscribed Angle Theorem: the angle subtended by an arc at the center of a circle (2θ) is always twice the angle subtended by it at any point on the remaining part of the circle (θ).',
    sourceAttribution: 'ClassTurn Open Aptitude Bank',
    license: 'CC0 1.0 Public Domain',
  },

  // 10. Question Diagram (GATE CS Binary Search Tree Traversal - Hard / Analyze)
  {
    id: 'vis-gate-bst-10',
    categoryId: 'gate',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'GATE Computer Science',
    subject: 'Data Structures',
    topic: 'Binary Search Tree Traversals',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'GATE CS', year: 2022 },
    question:
      'Consider the Binary Search Tree (BST) shown below. What is the exact Post-Order traversal (Left → Right → Root) sequence of this tree?',
    questionMedia: {
      type: 'diagram',
      diagramId: 'sol-bst-traversal',
      alt: 'Binary Search Tree with root 50, left child 30 (children 20, 40), and right child 70 (children 60, 80).',
      caption: 'Fig 6.1 — Balanced Binary Search Tree rooted at node 50.',
    },
    options: [
      '20, 30, 40, 50, 60, 70, 80',
      '50, 30, 20, 40, 70, 60, 80',
      '20, 40, 30, 60, 80, 70, 50',
      '80, 70, 60, 50, 40, 30, 20',
    ],
    correctIndex: 2,
    explanation:
      'Post-order visits Left subtree → Right subtree → Root. Left subtree of 50 yields (20, 40, 30); Right subtree yields (60, 80, 70); finally root 50 is visited → 20, 40, 30, 60, 80, 70, 50.',
    sourceAttribution: 'ClassTurn Open Engineering Bank',
    license: 'CC-BY 4.0',
  },

  // 11. Question Diagram (UPSC / Banking Economics Supply-Demand Shift - Hard / Evaluate)
  {
    id: 'vis-econ-shift-11',
    categoryId: 'banking',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Economics (UPSC / RBI Grade B)',
    subject: 'Economics',
    topic: 'Market Equilibrium & Demand Shocks',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'RBI Grade B', year: 2023 },
    question:
      'In the market equilibrium graph below, the Demand curve shifts rightward from D₁ to D₂ while Supply (S) remains unchanged in the short run. What is the resulting effect on equilibrium price (P*) and equilibrium quantity (Q*)?',
    questionMedia: {
      type: 'diagram',
      diagramId: 'sol-supply-demand-shift',
      alt: 'Microeconomics graph showing upward sloping supply curve S and rightward shift of demand curve from D1 to D2 moving equilibrium from E1 to E2.',
      caption: 'Fig 7.1 — Rightward shift of market demand from D₁ to D₂ along fixed supply curve S.',
    },
    options: [
      'Equilibrium price rises and equilibrium quantity rises (E₁ → E₂)',
      'Equilibrium price falls and equilibrium quantity rises',
      'Equilibrium price rises and equilibrium quantity falls',
      'Both equilibrium price and quantity remain unchanged',
    ],
    correctIndex: 0,
    explanation:
      'A rightward shift in demand (D₁ → D₂) at the original price creates excess demand (shortage), driving price upward along the fixed supply curve until the new equilibrium E₂ is reached at both a higher price (P₂ > P₁) and higher quantity (Q₂ > Q₁).',
    sourceAttribution: 'ClassTurn Open Economics Bank',
    license: 'CC-BY 4.0',
  },

  // 12. Explanation Diagram (Logical Reasoning Venn Syllogism - Easy / Understand)
  {
    id: 'vis-reason-venn-12',
    categoryId: 'management-law',
    examId: 'visual-pyq-blooms-spotlight',
    examName: 'Visual Diagrams & PYQ Spotlight',
    branch: 'Logical Reasoning (CAT / CLAT / SSC)',
    subject: 'Logical Reasoning',
    topic: 'Syllogisms & Venn Diagrams',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Understand',
    pyq: { askedPreviously: false },
    question:
      'Statements: (1) All Engineers are Analysts. (2) No Analyst is a Poet. Which conclusion logically follows with 100% certainty?',
    options: [
      'Some Poets are Engineers',
      'No Engineer is a Poet',
      'All Analysts are Engineers',
      'Some Analysts are Poets',
    ],
    correctIndex: 1,
    explanation:
      'Because the entire set of Engineers lies completely inside the set of Analysts, and the set of Analysts is completely disjoint from Poets, no member of Engineers can belong to Poets. Therefore, "No Engineer is a Poet" necessarily follows.',
    explanationMedia: {
      type: 'diagram',
      diagramId: 'sol-venn-syllogism',
      alt: 'Venn diagram showing Engineers circle nested inside Analysts circle, with Poets circle completely separate.',
      caption: 'Solution Visual — Euler / Venn diagram confirming Engineers ∩ Poets = ∅.',
    },
    sourceAttribution: 'ClassTurn Open Aptitude Bank',
    license: 'CC0 1.0 Public Domain',
  },
];
