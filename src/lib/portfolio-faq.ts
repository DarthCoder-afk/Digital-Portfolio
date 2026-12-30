import { projects } from "../data/projects.js";
import { experiences } from "../data/experience.js";
import { skills, categories } from "../data/skills.js";
import { profile, highlights } from "../data/profile.js";
import { MAX_INPUT_LENGTH, suggestedQuestions } from "./chat-contract";

export type FaqAnswer = {
  topic: string;
  content: string;
  suggestions: string[];
};

const normalize = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\s+/g, " ")
    .trim();
const escapePattern = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentions = (question: string, term: string) =>
  new RegExp(
    `(^|[^a-z0-9])${escapePattern(normalize(term))}(?=$|[^a-z0-9])`,
  ).test(question);
const any = (question: string, terms: string[]) =>
  terms.some((term) => mentions(question, term));

function answer(
  topic: string,
  content: string,
  suggestions = suggestedQuestions.slice(0, 3),
): FaqAnswer {
  return { topic, content, suggestions };
}

function projectAnswer(project: (typeof projects)[number]) {
  const links = [`[View project](#project-${project.id})`];
  if (project.demoUrl && project.demoUrl !== "#")
    links.push(`[Live demo](${project.demoUrl})`);
  if (project.githubUrl && project.githubUrl !== "#")
    links.push(`[Source code](${project.githubUrl})`);
  return answer(
    `project:${project.id}`,
    `**${project.title}** (${project.year})\n\n${project.description}\n\n**Sean’s role:** ${project.role}\n\n**Stack:** ${project.tags.join(", ")}\n\n${links.join(" · ")}`,
    [
      "Which technologies does Sean use?",
      "How can I contact Sean about a role?",
    ],
  );
}

function experienceAnswer(experience: (typeof experiences)[number]) {
  const details = [experience.period, experience.type, experience.location]
    .filter(Boolean)
    .join(" · ");
  return answer(
    `experience:${experience.id}`,
    `**${experience.role} — ${experience.company}**\n\n${details}\n\n${experience.projects.map((project) => `**${project.title}**\n${project.highlights.map((highlight) => `- ${highlight.trim()}`).join("\n")}\n\nStack: ${project.stack.join(", ")}`).join("\n\n")}\n\n[View experience](#experience)`,
    [
      "What full-stack projects has Sean built?",
      "Which technologies does Sean use?",
    ],
  );
}

// Aliases only change matching/spelling. All facts come from the public data modules.
const technologyKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\s+\d+(\.\d+)*$/, "")
    .replace(/[\s.-]+/g, "");
const technologyNames: Record<string, string> = {
  reactjs: "React",
  react: "React",
  nextjs: "Next.js",
  nodejs: "Node.js",
  expressjs: "Express",
  express: "Express",
  bootstap: "Bootstrap",
  bootstrap: "Bootstrap",
  tailwind: "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  postgresql: "PostgreSQL",
};
const canonicalTechnology = (name: string) =>
  technologyNames[technologyKey(name)] || name;
const technologyAliases: Record<string, string[]> = {
  React: ["React", "React JS", "React.js", "ReactJS"],
  "Next.js": ["Next.js", "Next JS", "NextJS"],
  "Node.js": ["Node.js", "Node JS", "NodeJS", "Node"],
  Express: ["Express", "Express.js", "Express JS", "ExpressJS"],
  NestJS: ["NestJS", "Nest.js", "Nest JS"],
  "CodeIgniter 4": ["CodeIgniter 4", "CodeIgniter", "CodeIgniter4", "CI4"],
  "Tailwind CSS": ["Tailwind", "Tailwind CSS"],
  PostgreSQL: ["PostgreSQL", "Postgres"],
  Bootstrap: ["Bootstrap", "Bootstap"],
};
const technologies = [
  ...new Set([
    ...skills.map(({ name }) => canonicalTechnology(name)),
    ...projects.flatMap(({ tags }) => tags.map(canonicalTechnology)),
    ...experiences.flatMap(({ projects: work }) =>
      work.flatMap(({ stack }) => stack.map(canonicalTechnology)),
    ),
  ]),
].sort((a, b) => b.length - a.length);

