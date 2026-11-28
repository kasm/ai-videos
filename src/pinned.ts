// Files the tool reads from this disk and `setup` alone fetches (setup.ts): those of a repository, at a
// revision, each with its size and sha256, so what is read is what was tried.
import { existsSync } from "node:fs";
import path from "node:path";

export interface Pinned {
  /** What it is, as a missing piece is named: "the Ukrainian stress dictionary". */
  what: string;
  /** Its repository, as its host names it: its files are kept under this, in the models' folder. */
  name: string;
  /** Where a file of it is fetched from, at its revision. */
  url(file: string): string;
  /** Its files the tool reads, and its licence. */
  files: Record<string, { size: number; sha256: string }>;
}

/** Where its files are, in the models' folder. */
export const pinnedDir = (models: string, { name }: Pick<Pinned, "name">): string => path.join(models, ...name.split("/"));

/** A line for pinned files of which some are not in the models' folder, naming them; none when all are. */
export function lacking(models: string, pinned: Pinned): string[] {
  const dir = pinnedDir(models, pinned);
  const files = Object.keys(pinned.files);
  const lacks = files.filter((file) => !existsSync(path.join(dir, file)));
  return lacks.length ? [`${pinned.what} (${pinned.name}): ${lacks.length === files.length ? `none of its ${files.length} files` : lacks.join(", ")} in ${dir}`] : [];
}
