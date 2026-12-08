import type {
  ExplainedOverviewLayoutV1,
  OutputTargetV1,
} from "@vedit/contracts";

import type { AuthorLayoutPosition } from "../scene-presets/types.js";

export type OverviewBoardLayoutItem = {
  index: number;
  position: AuthorLayoutPosition;
  diameterPx: number;
  labelWidthPx: number;
  cardWidthPx: number;
  cardHeightPx: number;
};

const getGridDimensions = (
  count: number,
  layout: ExplainedOverviewLayoutV1,
  target: OutputTargetV1,
): { columns: number; rows: number } => {
  if (layout === "horizontal_strip") {
    return { columns: count, rows: 1 };
  }

  if (layout === "two_row_grid") {
    const rows = count === 1 ? 1 : 2;
    return { columns: Math.ceil(count / rows), rows };
  }

  const maxColumns = target.format === "vertical" ? 3 : 4;
  const columns = Math.min(maxColumns, Math.ceil(Math.sqrt(count)));
  return { columns, rows: Math.ceil(count / columns) };
};

export const createOverviewBoardLayout = (input: {
  itemCount: number;
  layout: ExplainedOverviewLayoutV1;
  target: OutputTargetV1;
}): OverviewBoardLayoutItem[] => {
  if (input.itemCount <= 0) {
    return [];
  }

  const { columns, rows } = getGridDimensions(
    input.itemCount,
    input.layout,
    input.target,
  );
  const action = input.target.safeZones.action;
  const boardWidth = action.width * 0.96;
  const boardHeight =
    input.target.format === "vertical" ? action.height * 0.72 : action.height * 0.86;
  const cellWidth = boardWidth / columns;
  const cellHeight = boardHeight / rows;
  const diameterPx = Math.round(
    Math.max(
      input.target.format === "vertical" ? 120 : 144,
      Math.min(
        cellWidth * 0.64,
        cellHeight * (rows > 1 ? 0.68 : 0.72),
        input.target.format === "vertical" ? 250 : 230,
      ),
    ),
  );
  const cardWidthPx = Math.round(Math.min(cellWidth * 0.8, diameterPx * 1.4));
  const cardHeightPx = Math.round(
    Math.min(cellHeight * 0.78, diameterPx * 1.35),
  );
  const xStep = columns <= 1 ? 0 : boardWidth / columns;
  const yStep = rows <= 1 ? 0 : boardHeight / rows;
  const boardOffsetY =
    input.target.format === "vertical"
      ? input.target.height * 0.07
      : input.target.height * 0.055;

  return Array.from({ length: input.itemCount }, (_, index) => {
    const row = Math.floor(index / columns);
    const itemsInRow = Math.min(
      columns,
      input.itemCount - row * columns,
    );
    const column = index - row * columns;

    return {
      index,
      position: {
        token: "stage.center",
        offsetX: (column - (itemsInRow - 1) / 2) * xStep,
        offsetY: (row - (rows - 1) / 2) * yStep + boardOffsetY,
      },
      diameterPx,
      labelWidthPx: Math.round(Math.min(cellWidth * 0.86, diameterPx * 1.65)),
      cardWidthPx,
      cardHeightPx,
    };
  });
};
