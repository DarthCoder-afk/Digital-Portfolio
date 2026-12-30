import { projects } from "../data/projects.js";

const links = new Set([
  "#about",
  "#experience",
  "#skills",
  "#projects",
  "#contact",
  ...projects.map(({ id }) => `#project-${id}`),
  ...projects
    .flatMap(({ demoUrl, githubUrl }) => [demoUrl, githubUrl])
    .filter((url) => url !== "#"),
]);

// FAQ answers may only navigate to public destinations already in the portfolio.
export function safePortfolioLink(url: string): string | undefined {
  return links.has(url) ? url : undefined;
}
