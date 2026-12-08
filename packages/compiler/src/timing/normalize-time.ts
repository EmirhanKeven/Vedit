import type { InputTimeExpressionV1 } from "@vedit/contracts";

export const isAbsoluteTime = (
  expression: InputTimeExpressionV1 | undefined,
): expression is Extract<InputTimeExpressionV1, { type: "absolute" }> => {
  return expression?.type === "absolute";
};
