import {
  InputProjectV1Schema,
  RenderJobInputV1Schema,
  type RenderJobInputV1,
} from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import type { CompileInput } from "../compile.js";

export const parseCompileInput = (input: RenderJobInputV1 | CompileInput): RenderJobInputV1 => {
  if (
    typeof input === "object" &&
    input !== null &&
    "type" in input &&
    input.type === "project" &&
    "project" in input
  ) {
    return {
      type: "inputProject",
      project: InputProjectV1Schema.parse(input.project),
    };
  }

  const queueParsed = RenderJobInputV1Schema.safeParse(input);
  if (!queueParsed.success) {
    throw createCompilerError(
      "INVALID_COMPILE_INPUT",
      `Invalid compile input. Public API expects compile({ type: "project", project }). Queue/internal input may use RenderJobInputV1. Details: ${queueParsed.error.message}`,
    );
  }

  return queueParsed.data;
};
