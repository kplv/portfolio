"use client";

import { BackButton } from "@/components/navigation-header/back-button";
import { useResolvedProjectAccent } from "@/hooks/use-resolved-project-accent";
import { projects, type Project } from "@/data/projects";
import type { CanvasEntry } from "./registry";

/** room for the 16px it pulls itself left by in the header */
function Room({ children }: { children: React.ReactNode }) {
  return <div style={{ paddingLeft: 16 }}>{children}</div>;
}

function OnProject({ project }: { project: Project }) {
  const accent = useResolvedProjectAccent(project);
  return (
    <Room>
      <BackButton onClick={() => {}} presence={false} accent={accent} />
    </Room>
  );
}

export const backButton: CanvasEntry = {
  id: "back-button",
  title: "Go Back",
  note: "On a project it takes the project’s colour, as its card’s name does, over a faint tint of it. On /about it stays plain. Switch the theme to see dark.",
  frames: [
    ...projects
      .filter((p) => !p.hidden)
      .map((p) => ({
        label: `On ${p.name}`,
        width: 240,
        height: 100,
        render: () => <OnProject project={p} />,
      })),
    {
      label: "On /about",
      width: 240,
      height: 100,
      render: () => (
        <Room>
          <BackButton onClick={() => {}} presence={false} />
        </Room>
      ),
    },
  ],
};
