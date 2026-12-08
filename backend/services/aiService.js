'use strict';
const { logAdminEvent } = require('../lib/store');

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express',
  'MongoDB', 'PostgreSQL', 'SQL', 'Python', 'Java', 'C++', 'Docker',
  'Kubernetes', 'AWS', 'Git', 'Tailwind CSS', 'GraphQL', 'Redis', 'REST API',
  'System Design', 'Data Structures', 'Algorithms', 'CI/CD', 'Jest'
];

const ROLE_SKILL_MAP = {
  'Full Stack Developer': ['JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'SQL', 'REST API', 'Git', 'Docker'],
  'Frontend Engineer': ['JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Next.js', 'Git', 'REST API'],
  'Backend Engineer': ['Node.js', 'Express', 'MongoDB', 'SQL', 'Redis', 'Docker', 'System Design', 'REST API'],
  'Data Analyst / ML': ['Python', 'SQL', 'Data Structures', 'Algorithms', 'Git']
};

function getAiStatus() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  const configured = Boolean(key && !key.startsWith('your_'));
  return {
    configured,
    mode: configured ? 'gemini-live' : 'demo-fallback',
    label: configured ? 'Google Gemini Live AI' : 'Demo Mode (GEMINI_API_KEY not configured)'
  };
}

async function callGeminiJson(prompt, actorId = null, feature = 'general') {
  const status = getAiStatus();
  const started = Date.now();
  if (!status.configured) {
    await logAdminEvent({
      eventType: 'AI_CALL',
      actorId,
      feature,
      providerMode: 'demo-fallback',
      latencyMs: Date.now() - started,
      success: true,
      details: 'GEMINI_API_KEY absent — served clearly labeled demo fallback.'
    });
    return { data: null, isDemoMode: true };
  }

  const key = process.env.GEMINI_API_KEY.trim();
  const models = ['gemini-2.0-flash', 'gemini-1.5-flash'];

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!res.ok) continue;
      const json = await res.json();
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);

      await logAdminEvent({
        eventType: 'AI_CALL',
        actorId,
        feature,
        providerMode: 'gemini-live',
        latencyMs: Date.now() - started,
        success: true,
        details: `Gemini (${model}) structured JSON response.`
      });
      return { data: parsed, isDemoMode: false };
    } catch (_) {
      // try next model or fallback
    }
  }

  await logAdminEvent({
    eventType: 'AI_CALL',
    actorId,
    feature,
    providerMode: 'demo-fallback',
    latencyMs: Date.now() - started,
    success: false,
    details: 'Gemini request failed — served demo fallback.'
  });
  return { data: null, isDemoMode: true };
}

