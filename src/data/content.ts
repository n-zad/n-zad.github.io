import { z } from "astro/zod";
import rawContent from "./content.json";

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Expected a month in YYYY-MM form");

const labeledLink = z.strictObject({
  label: z.string(),
  href: z.string(),
});

const projectDetails = z.strictObject({
  sections: z.array(
    z.strictObject({
      heading: z.string(),
      paragraphs: z.array(z.string()),
    }),
  ),
  reflection: z.array(z.string()).optional(),
  images: z
    .array(
      z.strictObject({
        src: z.string(),
        alt: z.string(),
        caption: z.string().optional(),
      }),
    )
    .optional(),
});

const projectFields = {
  slug: z.string().regex(/^[a-z0-9-]+$/, "Use lowercase letters, digits, and hyphens"),
  title: z.string(),
  summary: z.string(),
  kind: z.enum(["Course project", "Side project", "Hackathon"]).optional(),
  team: z.enum(["Solo", "Team"]).optional(),
  course: z.string().optional(),
  collaborators: z.array(z.string()).optional(),
  note: z.string().optional(),
  tags: z.array(z.string()),
  links: z.array(labeledLink),
  details: projectDetails.optional(),
};

const currentProject = z
  .strictObject({
    ...projectFields,
    timeline: z.strictObject({ start: yearMonth.optional() }).optional(),
  })
  .transform((project) => ({ ...project, status: "current" as const }));

const pastProject = z
  .strictObject({
    ...projectFields,
    timeline: z.strictObject({ start: yearMonth.optional(), end: yearMonth.optional() }).optional(),
  })
  .transform((project) => ({ ...project, status: "past" as const }));

const projectLists = z
  .strictObject({
    current: z.array(currentProject),
    past: z.array(pastProject),
  })
  .superRefine((lists, context) => {
    const seenSlugs = new Set<string>();
    for (const listName of ["current", "past"] as const) {
      lists[listName].forEach((project, index) => {
        if (seenSlugs.has(project.slug)) {
          context.addIssue({
            code: "custom",
            message: `Duplicate project slug "${project.slug}"; slugs become dialog ids and must be unique`,
            path: [listName, index, "slug"],
          });
        }
        seenSlugs.add(project.slug);
      });
    }
  });

const siteContent = z.strictObject({
  profile: z.strictObject({
    name: z.string(),
    location: z.string(),
    email: z.string(),
    phone: z.strictObject({ display: z.string(), href: z.string() }),
    description: z.string(),
    links: z.strictObject({
      linkedin: z.string(),
      github: z.string(),
      youtube: z.string(),
      resume: z.string(),
    }),
    youtubeHandle: z.string(),
  }),
  hero: z.strictObject({
    lede: z.string(),
    support: z.string(),
  }),
  about: z.strictObject({
    paragraphs: z.array(z.string()),
    education: z.array(z.string()),
  }),
  internships: z.array(
    z.strictObject({
      company: z.string(),
      role: z.string(),
      period: z.string(),
      location: z.string(),
      summary: z.string(),
    }),
  ),
  games: z.strictObject({
    video: z.array(z.string()),
    tabletop: z.string(),
  }),
  playlists: z.array(
    z.strictObject({
      title: z.string(),
      description: z.string(),
      href: z.string(),
    }),
  ),
  everythingPlaylist: labeledLink,
  projects: projectLists,
});

export type LabeledLink = z.infer<typeof labeledLink>;
export type YearMonth = z.infer<typeof yearMonth>;
export type ProjectDetails = z.infer<typeof projectDetails>;
export type CurrentProject = z.output<typeof currentProject>;
export type PastProject = z.output<typeof pastProject>;
export type Project = CurrentProject | PastProject;
export type SiteContent = z.output<typeof siteContent>;

function parseContent(raw: unknown): SiteContent {
  const result = siteContent.safeParse(raw);
  if (!result.success) {
    throw new Error(`src/data/content.json is invalid:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/**
 * Imported statically so the dev server reloads on edits while production builds
 * bake the content into the generated HTML without reading the file at runtime.
 */
export const content = parseContent(rawContent);
