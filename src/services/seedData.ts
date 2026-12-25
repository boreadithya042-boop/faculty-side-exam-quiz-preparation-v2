import { EXACT_SOFTWARE_ENGINEERING_UNITS, SUBJECTS, SubjectMeta } from '../data/catalogData';
import {
  AppDatabase,
  Assessment,
  AttemptAnswer,
  McqQuestion,
  QuestionBankItem,
  StudentAttempt,
  StudentRecord,
  StudyMaterial,
  SubjectDataBundle,
  SyllabusUnit,
} from '../types';
import { computeR22Grade } from '../utils/grading';

function splitDescriptionToUnits(subject: SubjectMeta): SyllabusUnit[] {
  if (subject.code === 'CS405PC' && EXACT_SOFTWARE_ENGINEERING_UNITS.length === 5) {
    return EXACT_SOFTWARE_ENGINEERING_UNITS.map((u) => ({ ...u, id: `unit-${subject.id}-${u.unitNumber}` }));
  }

  const rawParts = subject.description
    .replace(/\.$/, '')
    .split(/,|;|\band\b/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 2);

  const fallbackTitles = [
    `Fundamentals of ${subject.name}`,
    `Core Theory & Models`,
    `Design, Methods & Architecture`,
    `Applications & Problem Solving`,
    `Advanced Topics & Case Studies`,
  ];

  return [1, 2, 3, 4, 5].map((unitNum) => {
    const raw = rawParts[unitNum - 1];
    const cleanTitle = raw
      ? raw.charAt(0).toUpperCase() + raw.slice(1).slice(0, 48)
      : fallbackTitles[unitNum - 1];
    return {
      id: `unit-${subject.id}-${unitNum}`,
      unitNumber: unitNum,
      title: cleanTitle,
      topics: raw
        ? `${cleanTitle}; Core principles; Worked examples; JNTU R22 problem sets`
        : `${subject.name} Unit ${unitNum} concepts, derivations, and exam-oriented practice.`,
      keyConcepts: raw
        ? [cleanTitle, `Unit ${unitNum} Applications`, 'R22 Exam Patterns']
        : [`Unit ${unitNum} Core`, 'Key Formulas', 'Practice Problems'],
      hours: unitNum === 1 || unitNum === 3 ? 9 : 8,
      coMapping: `CO${unitNum}`,
    };
  });
}

function buildStarterSubjectBundle(subject: SubjectMeta): SubjectDataBundle {
  return {
    units: splitDescriptionToUnits(subject),
    textbooks: [
      `JNTU Hyderabad R22 Prescribed Textbook for ${subject.name}`,
      `Standard Reference Edition — GNITC Central Library`,
    ],
    assessments: [],
    materials: [],
    questionBank: [],
  };
}