// ─── 1. Resume Analysis ──────────────────────────────────────────────────────
async function analyzeResumeText(resumeText, targetRole = 'Full Stack Developer', actorId = null) {
  const prompt = `You are a strict technical recruiter & AI resume analyzer.
Analyze the following resume text for the target role "${targetRole}".
Return valid JSON matching EXACTLY this shape:
{
  "compatibilityScore": number (0-100),
  "technicalSkills": string[],
  "missingSkills": string[],
  "experienceHighlights": string[],
  "projectsIdentified": string[],
  "improvementSuggestions": string[],
  "recommendedRoles": string[],
  "resumeQuestions": string[] (5 specific interview questions tailored to this resume),
  "summary": string
}

Resume text:
${resumeText.slice(0, 7000)}`;

  const { data, isDemoMode } = await callGeminiJson(prompt, actorId, 'resume-analysis');
  if (data && typeof data.compatibilityScore === 'number' && Array.isArray(data.technicalSkills)) {
    return {
      compatibilityScore: Math.max(0, Math.min(100, Math.round(data.compatibilityScore))),
      technicalSkills: data.technicalSkills.slice(0, 20),
      missingSkills: (data.missingSkills || []).slice(0, 10),
      experienceHighlights: (data.experienceHighlights || []).slice(0, 6),
      projectsIdentified: (data.projectsIdentified || []).slice(0, 6),
      improvementSuggestions: (data.improvementSuggestions || []).slice(0, 6),
      recommendedRoles: (data.recommendedRoles || [targetRole]).slice(0, 4),
      resumeQuestions: (data.resumeQuestions || []).slice(0, 6),
      summary: String(data.summary || ''),
      isDemoMode: false
    };
  }

  // Deterministic, transparent Demo Mode analysis derived from actual extracted text
  const lower = resumeText.toLowerCase();
  const found = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const expected = ROLE_SKILL_MAP[targetRole] || ROLE_SKILL_MAP['Full Stack Developer'];
  const missing = expected.filter((s) => !found.some((f) => f.toLowerCase() === s.toLowerCase()));

  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 12);

  const projectLines = lines
    .filter((l) => /project|built|developed|app|platform|system|api/i.test(l))
    .slice(0, 4);
  const expLines = lines
    .filter((l) => /intern|engineer|developer|experience|work|led|managed/i.test(l))
    .slice(0, 4);

  const ratio = expected.length ? found.filter((f) => expected.includes(f)).length / expected.length : 0.5;
  const score = Math.max(42, Math.min(94, Math.round(45 + ratio * 45 + Math.min(found.length, 6))));

  return {
    compatibilityScore: score,
    technicalSkills: found.length ? found : ['JavaScript', 'HTML/CSS', 'Git'],
    missingSkills: missing.length ? missing : ['Docker', 'System Design', 'CI/CD'],
    experienceHighlights: expLines.length
      ? expLines
      : ['Demo Mode extraction: include quantified impact metrics (latency, throughput, users) on experience bullets.'],
    projectsIdentified: projectLines.length
      ? projectLines
      : ['Demo Mode extraction: highlight 2-3 flagship projects with architecture and outcome details.'],
    improvementSuggestions: [
      `Add measurable outcomes (e.g., "reduced API latency by 35%") to project bullets for ${targetRole}.`,
      missing.length ? `Consider building a small project or certification demonstrating ${missing.slice(0, 3).join(', ')}.` : 'Strong skill alignment — focus on system design trade-offs.',
      'Ensure your top summary explicitly mentions your target role and core stack.'
    ],
    recommendedRoles: [targetRole, 'Backend Node.js Developer', 'Software Engineer (MERN)'],
    resumeQuestions: [
      `Walk me through the architecture and biggest bottleneck in your main ${found[0] || 'web'} project.`,
      `How would you scale your API layer to handle 10x concurrent requests?`,
      missing[0] ? `How would you integrate ${missing[0]} into your existing stack?` : 'How do you structure automated testing in production?',
      'Describe a difficult bug you diagnosed from logs or metrics and how you prevented recurrence.',
      `Why are you targeting the ${targetRole} role, and which engineering trade-offs do you prioritize?`
    ],
    summary: `[Demo Mode Analysis] Detected ${found.length} matching technical skills for ${targetRole}. Configure GEMINI_API_KEY for full LLM semantic evaluation.`,
    isDemoMode: true
  };
}

