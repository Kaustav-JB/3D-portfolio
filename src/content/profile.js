// Single source of truth for portfolio content — also feeds the chatbot's system prompt (api/chat.js).

export const profile = {
  name: 'Kaustav J. Bora',
  githubUser: 'Kaustav-JB',
  githubUrl: 'https://github.com/Kaustav-JB',
  linkedinUrl: 'https://linkedin.com/in/kaustavjb',
  email: 'kaustav.bora112@gmail.com',
  location: 'Bengaluru, India',
  role: 'Software Engineer',
  eyebrow: 'Software Engineer · Bengaluru, India',
  headline: 'Building software with useful intelligence.',
  headlineEmphasis: 'useful',
  intro:
    'I turn practical problems into thoughtful web products—combining full-stack engineering, computer vision, and AI systems that are designed to be used.',
  currentRole: {
    title: 'Senior Software Engineer',
    company: 'Indithrive Infratech Pvt Ltd',
  },
  tickerItems: [
    'Full-stack systems',
    'Applied AI',
    'FastAPI & Python',
    'Computer vision',
    'Product-minded engineering',
  ],
}

export const projects = [
  {
    index: '01 — AI QUALITY WORKFLOW',
    title: 'Site Photo QA',
    description:
      'A construction-photo compliance auditor that uses Gemini Vision to review clarity, framing, obstructions, vehicle plates, and document legibility—then returns a structured, actionable report.',
    tags: ['FastAPI', 'Gemini Vision', 'Python', 'Responsive UI'],
    url: 'https://github.com/Kaustav-JB/llm-ocr',
    variant: 'featured',
  },
  {
    index: '02 — HEALTH INTELLIGENCE',
    title: 'PashuSwasth AI',
    description:
      'Acoustic health monitoring for poultry that analyzes vocalizations and produces a fast health assessment with risk-oriented feedback.',
    tags: ['Deep Learning', 'Audio Processing', 'AI UX'],
    url: 'https://github.com/Kaustav-JB/pashuswasth-ai',
    variant: 'secondary',
  },
  {
    index: '03 — VIDEO ANALYTICS',
    title: 'Player Re-Identification',
    description:
      'Sports-video pipeline that detects, tracks, and retains player identities across frames—even through moderate occlusion.',
    tags: ['YOLOv11', 'Deep SORT', 'OpenCV'],
    url: 'https://github.com/Kaustav-JB/Player-reidentification',
    variant: 'third',
  },
  {
    index: '04 — RETRIEVAL SYSTEM',
    title: 'Course Discovery Chatbot',
    description:
      'A retrieval-augmented chatbot that scrapes course data, creates semantic embeddings, and serves contextual answers through a Flask REST API.',
    tags: ['LangChain', 'ChromaDB', 'DeepSeek API', 'Flask'],
    url: 'https://github.com/Kaustav-JB/Langchain-Chatbot',
    variant: 'fourth',
  },
]

export const experience = [
  {
    company: 'Indithrive Infratech Pvt. Ltd. · Bengaluru',
    dateRange: 'Aug 2025 — Present',
    progression: [
      { title: 'Senior Software Engineer', label: 'Aug 2026 – Present', current: true },
      { title: 'Software Engineer', label: 'Aug 2025 – July 2026', current: false },
    ],
    highlights: [
      'Building and maintaining a full-stack Laravel application, working across backend logic and front-end integration with a focus on performance and reliability',
      'Designing and operating a fully AWS-managed CI/CD pipeline to automate deployment workflows.',
      'Setting up and maintaining an AWS-hosted server environment to ensure secure, stable, and scalable application delivery.',
      'Testing and debugging web and mobile applications to ensure consistent functionality across platforms.',
      'Collaborating with cross-functional teams to deliver maintainable, high-quality software solutions.',
    ],
  },
]

export const skillGroups = [
  {
    title: 'Languages & backend',
    items: 'Python · PHP · JavaScript · SQL · Laravel · Flask · REST APIs · Nginx · MySQL',
  },
  {
    title: 'Cloud & delivery',
    items: 'AWS EC2 · RDS · S3 · SageMaker · Bedrock · GitHub Actions · CodeDeploy · Docker · Linux',
  },
  {
    title: 'Applied AI',
    items: 'TensorFlow · Scikit-learn · OpenCV · LangChain · FAISS · NLP · LLM APIs',
  },
]

// First-person bio used only in the chatbot's system prompt (api/chat.js).
export const chatBio = `I'm Kaustav J. Bora, a Software Engineer based in Bengaluru, India, currently Senior Software Engineer at Indithrive Infratech Pvt Ltd. I build full-stack web systems and applied-AI products — practical problems turned into working software, not demos. My day-to-day stack is Python, PHP, JavaScript, Laravel, Flask, and REST APIs, deployed on AWS (EC2, RDS, S3, CodeDeploy, GitHub Actions CI/CD). On the AI side I work with TensorFlow, OpenCV, LangChain, FAISS, and LLM APIs (Gemini, DeepSeek) for computer vision and retrieval-augmented systems.`
