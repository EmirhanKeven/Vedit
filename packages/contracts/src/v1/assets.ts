import { z } from "zod";

export const AssetIdV1Schema = z
  .string({ error: "Asset id must be a string." })
  .min(1, "Asset id cannot be empty.");

export const AssetTypeV1Schema = z.enum(["image", "video", "audio", "gif", "font", "unknown"], {
  error: "Asset type must be one of: image, video, audio, gif, font, unknown.",
});

export const LocalAssetSourceV1Schema = z
  .object({
    kind: z.literal("local"),
    path: z
      .string({ error: "Local asset source path must be a string." })
      .min(1, "Local asset source path cannot be empty."),
  })
  .strict();

export const UrlAssetSourceV1Schema = z
  .object({
    kind: z.literal("url"),
    url: z
      .string({ error: "URL asset source url must be a string." })
      .url("URL asset source url must be a valid URL."),
  })
  .strict();

export const GeneratedAssetSourceV1Schema = z
  .object({
    kind: z.literal("generated"),
    provider: z
      .string({ error: "Generated asset provider must be a string." })
      .min(1, "Generated asset provider cannot be empty."),
    prompt: z
      .string({ error: "Generated asset prompt must be a string." })
      .min(1, "Generated asset prompt cannot be empty."),
    params: z.unknown().optional(),
  })
  .strict();

export const SearchAssetSourceV1Schema = z
  .object({
    kind: z.literal("search"),
    query: z
      .string({ error: "Search asset query must be a string." })
      .min(1, "Search asset query cannot be empty."),
    provider: z
      .string({ error: "Search asset provider must be a string." })
      .min(1, "Search asset provider cannot be empty.")
      .optional(),
    count: z
      .number({ error: "Search asset count must be a number." })
      .int("Search asset count must be an integer.")
      .positive("Search asset count must be greater than 0.")
      .optional(),
  })
  .strict();

export const InputAssetSourceV1Schema = z.discriminatedUnion("kind", [
  LocalAssetSourceV1Schema,
  UrlAssetSourceV1Schema,
  GeneratedAssetSourceV1Schema,
  SearchAssetSourceV1Schema,
]);

export const RenderAssetSourceV1Schema = z.discriminatedUnion("kind", [
  LocalAssetSourceV1Schema,
  UrlAssetSourceV1Schema,
]);

export const InputAssetV1Schema = z
  .object({
    type: AssetTypeV1Schema,
    source: InputAssetSourceV1Schema,
  })
  .strict();

export const RenderAssetV1Schema = z
  .object({
    type: AssetTypeV1Schema,
    source: RenderAssetSourceV1Schema,
  })
  .strict();

export const InputAssetManifestV1Schema = z
  .record(AssetIdV1Schema, InputAssetV1Schema, {
    error: "Input asset manifest must be a record of asset ids to asset definitions.",
  })
  .default({});

export const RenderAssetManifestV1Schema = z
  .record(AssetIdV1Schema, RenderAssetV1Schema, {
    error: "Render asset manifest must be a record of asset ids to render-ready asset definitions.",
  })
  .default({});

export type AssetIdV1 = z.infer<typeof AssetIdV1Schema>;
export type AssetTypeV1 = z.infer<typeof AssetTypeV1Schema>;
export type LocalAssetSourceV1 = z.infer<typeof LocalAssetSourceV1Schema>;
export type UrlAssetSourceV1 = z.infer<typeof UrlAssetSourceV1Schema>;
export type GeneratedAssetSourceV1 = z.infer<typeof GeneratedAssetSourceV1Schema>;
export type SearchAssetSourceV1 = z.infer<typeof SearchAssetSourceV1Schema>;
export type InputAssetSourceV1 = z.infer<typeof InputAssetSourceV1Schema>;
export type RenderAssetSourceV1 = z.infer<typeof RenderAssetSourceV1Schema>;
export type InputAssetV1 = z.infer<typeof InputAssetV1Schema>;
export type RenderAssetV1 = z.infer<typeof RenderAssetV1Schema>;
export type InputAssetManifestV1 = z.infer<typeof InputAssetManifestV1Schema>;
export type RenderAssetManifestV1 = z.infer<typeof RenderAssetManifestV1Schema>;

export const AssetIdSchema = AssetIdV1Schema;
export const AssetTypeSchema = AssetTypeV1Schema;
export const LocalAssetSourceSchema = LocalAssetSourceV1Schema;
export const UrlAssetSourceSchema = UrlAssetSourceV1Schema;
export const GeneratedAssetSourceSchema = GeneratedAssetSourceV1Schema;
export const SearchAssetSourceSchema = SearchAssetSourceV1Schema;
export const InputAssetSourceSchema = InputAssetSourceV1Schema;
export const RenderAssetSourceSchema = RenderAssetSourceV1Schema;
export const InputAssetSchema = InputAssetV1Schema;
export const RenderAssetSchema = RenderAssetV1Schema;
export const InputAssetManifestSchema = InputAssetManifestV1Schema;
export const RenderAssetManifestSchema = RenderAssetManifestV1Schema;
export const ResolvedAssetManifestV1Schema = RenderAssetManifestV1Schema;
export const ResolvedAssetManifestSchema = RenderAssetManifestV1Schema;

export type AssetId = AssetIdV1;
export type AssetType = AssetTypeV1;
export type LocalAssetSource = LocalAssetSourceV1;
export type UrlAssetSource = UrlAssetSourceV1;
export type GeneratedAssetSource = GeneratedAssetSourceV1;
export type SearchAssetSource = SearchAssetSourceV1;
export type InputAssetSource = InputAssetSourceV1;
export type RenderAssetSource = RenderAssetSourceV1;
export type InputAsset = InputAssetV1;
export type RenderAsset = RenderAssetV1;
export type InputAssetManifest = InputAssetManifestV1;
export type RenderAssetManifest = RenderAssetManifestV1;
export type ResolvedAssetManifestV1 = RenderAssetManifestV1;
export type ResolvedAssetManifest = RenderAssetManifestV1;