function createSeMcqs(): McqQuestion[] {
  return [
    {
      id: 'se-mcq-1',
      unitNumber: 1,
      marks: 1,
      questionText: "In Software Engineering (JNTU R22), which unit covers 'Waterfall'?",
      options: [
        'Software Process Models',
        'Requirements Engineering',
        'Design & UML Modeling',
        'Testing Strategies',
      ],
      correctIndex: 0,
      explanation: 'Unit 1 (Software Process Models) introduces Waterfall, Incremental, Spiral, Agile/Scrum, and CMMI.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'se-mcq-2',
      unitNumber: 1,
      marks: 1,
      questionText: 'Which process model explicitly integrates risk analysis at every iteration?',
      options: ['Waterfall Model', 'V-Model', 'Spiral Model', 'Big Bang Model'],
      correctIndex: 2,
      explanation: "Boehm's Spiral Model performs explicit risk assessment in quadrant 2 of every loop.",
      difficulty: 'Medium',
      bloomsLevel: 'Understand',
    },
    {
      id: 'se-mcq-3',
      unitNumber: 2,
      marks: 1,
      questionText: 'Which IEEE standard is widely referenced for writing a Software Requirements Specification (SRS)?',
      options: ['IEEE 830 / ISO 29148', 'IEEE 802.11', 'IEEE 754', 'IEEE 1076'],
      correctIndex: 0,
      explanation: 'IEEE 830 (superseded by ISO/IEC/IEEE 29148) defines the structure and quality criteria of an SRS.',
      difficulty: 'Medium',
      bloomsLevel: 'Remember',
    },
    {
      id: 'se-mcq-4',
      unitNumber: 2,
      marks: 1,
      questionText: 'Response time under 2 seconds for 1,000 concurrent users is an example of:',
      options: ['Functional requirement', 'Non-functional requirement', 'Domain assumption', 'Design pattern'],
      correctIndex: 1,
      explanation: 'Performance, security, reliability, and usability constraints are non-functional requirements.',
      difficulty: 'Easy',
      bloomsLevel: 'Apply',
    },
    {
      id: 'se-mcq-5',
      unitNumber: 3,
      marks: 1,
      questionText: 'Ideal modular software design aims for:',
      options: [
        'Low cohesion and high coupling',
        'High cohesion and high coupling',
        'High cohesion and low coupling',
        'Low cohesion and low coupling',
      ],
      correctIndex: 2,
      explanation: 'High cohesion keeps module responsibilities focused; low coupling minimizes inter-module dependencies.',
      difficulty: 'Easy',
      bloomsLevel: 'Understand',
    },
    {
      id: 'se-mcq-6',
      unitNumber: 3,
      marks: 1,
      questionText: 'Which UML diagram best captures chronological message passing between objects for a scenario?',
      options: ['Class diagram', 'Deployment diagram', 'Sequence diagram', 'Component diagram'],
      correctIndex: 2,
      explanation: 'Sequence diagrams show time-ordered interactions along lifelines.',
      difficulty: 'Medium',
      bloomsLevel: 'Remember',
    },
    {
      id: 'se-mcq-7',
      unitNumber: 4,
      marks: 1,
      questionText: 'For a control-flow graph with E = 11 edges, N = 9 nodes, and P = 1 connected component, Cyclomatic Complexity V(G) is:',
      options: ['2', '3', '4', '5'],
      correctIndex: 2,
      explanation: 'V(G) = E - N + 2P = 11 - 9 + 2(1) = 4 independent basis paths.',
      difficulty: 'Medium',
      bloomsLevel: 'Apply',
    },
    {
      id: 'se-mcq-8',
      unitNumber: 5,
      marks: 1,
      questionText: 'In an RMMM plan, the three pillars of risk management are:',
      options: [
        'Review, Measure, Merge, Monitor',
        'Risk Mitigation, Monitoring, and Management',
        'Regression, Maintenance, Modeling, Metrics',
        'Reliability, Maturity, Mobility, Modularity',
      ],
      correctIndex: 1,
      explanation: 'RMMM stands for Risk Mitigation, Monitoring, and Management.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
  ];
}

function createDmMcqs(): McqQuestion[] {
  return [
    {
      id: 'dm-mcq-1',
      unitNumber: 1,
      marks: 1,
      questionText: 'The contrapositive of the implication p → q is:',
      options: ['q → p', '¬p → ¬q', '¬q → ¬p', 'p ∧ ¬q'],
      correctIndex: 2,
      explanation: '¬q → ¬p is logically equivalent to p → q.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'dm-mcq-2',
      unitNumber: 2,
      marks: 1,
      questionText: 'An equivalence relation on a non-empty set must be:',
      options: [
        'Reflexive, symmetric, and antisymmetric',
        'Reflexive, symmetric, and transitive',
        'Irreflexive, symmetric, and transitive',
        'Reflexive, antisymmetric, and transitive',
      ],
      correctIndex: 1,
      explanation: 'Equivalence relations satisfy reflexivity, symmetry, and transitivity.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'dm-mcq-3',
      unitNumber: 3,
      marks: 1,
      questionText: 'How many bit strings of length 6 contain exactly two 1s?',
      options: ['12', '15', '20', '30'],
      correctIndex: 1,
      explanation: 'C(6, 2) = (6 × 5) / 2 = 15.',
      difficulty: 'Medium',
      bloomsLevel: 'Apply',
    },
    {
      id: 'dm-mcq-4',
      unitNumber: 4,
      marks: 1,
      questionText: 'The characteristic equation of aₙ = 5aₙ₋₁ - 6aₙ₋₂ yields roots:',
      options: ['r = 1, 6', 'r = 2, 3', 'r = -2, -3', 'r = 2, -3'],
      correctIndex: 1,
      explanation: 'r² - 5r + 6 = 0 factors to (r - 2)(r - 3) = 0.',
      difficulty: 'Medium',
      bloomsLevel: 'Apply',
    },
    {
      id: 'dm-mcq-5',
      unitNumber: 5,
      marks: 1,
      questionText: 'By Euler’s formula for a connected planar graph with V vertices, E edges, and F faces:',
      options: ['V + E - F = 2', 'V - E + F = 2', 'V + F - E = 1', 'V + E + F = 2'],
      correctIndex: 1,
      explanation: 'Euler’s theorem states V - E + F = 2 for every connected planar embedding.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'dm-mcq-6',
      unitNumber: 5,
      marks: 1,
      questionText: 'A connected simple graph has an Euler circuit if and only if:',
      options: [
        'It has at least one vertex of odd degree',
        'Every vertex has even degree',
        'It is bipartite',
        'It contains no cycles',
      ],
      correctIndex: 1,
      explanation: 'Euler’s theorem guarantees an Euler circuit iff the graph is connected and all vertex degrees are even.',
      difficulty: 'Medium',
      bloomsLevel: 'Understand',
    },
  ];
}

function createBefaMcqs(): McqQuestion[] {
  return [
    {
      id: 'befa-mcq-1',
      unitNumber: 1,
      marks: 1,
      questionText: 'Which elasticity measures percentage change in quantity demanded due to percentage change in income?',
      options: ['Price elasticity', 'Cross elasticity', 'Income elasticity', 'Promotional elasticity'],
      correctIndex: 2,
      explanation: 'Income elasticity (Ey) evaluates sensitivity of demand to changes in consumer income.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'befa-mcq-2',
      unitNumber: 2,
      marks: 1,
      questionText: 'In a perfectly competitive market, individual firms are:',
      options: ['Price makers', 'Price takers', 'Sole monopolists', 'Cartel leaders'],
      correctIndex: 1,
      explanation: 'Homogeneous products and many sellers make each firm a price taker.',
      difficulty: 'Easy',
      bloomsLevel: 'Understand',
    },
    {
      id: 'befa-mcq-3',
      unitNumber: 3,
      marks: 1,
      questionText: 'Break-even point (in units) equals:',
      options: [
        'Fixed Cost / Selling Price',
        'Variable Cost / Contribution per unit',
        'Fixed Cost / Contribution per unit',
        'Total Cost / Profit',
      ],
      correctIndex: 2,
      explanation: 'BEP (units) = Fixed Costs / (Selling Price per unit − Variable Cost per unit).',
      difficulty: 'Medium',
      bloomsLevel: 'Apply',
    },
    {
      id: 'befa-mcq-4',
      unitNumber: 4,
      marks: 1,
      questionText: 'The fundamental accounting equation is:',
      options: [
        'Assets = Liabilities − Equity',
        'Assets = Liabilities + Owner’s Equity',
        'Equity = Assets + Liabilities',
        'Revenue = Assets − Expenses',
      ],
      correctIndex: 1,
      explanation: 'Balance sheet equilibrium requires Assets = Liabilities + Equity.',
      difficulty: 'Easy',
      bloomsLevel: 'Remember',
    },
    {
      id: 'befa-mcq-5',
      unitNumber: 5,
      marks: 1,
      questionText: 'A Current Ratio of 2:1 indicates:',
      options: [
        'Healthy short-term liquidity benchmark',
        'Imminent insolvency',
        'Zero working capital',
        'Excessive long-term debt',
      ],
      correctIndex: 0,
      explanation: 'A 2:1 current ratio is the classic benchmark showing ₹2 of current assets per ₹1 of current liability.',
      difficulty: 'Medium',
      bloomsLevel: 'Analyze',
    },
  ];
}

function makeAttemptAnswers(mcqs: McqQuestion[], correctPattern: boolean[], fallbackTopic?: string): AttemptAnswer[] {
  return mcqs.map((q, idx) => {
    const isCorrect = correctPattern[idx] ?? false;
    const wrongIdx = ((q.correctIndex + 1) % 4) as 0 | 1 | 2 | 3;
    return {
      questionId: q.id,
      questionText: q.questionText,
      unitNumber: q.unitNumber,
      kind: 'mcq',
      maxMarks: q.marks,
      awardedMarks: isCorrect ? q.marks : 0,
      selectedOptionIndex: isCorrect ? q.correctIndex : wrongIdx,
      correctOptionIndex: q.correctIndex,
      options: q.options,
      expectedSummary: q.explanation || fallbackTopic,
      isCorrect,
    };
  });
}

function buildSeedAttempt(params: {
  id: string;
  student: StudentRecord;
  subject: SubjectMeta;
  assessmentId: string;
  assessmentTitle: string;
  attemptType: 'quiz' | 'exam';
  answers: AttemptAnswer[];
  timeTakenSeconds: number;
  submittedAt: string;
  aiSummary: string;
}): StudentAttempt {
  const totalScore = params.answers.reduce((acc, a) => acc + a.awardedMarks, 0);
  const maxScore = params.answers.reduce((acc, a) => acc + a.maxMarks, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
  const gradeInfo = computeR22Grade(percentage);
  return {
    id: params.id,
    studentId: params.student.id,
    studentName: params.student.name,
    studentRollNo: params.student.rollNo,
    subjectId: params.subject.id,
    subjectCode: params.subject.code,
    subjectName: params.subject.name,
    collegeCode: params.student.collegeCode,
    branchCode: params.student.branchCode,
    semesterNumber: params.subject.semesterNumber,
    assessmentId: params.assessmentId,
    assessmentTitle: params.assessmentTitle,
    attemptType: params.attemptType,
    totalScore: Math.round(totalScore * 10) / 10,
    maxScore,
    percentage,
    grade: gradeInfo.grade,
    gradePoints: gradeInfo.points,
    passed: percentage >= 40,
    timeTakenSeconds: params.timeTakenSeconds,
    submittedAt: params.submittedAt,
    aiSummary: params.aiSummary,
    answers: params.answers,
  };
}

function makeGenericMcqs(subject: SubjectMeta, count: number): McqQuestion[] {
  const unitTitles = [
    'Foundations & Terminology',
    'Core Models & Methods',
    'System Architecture & Design',
    'Analysis & Verification',
    'Advanced Applications & Review',
  ];
  return Array.from({ length: count }, (_, i) => {
    const unitNum = (i % 5) + 1;
    return {
      id: `gen-${subject.id}-q${i + 1}`,
      unitNumber: unitNum,
      marks: 1,
      questionText: `${subject.name} (${subject.code}) — Unit ${unitNum} concept check #${i + 1}: Which principle best aligns with ${unitTitles[unitNum - 1]}?`,
      options: [
        `Structured ${unitTitles[unitNum - 1]} method`,
        'Unbounded heuristic shortcut',
        'Deprecated legacy protocol',
        'Manual ad-hoc workaround',
      ],
      correctIndex: (i % 4) as 0 | 1 | 2 | 3,
      explanation: `Reviewed under ${subject.name} Unit ${unitNum} (${unitTitles[unitNum - 1]}).`,
      difficulty: i % 3 === 0 ? 'Easy' : i % 3 === 1 ? 'Medium' : 'Hard',
      bloomsLevel: i % 2 === 0 ? 'Understand' : 'Apply',
    };
  });
}

export function createInitialDatabase(): AppDatabase {
  const subjectsData: Record<number, SubjectDataBundle> = {};
  for (const subject of SUBJECTS) {
    subjectsData[subject.id] = buildStarterSubjectBundle(subject);
  }

  const findSub = (code: string, branch = 'CSE') =>
    SUBJECTS.find((s) => s.code === code && s.branchCode === branch) ||
    SUBJECTS.find((s) => s.code === code);

  const se = findSub('CS405PC', 'CSE')!;
  const dm = findSub('CS401PC', 'CSE')!;
  const befa = findSub('SM402MS', 'CSE')!;
  const ml = findSub('CS601PC', 'CSE') || SUBJECTS.find((s) => s.name.includes('Machine Learning'));
  const os = SUBJECTS.find((s) => s.name === 'Operating Systems' && s.branchCode === 'CSE');
  const daa = SUBJECTS.find((s) => s.name.includes('Design & Analysis of Algorithms') && s.branchCode === 'CSE');
  const cn = SUBJECTS.find((s) => s.name === 'Computer Networks' && s.branchCode === 'CSE');
  const da = SUBJECTS.find((s) => s.name === 'Data Analytics' && s.branchCode === 'CSE');
  const ds = SUBJECTS.find((s) => s.name === 'Data Structures' && s.branchCode === 'CSE');

  const seMcqs = createSeMcqs();
  const dmMcqs = createDmMcqs();
  const befaMcqs = createBefaMcqs();

  // Software Engineering (CS405PC) — showcase subject matching screenshots
  if (se) {
    const seQuiz: Assessment = {
      id: 'quiz-se-active-1',
      subjectId: se.id,
      collegeCode: 'GNITC',
      kind: 'quiz',
      title: 'Software Engineering — Active Concept Quiz',
      description: 'JNTU R22 syllabus-aligned active quiz for Software Engineering with instant AI-summarized answers.',
      unitFilter: null,
      difficulty: 'Medium',
      durationMinutes: 12,
      passingPercentage: 40,
      status: 'published',
      shuffleQuestions: false,
      showAiSummary: true,
      instructions: 'Answer all 8 MCQs within 12 minutes. Use keys A–D or arrow keys to navigate quickly.',
      mcqs: seMcqs,
      descriptive: [],
      createdBy: 'Dr. Geeta Tripathi',
      createdAt: '2026-12-10T09:30:00+05:30',
      updatedAt: '2026-12-20T14:15:00+05:30',
    };

    const seExam: Assessment = {
      id: 'exam-se-model-1',
      subjectId: se.id,
      collegeCode: 'GNITC',
      kind: 'exam',
      examType: 'Model Exam',
      title: 'Software Engineering — Subject Model Exam',
      description: 'Part A objective MCQs + Part B descriptive exam questions for Software Engineering, graded & summarized by AI.',
      unitFilter: null,
      difficulty: 'Hard',
      durationMinutes: 30,
      passingPercentage: 40,
      status: 'published',
      shuffleQuestions: false,
      showAiSummary: true,
      instructions: 'Part A carries 5 × 1 = 5 marks (all compulsory). Part B carries 2 × 10 = 20 marks with internal choice.',
      mcqs: seMcqs.slice(0, 5),
      descriptive: [
        {
          id: 'se-desc-1',
          unitNumber: 1,
          marks: 10,
          questionText: 'Compare Waterfall, Spiral, and Agile/Scrum process models with neat diagrams and justify when each model is optimal.',
          orChoiceText: 'Explain Capability Maturity Model Integration (CMMI) levels 1–5 and describe how organizations transition between maturity stages.',
          modelAnswer: 'Structure response with: (1) Phase workflow diagram for each model, (2) Risk handling & requirement volatility comparison table, (3) Ideal project examples (fixed-scope regulatory vs exploratory product).',
          rubricNotes: '4 marks diagrams, 4 marks comparison matrix, 2 marks scenario justification.',
          frequencyTag: 'Repeated',
          difficulty: 'Medium',
          bloomsLevel: 'Analyze',
        },
        {
          id: 'se-desc-2',
          unitNumber: 4,
          marks: 10,
          questionText: 'Illustrate White-Box Basis Path Testing using a Flow Graph for a triangle classification routine. Compute Cyclomatic Complexity and derive independent test cases.',
          orChoiceText: 'Differentiate between Unit, Integration (Top-Down vs Bottom-Up), System, and Acceptance testing with drivers and stubs.',
          modelAnswer: 'Include annotated CFG (nodes/edges/regions), V(G) = E - N + 2P calculation, independent basis paths list, and a table mapping path → input → expected output.',
          rubricNotes: '3 marks CFG, 2 marks V(G) formula, 5 marks test case derivation.',
          frequencyTag: 'High Yield',
          difficulty: 'Hard',
          bloomsLevel: 'Apply',
        },
      ],
      createdBy: 'Dr. Geeta Tripathi',
      createdAt: '2026-12-12T11:00:00+05:30',
      updatedAt: '2026-12-22T16:40:00+05:30',
    };

    const seMaterials: StudyMaterial[] = [
      {
        id: 'mat-se-syl-1',
        subjectId: se.id,
        collegeCode: 'GNITC',
        kind: 'syllabus',
        category: 'Syllabus PDF',
        title: 'JNTU R22 Official Syllabus — Software Engineering (CS405PC)',
        description: 'Complete 5-unit syllabus copy including Course Objectives, CO-PO mapping, and prescribed textbook editions.',
        unitNumber: null,
        status: 'published',
        externalUrl: 'https://jntuh.ac.in',
        uploadedBy: 'Dr. Geeta Tripathi',
        uploadedAt: '2026-12-01T10:00:00+05:30',
        downloadCount: 142,
      },
      {
        id: 'mat-se-note-1',
        subjectId: se.id,
        collegeCode: 'GNITC',
        kind: 'note',
        category: 'Lecture Notes',
        title: 'Unit 1 — SDLC, Spiral & Agile/Scrum Condensed Notes',
        description: 'High-yield exam revision notes comparing Waterfall, Prototyping, Spiral, and Scrum sprint ceremonies.',
        unitNumber: 1,
        status: 'published',
        externalUrl: 'https://quiz-examination-student-applicatio.vercel.app',
        uploadedBy: 'Dr. Geeta Tripathi',
        uploadedAt: '2026-12-05T11:30:00+05:30',
        downloadCount: 98,
      },
      {
        id: 'mat-se-note-2',
        subjectId: se.id,
        collegeCode: 'GNITC',
        kind: 'note',
        category: 'Slide Deck',
        title: 'Unit 3 — UML Class, Use-Case & Sequence Diagram Walkthrough',
        description: 'Annotated architectural diagrams and cohesion vs coupling case studies from lab sessions.',
        unitNumber: 3,
        status: 'published',
        uploadedBy: 'Dr. Geeta Tripathi',
        uploadedAt: '2026-12-14T15:20:00+05:30',
        downloadCount: 74,
      },
      {
        id: 'mat-se-note-3',
        subjectId: se.id,
        collegeCode: 'GNITC',
        kind: 'note',
        category: 'Formula Sheet',
        title: 'Unit 4 & 5 — Testing Metrics, Cyclomatic Complexity & RMMM Cheat Sheet',
        description: 'Quick-reference sheet for V(G), MTBF, Defect Density, and ISO 9001 SQA checklists.',
        unitNumber: 4,
        status: 'published',
        uploadedBy: 'Dr. Geeta Tripathi',
        uploadedAt: '2026-12-18T17:10:00+05:30',
        downloadCount: 61,
      },
    ];

    const seQb: QuestionBankItem[] = [
      {
        id: 'qb-se-1',
        subjectId: se.id,
        kind: 'descriptive',
        unitNumber: 1,
        marksWeight: '10 Marks',
        frequencyTag: 'Repeated',
        difficulty: 'Medium',
        bloomsLevel: 'Analyze',
        questionText: 'Summarize the key concepts and methods of Software Process Models in Software Engineering.',
        shortSummaryAnswer:
          'Unit 1 (Software Process Models) covers: Waterfall; Incremental; Spiral; Agile/Scrum; CMMI. Write crisp definitions, step-by-step diagrams, and compare key techniques in tabular form for full marks.',
        createdAt: '2026-12-08T10:00:00+05:30',
      },
      {
        id: 'qb-se-2',
        subjectId: se.id,
        kind: 'descriptive',
        unitNumber: 2,
        marksWeight: '10 Marks',
        frequencyTag: 'High Yield',
        difficulty: 'Medium',
        bloomsLevel: 'Understand',
        questionText: 'Explain the structure of an IEEE 830 SRS document and differentiate functional vs non-functional requirements with an ATM case study.',
        shortSummaryAnswer:
          'Cover Introduction, Overall Description, Specific Requirements, and Appendices. Give 4 concrete functional specs (withdraw, balance check) and 4 measurable NFRs (latency, encryption, uptime).',
        createdAt: '2026-12-11T10:00:00+05:30',
      },
      {
        id: 'qb-se-3',
        subjectId: se.id,
        kind: 'mcq',
        unitNumber: 4,
        marksWeight: '1 Mark',
        frequencyTag: 'Standard',
        difficulty: 'Medium',
        bloomsLevel: 'Apply',
        questionText: 'Which white-box testing technique relies on McCabe’s Cyclomatic Complexity metric?',
        options: ['Equivalence Partitioning', 'Boundary Value Analysis', 'Basis Path Testing', 'Ad-hoc Testing'],
        correctIndex: 2,
        shortSummaryAnswer: 'Basis Path Testing uses V(G) = E - N + 2P to guarantee every linearly independent path runs at least once.',
        createdAt: '2026-12-15T10:00:00+05:30',
      },
    ];

    subjectsData[se.id].assessments = [seQuiz, seExam];
    subjectsData[se.id].materials = seMaterials;
    subjectsData[se.id].questionBank = seQb;
  }

  // Discrete Mathematics (CS401PC)
  if (dm) {
    subjectsData[dm.id].assessments = [
      {
        id: 'quiz-dm-1',
        subjectId: dm.id,
        collegeCode: 'GNITC',
        kind: 'quiz',
        title: 'Discrete Mathematics — Active Concept Quiz',
        description: 'Logic, equivalence relations, combinatorics, recurrences, and graph theory practice quiz.',
        unitFilter: null,
        difficulty: 'Medium',
        durationMinutes: 10,
        passingPercentage: 40,
        status: 'published',
        shuffleQuestions: false,
        showAiSummary: true,
        mcqs: dmMcqs,
        descriptive: [],
        createdBy: 'Prof. Raghavendra Rao',
        createdAt: '2026-12-09T11:00:00+05:30',
        updatedAt: '2026-12-19T14:00:00+05:30',
      },
      {
        id: 'exam-dm-1',
        subjectId: dm.id,
        collegeCode: 'GNITC',
        kind: 'exam',
        examType: 'Mid-1',
        title: 'Discrete Mathematics — Mid-1 Model Exam',
        description: 'Objective Part A + Proof-based Part B covering Units I–III.',
        unitFilter: null,
        difficulty: 'Hard',
        durationMinutes: 45,
        passingPercentage: 40,
        status: 'published',
        shuffleQuestions: false,
        showAiSummary: true,
        mcqs: dmMcqs.slice(0, 5),
        descriptive: [
          {
            id: 'dm-desc-1',
            unitNumber: 1,
            marks: 10,
            questionText: 'Prove using logical equivalences that (p → q) ∧ (p → r) ≡ p → (q ∧ r).',
            modelAnswer: 'Expand implications using ¬p ∨ q, apply distributive law over conjunction, then fold back to implication.',
            frequencyTag: 'Repeated',
            difficulty: 'Medium',
            bloomsLevel: 'Apply',
          },
        ],
        createdBy: 'Prof. Raghavendra Rao',
        createdAt: '2026-12-14T09:00:00+05:30',
        updatedAt: '2026-12-20T09:00:00+05:30',
      },
    ];
    subjectsData[dm.id].materials = [
      {
        id: 'mat-dm-note-1',
        subjectId: dm.id,
        collegeCode: 'GNITC',
        kind: 'note',
        category: 'Formula Sheet',
        title: 'Units I–V — Logic Laws, Generating Functions & Graph Theorems',
        description: 'One-page cheat sheet covering tautologies, Pigeonhole Principle, and Euler/Hamiltonian checks.',
        unitNumber: null,
        status: 'published',
        uploadedBy: 'Prof. Raghavendra Rao',
        uploadedAt: '2026-12-12T13:00:00+05:30',
        downloadCount: 83,
      },
    ];
  }

  // BEFA (SM402MS)
  if (befa) {
    subjectsData[befa.id].assessments = [
      {
        id: 'quiz-befa-1',
        subjectId: befa.id,
        collegeCode: 'GNITC',
        kind: 'quiz',
        title: 'BEFA — Demand, BEP & Accounting Ratios Quiz',
        description: 'Essential objective revision covering Units I–V for JNTU R22 Semester 4.',
        unitFilter: null,
        difficulty: 'Easy',
        durationMinutes: 10,
        passingPercentage: 40,
        status: 'published',
        shuffleQuestions: false,
        showAiSummary: true,
        mcqs: befaMcqs,
        descriptive: [],
        createdBy: 'Dr. Kavitha Nair',
        createdAt: '2026-12-11T10:30:00+05:30',
        updatedAt: '2026-12-18T16:00:00+05:30',
      },
    ];
  }

  // Student roster (realistic GNITC JNTU R22 cohort + Guest Student mirroring live demo)
  const students: StudentRecord[] = [
    { id: 'stu-guest', rollNo: 'GUEST-001', name: 'Guest Student', email: 'guest.student@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'Demo', isGuest: true },
    { id: 'stu-01', rollNo: '22WJ1A0501', name: 'Aarav Reddy', email: 'aarav.501@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'A' },
    { id: 'stu-02', rollNo: '22WJ1A0502', name: 'Ananya Sharma', email: 'ananya.502@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'A' },
    { id: 'stu-03', rollNo: '22WJ1A0503', name: 'Karthik Varma', email: 'karthik.503@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'A' },
    { id: 'stu-04', rollNo: '22WJ1A0504', name: 'Sneha Kulkarni', email: 'sneha.504@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'B' },
    { id: 'stu-05', rollNo: '22WJ1A0505', name: 'Rohan Deshmukh', email: 'rohan.505@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'B' },
    { id: 'stu-06', rollNo: '22WJ1A0506', name: 'Meghana Rao', email: 'meghana.506@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'B' },
    { id: 'stu-07', rollNo: '22WJ1A0507', name: 'Sai Krishna Goud', email: 'saikrishna.507@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'A' },
    { id: 'stu-08', rollNo: '22WJ1A0508', name: 'Divya Nair', email: 'divya.508@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'C' },
    { id: 'stu-09', rollNo: '22WJ1A0509', name: 'Vikramaditya Joshi', email: 'vikram.509@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'C' },
    { id: 'stu-10', rollNo: '22WJ1A0510', name: 'Priyanka Iyer', email: 'priyanka.510@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'A' },
    { id: 'stu-11', rollNo: '22WJ1A0511', name: 'Nikhil Kumar', email: 'nikhil.511@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'C' },
    { id: 'stu-12', rollNo: '22WJ1A0512', name: 'Harshini Patel', email: 'harshini.512@gnitc.ac.in', collegeCode: 'GNITC', branchCode: 'CSE', semesterNumber: 4, section: 'B' },
  ];

  const byId = (id: string) => students.find((s) => s.id === id)!;
  const attempts: StudentAttempt[] = [];

  // Software Engineering cohort attempts (rich individual question data)
  const sePatterns: { sid: string; pattern: boolean[]; secs: number; date: string; summary: string }[] = [
    { sid: 'stu-01', pattern: [true, true, true, true, true, true, true, true], secs: 412, date: '2026-12-21T10:15:00+05:30', summary: 'Outstanding mastery across all 5 SDLC, UML, and testing units.' },
    { sid: 'stu-02', pattern: [true, true, true, true, true, true, true, false], secs: 488, date: '2026-12-21T10:28:00+05:30', summary: 'Strong fundamentals; review RMMM risk terminology in Unit 5.' },
    { sid: 'stu-03', pattern: [true, false, true, false, false, false, false, false], secs: 315, date: '2026-12-21T10:42:00+05:30', summary: 'Needs targeted revision in Unit 3 UML diagrams, Unit 4 V(G), and Unit 5 SQA.' },
    { sid: 'stu-04', pattern: [true, true, true, true, true, false, true, false], secs: 520, date: '2026-12-22T09:18:00+05:30', summary: 'Consistent performance; practice sequence vs class diagram cues.' },
    { sid: 'stu-05', pattern: [true, true, false, true, true, false, false, false], secs: 465, date: '2026-12-22T11:05:00+05:30', summary: 'Solid grasp of Unit 1 & 2 concepts; revise Cyclomatic Complexity formula.' },
    { sid: 'stu-06', pattern: [true, true, true, true, true, true, true, true], secs: 390, date: '2026-12-22T14:22:00+05:30', summary: 'Top percentile score with fast completion time.' },
    { sid: 'stu-07', pattern: [true, false, false, true, true, false, false, false], secs: 540, date: '2026-12-23T09:50:00+05:30', summary: 'Borderline pass (37.5%). Schedule faculty office-hour check-in before Mid-2.' },
    { sid: 'stu-08', pattern: [true, true, true, false, true, true, false, true], secs: 448, date: '2026-12-23T15:10:00+05:30', summary: 'Very good overall; focus on White-Box basis path calculations.' },
    { sid: 'stu-09', pattern: [true, false, false, false, true, false, false, false], secs: 280, date: '2026-12-24T10:00:00+05:30', summary: 'At-risk score. Rushed attempt (4m 40s); recommend reviewing Units 2–5 notes.' },
    { sid: 'stu-10', pattern: [true, true, true, true, true, true, false, true], secs: 430, date: '2026-12-24T11:45:00+05:30', summary: 'Excellent clarity across requirements, UML, and risk planning.' },
    { sid: 'stu-11', pattern: [true, true, false, true, false, true, true, false], secs: 512, date: '2026-12-24T16:12:00+05:30', summary: 'Good analytical accuracy in testing; strengthen cohesion/coupling definitions.' },
    { sid: 'stu-12', pattern: [true, true, true, true, true, false, true, true], secs: 405, date: '2026-12-25T09:30:00+05:30', summary: 'Strong preparation; minor slip on sequence diagram interaction focus.' },
  ];

  sePatterns.forEach((p, idx) => {
    attempts.push(
      buildSeedAttempt({
        id: `att-se-quiz-${idx + 1}`,
        student: byId(p.sid),
        subject: se,
        assessmentId: 'quiz-se-active-1',
        assessmentTitle: 'Software Engineering — Active Concept Quiz',
        attemptType: 'quiz',
        answers: makeAttemptAnswers(seMcqs, p.pattern),
        timeTakenSeconds: p.secs,
        submittedAt: p.date,
        aiSummary: p.summary,
      }),
    );
  });

  // Add SE Model Exam attempts (Part A + Part B) for top & struggling students
  const seExamSamples: { sid: string; mcqOk: boolean[]; d1: number; d2: number; date: string; note: string }[] = [
    { sid: 'stu-01', mcqOk: [true, true, true, true, true], d1: 9, d2: 9, date: '2026-12-23T11:20:00+05:30', note: 'Well-structured diagrams and complete Cyclomatic Complexity derivation.' },
    { sid: 'stu-02', mcqOk: [true, true, true, true, false], d1: 8, d2: 8, date: '2026-12-23T12:00:00+05:30', note: 'Strong comparison matrix; expand edge-case test vectors in Part B.' },
    { sid: 'stu-03', mcqOk: [true, false, false, true, false], d1: 4, d2: 3, date: '2026-12-23T14:15:00+05:30', note: 'Incomplete flow graph in Q2. Needs guided practice on basis paths.' },
    { sid: 'stu-04', mcqOk: [true, true, true, true, true], d1: 8, d2: 7, date: '2026-12-24T13:10:00+05:30', note: 'Clear conceptual explanation; verify E - N + 2P substitution.' },
    { sid: 'stu-06', mcqOk: [true, true, true, true, true], d1: 10, d2: 9, date: '2026-12-24T15:30:00+05:30', note: 'Model-level exam script with crisp comparisons and test matrix.' },
    { sid: 'stu-09', mcqOk: [true, false, false, false, true], d1: 3, d2: 2, date: '2026-12-25T10:05:00+05:30', note: 'Below pass threshold; assign Unit 1 & 4 remedial worksheet.' },
    { sid: 'stu-10', mcqOk: [true, true, false, true, true], d1: 9, d2: 8, date: '2026-12-25T11:40:00+05:30', note: 'Consistent Part B quality; double-check IEEE 830 standard label.' },
  ];

  seExamSamples.forEach((es, idx) => {
    const mcqAns = makeAttemptAnswers(seMcqs.slice(0, 5), es.mcqOk);
    const descAns: AttemptAnswer[] = [
      {
        questionId: 'se-desc-1',
        questionText: 'Compare Waterfall, Spiral, and Agile/Scrum process models with neat diagrams.',
        unitNumber: 1,
        kind: 'descriptive',
        maxMarks: 10,
        awardedMarks: es.d1,
        writtenAnswer: '[Descriptive response submitted via answer sheet]',
        expectedSummary: 'Diagrams + risk/flexibility matrix + scenario justification.',
        isCorrect: es.d1 >= 4,
      },
      {
        questionId: 'se-desc-2',
        questionText: 'Illustrate White-Box Basis Path Testing and compute Cyclomatic Complexity.',
        unitNumber: 4,
        kind: 'descriptive',
        maxMarks: 10,
        awardedMarks: es.d2,
        writtenAnswer: '[Descriptive response submitted via answer sheet]',
        expectedSummary: 'CFG + V(G) = E - N + 2P + independent basis path test cases.',
        isCorrect: es.d2 >= 4,
      },
    ];
    attempts.push(
      buildSeedAttempt({
        id: `att-se-exam-${idx + 1}`,
        student: byId(es.sid),
        subject: se,
        assessmentId: 'exam-se-model-1',
        assessmentTitle: 'Software Engineering — Subject Model Exam',
        attemptType: 'exam',
        answers: [...mcqAns, ...descAns],
        timeTakenSeconds: 1380 + idx * 95,
        submittedAt: es.date,
        aiSummary: es.note,
      }),
    );
  });

  // Discrete Mathematics attempts
  const dmPatterns: { sid: string; ok: boolean[]; secs: number; date: string }[] = [
    { sid: 'stu-01', ok: [true, true, true, true, true, false], secs: 360, date: '2026-12-20T10:10:00+05:30' },
    { sid: 'stu-02', ok: [true, true, false, true, true, true], secs: 410, date: '2026-12-20T11:00:00+05:30' },
    { sid: 'stu-03', ok: [true, false, false, true, false, false], secs: 390, date: '2026-12-20T12:15:00+05:30' },
    { sid: 'stu-04', ok: [true, true, true, false, true, true], secs: 455, date: '2026-12-21T15:00:00+05:30' },
    { sid: 'stu-05', ok: [true, true, true, true, false, false], secs: 420, date: '2026-12-22T09:10:00+05:30' },
    { sid: 'stu-06', ok: [true, true, true, true, true, true], secs: 310, date: '2026-12-22T10:40:00+05:30' },
    { sid: 'stu-08', ok: [true, true, false, true, true, false], secs: 430, date: '2026-12-23T13:25:00+05:30' },
    { sid: 'stu-10', ok: [true, true, true, false, true, true], secs: 395, date: '2026-12-24T09:50:00+05:30' },
    { sid: 'stu-11', ok: [false, true, true, false, true, false], secs: 470, date: '2026-12-24T17:10:00+05:30' },
    { sid: 'stu-12', ok: [true, true, true, true, false, true], secs: 380, date: '2026-12-25T08:50:00+05:30' },
  ];

  dmPatterns.forEach((p, idx) => {
    attempts.push(
      buildSeedAttempt({
        id: `att-dm-quiz-${idx + 1}`,
        student: byId(p.sid),
        subject: dm,
        assessmentId: 'quiz-dm-1',
        assessmentTitle: 'Discrete Mathematics — Active Concept Quiz',
        attemptType: 'quiz',
        answers: makeAttemptAnswers(dmMcqs, p.ok),
        timeTakenSeconds: p.secs,
        submittedAt: p.date,
        aiSummary: 'Evaluated on propositional logic, relations, combinatorics, recurrences, and planar graphs.',
      }),
    );
  });

  // BEFA attempts
  const befaPatterns: { sid: string; ok: boolean[]; secs: number; date: string }[] = [
    { sid: 'stu-01', ok: [true, true, true, true, true], secs: 240, date: '2026-12-19T09:30:00+05:30' },
    { sid: 'stu-02', ok: [true, true, true, true, false], secs: 290, date: '2026-12-19T10:15:00+05:30' },
    { sid: 'stu-03', ok: [true, true, false, true, false], secs: 300, date: '2026-12-19T14:20:00+05:30' },
    { sid: 'stu-04', ok: [true, true, true, true, true], secs: 265, date: '2026-12-20T16:10:00+05:30' },
    { sid: 'stu-05', ok: [true, false, true, true, false], secs: 330, date: '2026-12-21T11:30:00+05:30' },
    { sid: 'stu-07', ok: [true, true, false, false, false], secs: 350, date: '2026-12-22T12:40:00+05:30' },
    { sid: 'stu-09', ok: [false, true, false, true, false], secs: 295, date: '2026-12-23T16:00:00+05:30' },
    { sid: 'stu-12', ok: [true, true, true, true, true], secs: 225, date: '2026-12-24T12:20:00+05:30' },
  ];

  befaPatterns.forEach((p, idx) => {
    attempts.push(
      buildSeedAttempt({
        id: `att-befa-quiz-${idx + 1}`,
        student: byId(p.sid),
        subject: befa,
        assessmentId: 'quiz-befa-1',
        assessmentTitle: 'BEFA — Demand, BEP & Accounting Ratios Quiz',
        attemptType: 'quiz',
        answers: makeAttemptAnswers(befaMcqs, p.ok),
        timeTakenSeconds: p.secs,
        submittedAt: p.date,
        aiSummary: 'Evaluated on elasticity, market structures, BEP analysis, accounting equation, and liquidity ratios.',
      }),
    );
  });

  // Guest Student attempts mirroring the live portal demo analytics
  const demoSubjects: { sub: SubjectMeta | undefined; ok: boolean[]; secs: number; date: string; type: 'quiz' | 'exam'; title: string }[] = [
    { sub: cn, ok: [true, true, true, true, true, false], secs: 495, date: '2026-12-16T15:10:00+05:30', type: 'quiz', title: 'Computer Networks — Units I & II Quick Quiz' },
    { sub: daa, ok: [true, true, false, true, true, false], secs: 520, date: '2026-12-18T11:45:00+05:30', type: 'quiz', title: 'Design & Analysis of Algorithms — Units I & II Quick Quiz' },
    { sub: da, ok: [true, true, true, true, true, true], secs: 410, date: '2026-12-20T14:20:00+05:30', type: 'quiz', title: 'Data Analytics — Units I & II Quick Quiz' },
    { sub: os, ok: [true, true, true, false, true, false], secs: 540, date: '2026-12-22T09:40:00+05:30', type: 'quiz', title: 'Operating Systems — Units I & II Quick Quiz' },
    { sub: ds, ok: [true, true, true, true, true, true, false, false], secs: 980, date: '2026-12-23T17:15:00+05:30', type: 'exam', title: 'Data Structures — Subject Model Exam' },
    { sub: ml, ok: [true, false, false, false, false, false, false, false], secs: 32, date: '2026-12-25T15:51:00+05:30', type: 'quiz', title: 'Machine Learning — Active Concept Quiz' },
  ];

  demoSubjects.forEach((dsItem, idx) => {
    if (!dsItem.sub) return;
    const qs = makeGenericMcqs(dsItem.sub, dsItem.ok.length);
    attempts.push(
      buildSeedAttempt({
        id: `att-guest-${idx + 1}`,
        student: byId('stu-guest'),
        subject: dsItem.sub,
        assessmentId: `seed-ass-${dsItem.sub.id}`,
        assessmentTitle: dsItem.title,
        attemptType: dsItem.type,
        answers: makeAttemptAnswers(qs, dsItem.ok),
        timeTakenSeconds: dsItem.secs,
        submittedAt: dsItem.date,
        aiSummary: dsItem.ok.filter(Boolean).length / dsItem.ok.length < 0.4
          ? 'Very short attempt time — recommend re-attempting after reading Unit 1–5 summary notes.'
          : 'Solid conceptual accuracy; revisit missed unit topics before semester exams.',
      }),
    );
  });

  const remarks = [
    {
      id: 'rem-1',
      studentId: 'stu-03',
      subjectId: se.id,
      facultyName: 'Dr. Geeta Tripathi',
      note: 'Recommended attending Thursday UML & White-Box testing tutorial; re-test scheduled next week.',
      updatedAt: '2026-12-24T10:30:00+05:30',
    },
    {
      id: 'rem-2',
      studentId: 'stu-09',
      subjectId: se.id,
      facultyName: 'Dr. Geeta Tripathi',
      note: 'Flagged for mentoring: rushed quiz submission (<5 min). Share condensed Unit 1–5 revision PDF.',
      updatedAt: '2026-12-25T10:20:00+05:30',
    },
  ];

  return {
    version: 1,
    subjectsData,
    students,
    attempts,
    remarks,
  };
}
