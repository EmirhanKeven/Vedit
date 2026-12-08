import type { OutputTargetV1 } from "@vedit/contracts";

import type { AuthorLayoutPosition } from "../scene-presets/types.js";

export type GridLayoutItem = {
  index: number;
  position: AuthorLayoutPosition;
  width: string;
  height: string;
};

export const createGridLayout = (input: {
  itemCount: number;
  layoutMode?: "desk" | "grid";
  target: OutputTargetV1;
}): GridLayoutItem[] => {
  const itemCount = Math.max(0, input.itemCount);
  if (itemCount === 0) {
    return [];
  }

  const maxColumns = input.target.format === "vertical" ? 2 : 3;
  const columns = itemCount <= 2 ? itemCount : Math.min(maxColumns, Math.ceil(Math.sqrt(itemCount + 1)));
  const rows = Math.ceil(itemCount / columns);
  const xStep = columns <= 1 ? 0 : input.target.width * (input.target.format === "vertical" ? 0.32 : 0.21);
  const yStep = rows <= 1 ? 0 : input.target.height * (input.target.format === "vertical" ? 0.2 : 0.23);
  const width = input.target.format === "vertical" ? (columns === 1 ? "64%" : "38%") : columns >= 3 ? "24%" : "30%";
  const height = input.target.format === "vertical" ? (rows >= 3 ? "21%" : "26%") : rows >= 2 ? "31%" : "40%";

  return Array.from({ length: itemCount }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);

    return {
      index,
      position: {
        token: "stage.center",
        offsetX: (column - (columns - 1) / 2) * xStep,
        offsetY: (row - (rows - 1) / 2) * yStep + input.target.height * 0.055,
      },
      width,
      height,
    };
  });
};
