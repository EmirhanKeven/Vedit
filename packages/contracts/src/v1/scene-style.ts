import { z } from "zod";

export const SceneStyleV1Schema = z.enum([
  "default",
  "dark_lore",
  "naval_archive",
  "minimal_psychology",
  "sci_fi_holomap",
  "explained_clean_light",
]);

export type SceneStyleV1 = z.infer<typeof SceneStyleV1Schema>;