// ─── 2. Interview Question Generation ────────────────────────────────────────
const FALLBACK_BANK = {
  Technical: [
    { topic: 'Architecture', question: 'How do you design an API gateway with JWT authentication and rate limiting to handle sudden traffic spikes?', expectedKeyPoints: ['Stateless JWT validation', 'Sliding window / token bucket rate limit', 'Graceful 429 handling'] },
    { topic: 'JavaScript & Async', question: 'Explain the event loop microtask vs macrotask queues and how unhandled promise rejections affect Node.js services.', expectedKeyPoints: ['Call stack & queues', 'Promise microtasks drain first', 'Global rejection handling'] },
    { topic: 'Database', question: 'When designing a MongoDB schema for high-read analytics, how do you decide between embedding, referencing, and compound indexes?', expectedKeyPoints: ['16MB limit & cardinality', 'ESR rule for indexes', 'Read vs write amplification'] },
    { topic: 'Frontend Performance', question: 'What causes unnecessary React re-renders in a dashboard with live charts, and how do you profile and fix them?', expectedKeyPoints: ['React Profiler', 'State colocation', 'Memoization trade-offs'] },
    { topic: 'Security', question: 'Explain how you prevent NoSQL injection, XSS, and secret exposure in a MERN/Next.js stack.', expectedKeyPoints: ['Strict schema validation', 'HTTP-only cookies / sanitization', 'Server-side env isolation'] }
  ],
  HR: [
    { topic: 'Motivation', question: 'Tell me about yourself and what motivates you to pursue this role right now.', expectedKeyPoints: ['Relevant trajectory', 'Concrete skills', 'Role alignment'] },
    { topic: 'Conflict Resolution', question: 'Describe a time you disagreed with a teammate or reviewer on a technical choice. How did you resolve it?', expectedKeyPoints: ['Objective criteria', 'Active listening', 'Shared outcome'] },
    { topic: 'Ownership', question: 'Tell me about a mistake or missed deadline you owned. What changed afterward?', expectedKeyPoints: ['Accountability', 'Root cause', 'Process improvement'] },
    { topic: 'Prioritization', question: 'How do you prioritize tasks when multiple urgent bugs and feature deadlines collide?', expectedKeyPoints: ['Impact vs urgency', 'Stakeholder communication', 'Incremental delivery'] },
    { topic: 'Growth', question: 'What engineering skill are you actively sharpening over the next 6 months and why?', expectedKeyPoints: ['Self-awareness', 'Concrete learning plan', 'Team impact'] }
  ],
  Behavioral: [
    { topic: 'STAR: Leadership', question: 'Describe a situation where you stepped up to unblock a struggling project without being asked.', expectedKeyPoints: ['Situation', 'Task', 'Action', 'Measurable Result'] },
    { topic: 'STAR: Ambiguity', question: 'Tell me about a time requirements were unclear or changed midway. How did you adapt?', expectedKeyPoints: ['Clarifying questions', 'Rapid prototyping', 'Alignment'] },
    { topic: 'STAR: Debugging', question: 'Walk through the toughest production or integration issue you resolved under time pressure.', expectedKeyPoints: ['Hypothesis testing', 'Root cause', 'Prevention'] },
    { topic: 'STAR: Feedback', question: 'Share an example of tough critical feedback you received and how you applied it.', expectedKeyPoints: ['Openness', 'Behavioral shift', 'Outcome'] },
    { topic: 'STAR: Collaboration', question: 'Give an example of working across frontend, backend, or design teams to ship a feature.', expectedKeyPoints: ['API contracts', 'Trade-offs', 'Delivery'] }
  ],
  Coding: [
    { topic: 'Algorithmic Thinking', question: 'How would you implement an LRU Cache with O(1) get and put complexity, and what edge cases must be tested?', expectedKeyPoints: ['HashMap + Doubly Linked List', 'Capacity 0/1 edge cases', 'Eviction order'] },
    { topic: 'Sliding Window', question: 'Explain how to find the longest substring without repeating characters in O(n) time.', expectedKeyPoints: ['Two pointers', 'Character index map', 'Space complexity'] },
    { topic: 'Trees & Graphs', question: 'Compare BFS vs DFS for detecting a cycle in a directed graph vs finding shortest unweighted path.', expectedKeyPoints: ['Queue vs recursion stack', '3-color states for directed cycle', 'Complexity O(V+E)'] },
    { topic: 'Dynamic Programming', question: 'How do you identify optimal substructure and transition from memoization to bottom-up tabulation?', expectedKeyPoints: ['State definition', 'Recurrence relation', 'Space optimization'] },
    { topic: 'Concurrency', question: 'How would you implement a rate-limited async task queue that runs at most K promises concurrently?', expectedKeyPoints: ['Worker pool pattern', 'Order preservation', 'Error propagation'] }
  ]
};

async function generateInterviewQuestion({ jobRole, experienceLevel, interviewType, difficulty, order, previousQA = [], resumeText = '', actorId = null }) {
  const historyBlock = previousQA
    .map((qa, i) => `Q${i + 1}: ${qa.questionText}\nCandidate Answer: ${qa.userAnswer || '(skipped)'}`)
    .join('\n\n');

  const prompt = `You are a senior interviewer conducting a ${difficulty} ${interviewType} interview for a ${experienceLevel} "${jobRole}" candidate.
Generate question #${order}. Do NOT repeat previous questions. Adapt naturally to the candidate's previous answers.
${resumeText ? `Candidate Resume Context:\n${resumeText.slice(0, 1500)}` : ''}
${historyBlock ? `Previous Q&A:\n${historyBlock}` : ''}

Return valid JSON matching:
{
  "questionText": string,
  "topic": string,
  "expectedKeyPoints": string[] (3 concise key points)
}`;

  const { data, isDemoMode } = await callGeminiJson(prompt, actorId, 'interview-question');
  if (data && data.questionText) {
    return {
      questionText: String(data.questionText),
      topic: String(data.topic || interviewType),
      expectedKeyPoints: Array.isArray(data.expectedKeyPoints) ? data.expectedKeyPoints.slice(0, 5) : [],
      isDemoMode: false
    };
  }

  // Demo mode fallback
  if (interviewType === 'Resume-Based' && resumeText) {
    const analysis = await analyzeResumeText(resumeText, jobRole, actorId);
    const q = analysis.resumeQuestions[(order - 1) % analysis.resumeQuestions.length];
    return {
      questionText: `[Demo Mode · ${difficulty}] ${q}`,
      topic: 'Resume Deep-Dive',
      expectedKeyPoints: ['Concrete architecture details', 'Trade-offs', 'Measurable impact'],
      isDemoMode: true
    };
  }

  const bank = FALLBACK_BANK[interviewType] || FALLBACK_BANK.Technical;
  const pick = bank[(order - 1) % bank.length];
  let questionText = pick.question;
  if (order > 1 && previousQA.length > 0 && previousQA[previousQA.length - 1].userAnswer) {
    const prevWords = previousQA[previousQA.length - 1].userAnswer.split(/\s+/).slice(0, 6).join(' ');
    questionText = `Building on your previous point ("${prevWords}..."), ${pick.question.charAt(0).toLowerCase()}${pick.question.slice(1)}`;
  }

  return {
    questionText,
    topic: `${pick.topic} (${difficulty})`,
    expectedKeyPoints: pick.expectedKeyPoints,
    isDemoMode: isDemoMode || true
  };
}