function technologyAnswer(technology: string, onlyProjects: boolean) {
  const matches = (stack: string[]) =>
    stack.some((name) => canonicalTechnology(name) === technology);
  const featured = projects.filter(({ tags }) => matches(tags));
  const work = experiences.flatMap((experience) =>
    experience.projects
      .filter(({ stack }) => matches(stack))
      .map((project) => `${project.title} — ${experience.company}`),
  );
  const listedSkill = skills.find(
    ({ name }) => canonicalTechnology(name) === technology,
  );
  const category = categories.find(({ id }) => id === listedSkill?.category);
  const parts = [`**${technology} in Sean’s portfolio**`];
  if (!onlyProjects && category && category.id !== "all")
    parts.push(`Listed under ${category.title}. ${category.description}`);
  if (featured.length)
    parts.push(
      `**Featured projects**\n${featured.map((project) => `- [${project.title}](#project-${project.id}) — ${project.description}`).join("\n")}`,
    );
  if (work.length)
    parts.push(
      `**Experience projects**\n${work.map((title) => `- ${title}`).join("\n")}\n\n[View experience](#experience)`,
    );
  if (!featured.length && !work.length)
    parts.push(
      `No project using ${technology} is listed in the featured projects or experience records. [View skills](#skills).`,
    );
  return answer(`technology:${technology}`, parts.join("\n\n"), [
    "What full-stack projects has Sean built?",
    "How can I contact Sean about a role?",
  ]);
}

const fallback = () =>
  answer(
    "unknown",
    "I don’t have a matching FAQ answer for that. I can help you explore Sean’s projects, skills, experience, and contact details.\n\nFor details the portfolio doesn’t cover, [contact Sean](#contact).",
    suggestedQuestions,
  );

/** Deterministic FAQ lookup. No network requests, model, or visitor text in answers. */
export function answerPortfolioQuestion(
  input: string,
  previousTopic?: string,
): FaqAnswer {
  if (!input.trim() || input.length > MAX_INPUT_LENGTH) return fallback();
  const question = normalize(input);

  if (
    any(question, [
      "salary",
      "age",
      "birthday",
      "degree",
      "education",
      "university",
      "school",
      "married",
      "phone",
      "address",
      "visa",
      "certification",
    ])
  ) {
    return answer(
      "unknown",
      "That detail isn’t specified in the portfolio FAQ. [Contact Sean directly](#contact) to ask about it.",
      [
        "How can I contact Sean about a role?",
        "What experience does Sean have?",
      ],
    );
  }

  const previousProject = previousTopic?.startsWith("project:")
    ? projects.find(({ id }) => `project:${id}` === previousTopic)
    : undefined;
  if (
    previousProject &&
    any(question, [
      "demo",
      "live demo",
      "source",
      "github",
      "repository",
      "code",
    ]) &&
    !projects.some(({ title }) => mentions(question, title.split(":")[0]))
  ) {
    const wantsSource = any(question, [
      "source",
      "github",
      "repository",
      "code",
    ]);
    const url = wantsSource
      ? previousProject.githubUrl
      : previousProject.demoUrl;
    const label = wantsSource ? "source-code link" : "live demo";
    return answer(
      previousTopic!,
      url && url !== "#"
        ? `Here is the [${label} for ${previousProject.title}](${url}).`
        : `The portfolio doesn’t list a public ${label} for **${previousProject.title}**. You can [view its project summary](#project-${previousProject.id}) or [contact Sean](#contact).`,
      [
        "Which technologies does Sean use?",
        "What full-stack projects has Sean built?",
      ],
    );
  }

  for (const experience of experiences) {
    if (
      any(question, [
        experience.company,
        experience.id.replaceAll("-", " "),
        ...(experience.id === "white-cloak" ? ["whitecloak"] : []),
        ...(experience.id === "talisay-intern"
          ? ["talisay", "internship", "intern"]
          : []),
        ...(experience.id === "freelance" ? ["freelance", "freelancing"] : []),
      ])
    )
      return experienceAnswer(experience);
  }
  const currentExperience = experiences.find(({ current }) => current);
  if (
    currentExperience &&
    any(question, [
      "current role",
      "current job",
      "current employer",
      "current company",
      "currently work",
      "currently working",
      "currently employed",
      "work now",
      "working now",
      "where does sean work",
      "where do you work",
      "who does sean work for",
    ])
  )
    return experienceAnswer(currentExperience);
  for (const project of projects) {
    if (
      mentions(question, project.title.split(":")[0]) ||
      (project.id === 4 &&
        any(question, ["note taking", "note-taking", "notes app"])) ||
      (project.id === 5 && mentions(question, "leave tracking")) ||
      (project.id === 6 && mentions(question, "document management"))
    )
      return projectAnswer(project);
  }
  for (const experience of experiences) {
    const work = experience.projects.find(({ title }) =>
      mentions(question, title.split(" — ")[0]),
    );
    if (work)
      return answer(
        `work:${work.title}`,
        `**${work.title} — ${experience.company}**\n\nSean’s role: ${experience.role} (${experience.period}).\n\n${work.highlights.map((highlight) => `- ${highlight.trim()}`).join("\n")}\n\n**Stack:** ${work.stack.join(", ")}\n\n[View experience](#experience)`,
        [
          "What did Sean work on at White Cloak?",
          "Which technologies does Sean use?",
        ],
      );
  }

  if (
    any(question, [
      "contact",
      "email",
      "reach",
      "get in touch",
      "hire",
      "hiring",
      "connect",
      "facebook",
    ])
  )
    return answer(
      "contact",
      "Use the [contact form](#contact) to get in touch with Sean.\n\nFor current availability and role details, ask Sean directly.",
      [
        "Is Sean available for work?",
        "What full-stack projects has Sean built?",
      ],
    );
  if (
    any(question, [
      "available",
      "availability",
      "open to work",
      "opportunities",
      "looking for work",
    ])
  )
    return answer(
      "availability",
      `Sean’s portfolio lists **${highlights.find(({ label }) => label === "Status")?.value || "See About"}**. Please [contact Sean](#contact) to confirm current availability, start dates, and work arrangements.`,
      [
        "How can I contact Sean about a role?",
        "What experience does Sean have?",
      ],
    );
  if (any(question, ["resume", "cv", "curriculum vitae"]))
    return answer(
      "resume",
      "Use the **View Resume** button in the [About section](#about) for a redacted preview. For the complete résumé and all details, please [contact Sean](#contact).",
      [
        "What experience does Sean have?",
        "How can I contact Sean about a role?",
      ],
    );
  if (
    any(question, ["location", "based", "live", "located", "where"]) &&
    !any(question, [
      "project",
      "projects",
      "demo",
      "work",
      "worked",
      "experience",
    ])
  )
    return answer(
      "location",
      `Sean’s contact section lists **${profile.location}**. [Contact Sean](#contact) to discuss a role’s location or work arrangement.`,
      [
        "What experience does Sean have?",
        "How can I contact Sean about a role?",
      ],
    );

  const technology = technologies.find((name) =>
    any(question, technologyAliases[name] || [name]),
  );
  if (technology)
    return technologyAnswer(
      technology,
      any(question, ["project", "projects", "built", "builds"]),
    );
  if (
    /\b(?:know|use|uses|using|experience with|proficient in|code in)\s+[a-z0-9+#]/.test(
      question,
    )
  )
    return fallback();
  if (
    any(question, [
      "project",
      "projects",
      "portfolio",
      "built",
      "builds",
      "work samples",
    ])
  )
    return answer(
      "projects",
      `Sean’s featured projects are:\n\n${projects.map((project) => `- [${project.title}](#project-${project.id}) — ${project.description}`).join("\n")}\n\n[View all projects](#projects)`,
      [
        "Tell me about ApplyFlow",
        "Tell me about HeartLink",
        "Tell me about PawCircle",
      ],
    );
  if (
    any(question, [
      "technologies",
      "technology",
      "tech",
      "skills",
      "skill",
      "stack",
      "languages",
      "tools",
    ])
  )
    return answer(
      "skills",
      `${categories
        .filter(({ id }) => id !== "all")
        .map(({ title, description }) => `**${title}**\n${description}`)
        .join("\n\n")}\n\n[View skills](#skills)`,
      [
        "Which projects use React?",
        "Tell me about PostgreSQL",
        "What experience does Sean have?",
      ],
    );
  if (
    any(question, [
      "experience",
      "career",
      "employment",
      "work history",
      "professional",
      "worked",
      "work",
      "jobs",
      "roles",
      "background",
    ])
  )
    return answer(
      "experience",
      `${experiences.map((experience) => `- **${experience.role} — ${experience.company}** (${experience.period})${[experience.type, experience.location].filter(Boolean).length ? `\n  ${[experience.type, experience.location].filter(Boolean).join(" · ")}` : ""}`).join("\n\n")}\n\nThese are the role dates recorded in the portfolio. [View experience](#experience).`,
      [
        "What is Sean’s current role?",
        "What did Sean work on at White Cloak?",
        "Tell me about Sean’s internship",
      ],
    );
  if (
    /^(hi|hello|hey|help|thanks|thank you)[.!?\s]*$/.test(question) ||
    any(question, [
      "who is sean",
      "about sean",
      "introduce sean",
      "tell me about yourself",
      "who are you",
      "what does sean do",
    ])
  )
    return answer(
      "profile",
      `${profile.name} is a ${profile.role} based in ${profile.location}. His portfolio’s focus is **${highlights.find(({ label }) => label === "Focus")?.value || profile.role}**.\n\nI’m a portfolio FAQ assistant with prepared answers drawn from this site. Choose a question below or ask about a named project, skill, or role.\n\n[Read about Sean](#about).`,
      suggestedQuestions,
    );
  if (
    previousProject &&
    any(question, ["tell me more", "more details", "its stack", "its role"])
  )
    return projectAnswer(previousProject);
  return fallback();
}
