import type { TextAlignV1 } from "@vedit/contracts";

export type TypographyRole =
  | "display"
  | "title"
  | "subtitle"
  | "body"
  | "caption"
  | "stat"
  | "quote"
  | "attribution"
  | "label"
  | "mono";

export type TypographyRoleDefinition = {
  fontFamily: "title" | "body" | "mono";
  fontWeight: number;
  horizontalFontSize: number;
  verticalFontSize: number;
  lineHeight: number;
  letterSpacing: string;
  textTransform: "none" | "uppercase" | "lowercase" | "capitalize";
  maxWidthRatio: number;
  textAlign: TextAlignV1;
  maxCharactersPerLine: number;
  maxLines: number;
  fontStyle?: "normal" | "italic";
};

export type ResolvedTypography = {
  role: TypographyRole;
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: string;
  textTransform: TypographyRoleDefinition["textTransform"];
  maxWidth: string;
  textAlign: TextAlignV1;
  maxCharactersPerLine: number;
  maxLines: number;
  fontStyle: "normal" | "italic";
};