// ─── 3. Answer Evaluation (No fake personality/confidence claims from text!) ──
async function evaluateInterviewAnswer({ jobRole, interviewType, difficulty, questionText, expectedKeyPoints = [], userAnswer, actorId = null }) {
  const prompt = `Evaluate this candidate's interview answer for a ${difficulty} ${interviewType} interview (${jobRole}).
IMPORTANT RULE: Evaluate strictly on technical accuracy, communication clarity, relevance, problem-solving, and measurable text clarity/structure. Do NOT claim to measure personality or internal confidence from text alone.

Question: ${questionText}
Expected Key Points: ${expectedKeyPoints.join(', ')}
Candidate Answer: ${userAnswer}

Return valid JSON matching:
{
  "technicalAccuracy": number (0-100),
  "communicationQuality": number (0-100),
  "relevance": number (0-100),
  "problemSolving": number (0-100),
  "measurableClarity": number (0-100),
  "feedback": string,
  "improvedAnswer": string,
  "strengths": string[],
  "gaps": string[]
}`;

  const { data } = await callGeminiJson(prompt, actorId, 'answer-evaluation');
  if (data && typeof data.technicalAccuracy === 'number') {
    const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    return {
      evaluation: {
        technicalAccuracy: clamp(data.technicalAccuracy),
        communicationQuality: clamp(data.communicationQuality),
        relevance: clamp(data.relevance),
        problemSolving: clamp(data.problemSolving),
        measurableClarity: clamp(data.measurableClarity),
        feedback: String(data.feedback || ''),
        improvedAnswer: String(data.improvedAnswer || ''),
        strengths: (data.strengths || []).slice(0, 4),
        gaps: (data.gaps || []).slice(0, 4)
      },
      isDemoMode: false
    };
  }

  // Transparent deterministic evaluation in Demo Mode
  const trimmed = (userAnswer || '').trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const lower = trimmed.toLowerCase();
  const keyMatches = expectedKeyPoints.filter((kp) =>
    kp.toLowerCase().split(/\s+/).some((w) => w.length > 3 && lower.includes(w))
  ).length;

  const lengthScore = Math.min(35, Math.round((wordCount / 45) * 35));
  const keyRatio = expectedKeyPoints.length ? keyMatches / expectedKeyPoints.length : 0.5;
  const baseTech = Math.min(95, Math.max(30, Math.round(40 + keyRatio * 40 + lengthScore * 0.4)));
  const commScore = Math.min(94, Math.max(35, Math.round(45 + lengthScore + (trimmed.includes('.') ? 8 : 0))));
  const relScore = Math.min(95, Math.max(35, Math.round(45 + keyRatio * 42 + (wordCount > 15 ? 8 : 0))));
  const probScore = Math.min(92, Math.max(32, Math.round(38 + keyRatio * 36 + (/because|therefore|trade|complex|scale|o\(/i.test(lower) ? 14 : 4))));

  return {
    evaluation: {
      technicalAccuracy: baseTech,
      communicationQuality: commScore,
      relevance: relScore,
      problemSolving: probScore,
      measurableClarity: commScore,
      feedback: `[Demo Mode Evaluation] Answer length: ${wordCount} words; matched ${keyMatches}/${expectedKeyPoints.length || 1} core concepts. Note: Text analysis measures clarity and concept coverage only—never personality or confidence.`,
      improvedAnswer: `A strong response addresses: ${expectedKeyPoints.join('; ') || 'core concept definition, concrete trade-offs, and a brief real-world example'}.`,
      strengths: wordCount >= 20 ? ['Adequate explanation detail', 'Focused on the prompt'] : ['Concise attempt'],
      gaps: keyMatches < expectedKeyPoints.length ? [`Cover remaining key points: ${expectedKeyPoints.join(', ')}`] : ['Include concrete performance metrics or edge cases']
    },
    isDemoMode: true
  };
}

// ─── 4. Final Interview Report ───────────────────────────────────────────────
async function generateFinalReport({ interview, questions, actorId = null }) {
  const answered = questions.filter((q) => q.evaluation && q.evaluation.technicalAccuracy !== null);
  const avg = (fn) =>
    answered.length ? Math.round(answered.reduce((sum, q) => sum + fn(q.evaluation), 0) / answered.length) : 50;

  const technicalScore = avg((e) => e.technicalAccuracy);
  const communicationScore = avg((e) => e.communicationQuality);
  const problemSolvingScore = avg((e) => e.problemSolving);
  const relevanceScore = avg((e) => e.relevance);
  const overallScore = Math.round((technicalScore + communicationScore + problemSolvingScore + relevanceScore) / 4);

  const prompt = `Create a final interview summary report for a ${interview.difficulty} ${interview.interviewType} interview (${interview.jobRole}).
Scores: Overall=${overallScore}, Technical=${technicalScore}, Communication=${communicationScore}, ProblemSolving=${problemSolvingScore}, Relevance=${relevanceScore}.
Questions & Feedback:
${questions.map((q) => `- Q: ${q.questionText}\n  Answer: ${q.userAnswer}\n  Feedback: ${q.evaluation?.feedback}`).join('\n')}

Return valid JSON:
{
  "strongPoints": string[] (3 items),
  "weakAreas": string[] (3 items),
  "recommendedTopics": string[] (4 items),
  "improvementRoadmap": [{ "week": "Week 1", "focus": string, "actionItem": string }],
  "summaryNote": string
}`;

  const { data } = await callGeminiJson(prompt, actorId, 'final-report');
  if (data && Array.isArray(data.strongPoints)) {
    return {
      overallScore,
      technicalScore,
      communicationScore,
      problemSolvingScore,
      relevanceScore,
      strongPoints: data.strongPoints.slice(0, 5),
      weakAreas: (data.weakAreas || []).slice(0, 5),
      recommendedTopics: (data.recommendedTopics || []).slice(0, 6),
      improvementRoadmap: (data.improvementRoadmap || []).slice(0, 4),
      summaryNote: String(data.summaryNote || ''),
      isDemoMode: false
    };
  }

  const allStrengths = [...new Set(questions.flatMap((q) => q.evaluation?.strengths || []))].slice(0, 4);
  const allGaps = [...new Set(questions.flatMap((q) => q.evaluation?.gaps || []))].slice(0, 4);

  return {
    overallScore,
    technicalScore,
    communicationScore,
    problemSolvingScore,
    relevanceScore,
    strongPoints: allStrengths.length ? allStrengths : ['Consistent participation across interview questions', 'Structured response pacing'],
    weakAreas: allGaps.length ? allGaps : ['Deepen technical trade-off explanations', 'Add concrete complexity or edge-case analysis'],
    recommendedTopics: [
      `${interview.jobRole} Core Fundamentals`,
      `${interview.interviewType} Edge Cases & Trade-offs`,
      'Structured Answer Framing (STAR / System Design)',
      'Time & Space Complexity Analysis'
    ],
    improvementRoadmap: [
      { week: 'Week 1', focus: 'Concept Gaps', actionItem: `Review Question Bank modules aligned with ${interview.interviewType} fundamentals.` },
      { week: 'Week 2', focus: 'Applied Coding & Scenarios', actionItem: 'Complete 4 timed Coding Interview problems and explain trade-offs aloud.' },
      { week: 'Week 3', focus: 'Mock Re-evaluation', actionItem: `Retake a ${interview.difficulty} ${interview.interviewType} interview and compare scores.` }
    ],
    summaryNote: `[Demo Mode Report] Completed ${answered.length}/${questions.length} evaluated questions for ${interview.jobRole}. Configure GEMINI_API_KEY for personalized Gemini coaching.`,
    isDemoMode: true
  };
}

module.exports = {
  getAiStatus,
  analyzeResumeText,
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  generateFinalReport
};
