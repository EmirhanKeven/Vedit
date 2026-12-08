import type { ScriptSceneV1 } from "@vedit/contracts";

import { createCompilerError } from "../errors.js";

export const validateScriptSections = (
  sections: ScriptSceneV1[],
): void => {
  const firstIndexById = new Map<string, number>();

  sections.forEach((section, index) => {
    const path = `script[${index}].id`;
    const trimmedId = section.id.trim();

    if (!trimmedId || trimmedId !== section.id) {
      throw createCompilerError(
        "INVALID_COMPILE_INPUT",
        `Script section at index ${index} must have a non-empty id without surrounding whitespace.`,
        path,
        {
          sectionId: section.id,
          sectionIndex: index,
          field: "id",
        },
      );
    }

    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(section.id)) {
      throw createCompilerError(
        "INVALID_COMPILE_INPUT",
        `Script section id "${section.id}" may contain only letters, numbers, dots, underscores, and hyphens, and must start with a letter or number.`,
        path,
        {
          sectionId: section.id,
          sectionIndex: index,
          field: "id",
        },
      );
    }

    const firstIndex = firstIndexById.get(section.id);
    if (firstIndex !== undefined) {
      throw createCompilerError(
        "INVALID_COMPILE_INPUT",
        `Script section id "${section.id}" at index ${index} duplicates the section at index ${firstIndex}.`,
        path,
        {
          sectionId: section.id,
          sectionIndex: index,
          firstSectionIndex: firstIndex,
          field: "id",
        },
      );
    }

    firstIndexById.set(section.id, index);
  });
};
