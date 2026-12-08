import {
  RenderProjectV1Schema,
  type RenderProjectV1,
} from "@vedit/contracts";

export const buildRenderProject = (project: RenderProjectV1): RenderProjectV1 => {
  return RenderProjectV1Schema.parse(project);
};
