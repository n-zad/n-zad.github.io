import { content, type Project, type YearMonth } from "./content";

export type { Project, ProjectDetails } from "./content";

type ProjectKind = NonNullable<Project["kind"]>;
type ProjectTeam = NonNullable<Project["team"]>;

export const projects: Project[] = [...content.projects.current, ...content.projects.past];

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

function formatMonth(month: YearMonth): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return monthFormat.format(new Date(Date.UTC(year, monthNumber - 1)));
}

export function formatTimeline(project: Project): string | undefined {
  if (project.status === "current") {
    const start = project.timeline?.start;
    return start ? `${formatMonth(start)} – present` : "Ongoing";
  }

  const { start, end } = project.timeline ?? {};
  if (start && end && start !== end) {
    return `${formatMonth(start)} – ${formatMonth(end)}`;
  }
  const onlyMonth = end ?? start;
  return onlyMonth && formatMonth(onlyMonth);
}

function mostRecentMonth(project: Project): YearMonth | undefined {
  return project.status === "past" ? (project.timeline?.end ?? project.timeline?.start) : project.timeline?.start;
}

/** Newest first; projects without dates keep their listed order at the end. */
function byMostRecent(a: Project, b: Project): number {
  const aMonth = mostRecentMonth(a);
  const bMonth = mostRecentMonth(b);
  if (aMonth === bMonth) {
    return 0;
  }
  if (!aMonth) {
    return 1;
  }
  if (!bMonth) {
    return -1;
  }
  return bMonth.localeCompare(aMonth);
}

export function currentProjects(): Project[] {
  return [...content.projects.current].sort(byMostRecent);
}

export function pastProjects(): Project[] {
  return [...content.projects.past].sort(byMostRecent);
}

export function projectMetaParts(project: Project): string[] {
  const collaborators = project.collaborators && `with ${listFormat.format(project.collaborators)}`;
  return [formatTimeline(project), project.course, collaborators, project.note].filter(
    (part): part is string => Boolean(part),
  );
}

export function projectLabels(project: Project): string[] {
  return [project.kind, project.team].filter((label): label is ProjectKind | ProjectTeam => Boolean(label));
}

export function projectSearchText(project: Project): string {
  return [project.title, project.summary, ...projectMetaParts(project), ...projectLabels(project), ...project.tags]
    .join(" ")
    .toLowerCase();
}

export function projectDialogId(project: Project): string {
  return `project-details-${project.slug}`;
}
