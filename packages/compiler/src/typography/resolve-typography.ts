import type { OutputTargetV1 } from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import type { SceneTheme } from "../themes/index.js";
import { typographyRoleRegistry } from "./registry.js";
import type { ResolvedTypography, TypographyRole } from "./types.js";

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.max(minimum, Math.min(maximum, value));

const resolveFontFamily = (
  family: "title" | "body" | "mono",
  theme: SceneTheme,
): string => {
  if (family === "title") {
    return theme.typography.titleFontFamily;
  }
  if (family === "mono") {
    return theme.typography.monoFontFamily ?? theme.typography.bodyFontFamily;
  }
  return theme.typography.bodyFontFamily;
};

export const resolveTypography = (
  role: TypographyRole,
  theme: SceneTheme,
  target: OutputTargetV1,
): ResolvedTypography => {
  const definition = typographyRoleRegistry[role];
  if (!definition) {
    throw createCompilerError(
      "UNKNOWN_TYPOGRAPHY_ROLE",
      `Unknown typography role "${role}".`,
      `typography.${role}`,
    );
  }

  const referenceHeight = target.format === "vertical" ? 1920 : 1080;
  const scale = clamp(target.height / referenceHeight, 0.65, 1.5);
  const baseFontSize =
    target.format === "vertical"
      ? definition.verticalFontSize
      : definition.horizontalFontSize;

  return {
    role,
    fontFamily: resolveFontFamily(definition.fontFamily, theme),
    fontWeight:
      definition.fontFamily === "title"
        ? Math.max(definition.fontWeight, theme.typography.titleWeight)
        : definition.fontWeight,
    fontSize: Math.round(baseFontSize * scale),
    lineHeight: definition.lineHeight,
    letterSpacing: definition.letterSpacing,
    textTransform: definition.textTransform,
    maxWidth: `${Math.round(definition.maxWidthRatio * 100)}%`,
    textAlign: definition.textAlign,
    maxCharactersPerLine:
      target.format === "vertical"
        ? Math.max(12, Math.round(definition.maxCharactersPerLine * 0.82))
        : definition.maxCharactersPerLine,
    maxLines: definition.maxLines,
    fontStyle: definition.fontStyle ?? "normal",
  };
};

const wrapParagraph = (paragraph: string, maxCharactersPerLine: number): string[] => {
  const words = paragraph.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    if (word.length > maxCharactersPerLine) {
      if (line) {
        lines.push(line);
        line = "";
      }

      let remainder = word;
      while (remainder.length > maxCharactersPerLine) {
        lines.push(remainder.slice(0, maxCharactersPerLine));
        remainder = remainder.slice(maxCharactersPerLine);
      }
      line = remainder;
      continue;
    }

    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxCharactersPerLine || !line) {
      line = candidate;
      continue;
    }
    lines.push(line);
    line = word;
  }

  if (line) {
    lines.push(line);
  }
  return lines;
};

export const wrapTypographyText = (
  text: string,
  typography: Pick<ResolvedTypography, "maxCharactersPerLine" | "maxLines">,
): string => {
  if (!text.trim()) {
    return " ";
  }

  const lines = text
    .split(/\r?\n/)
    .flatMap((paragraph) =>
      paragraph.trim()
        ? wrapParagraph(paragraph, typography.maxCharactersPerLine)
        : [""],
    )
    .slice(0, typography.maxLines);

  return lines.join("\n");
};
