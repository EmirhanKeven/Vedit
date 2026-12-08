import { Composition } from "remotion";
import {
  RenderProjectV1Schema,
  VEDIT_COMPOSITION_ID_V1,
  type RenderProjectV1,
} from "@vedit/contracts";
import { z } from "zod";

import { defaultProject, getProjectDurationInFrames } from "./defaultProject.ts";
import { Engine } from "./Engine.tsx";

const CompositionPropsSchema = z.object({
  project: RenderProjectV1Schema,
});

export const RemotionRoot = () => {
  return (
    <Composition
      id={VEDIT_COMPOSITION_ID_V1}
      component={Engine}
      schema={CompositionPropsSchema}
      calculateMetadata={({ props }) => {
        const project: RenderProjectV1 = props.project;

        return {
          width: project.resolution.width,
          height: project.resolution.height,
          fps: project.fps,
          durationInFrames: getProjectDurationInFrames(project),
          props: {
            project,
          },
        };
      }}
      defaultProps={{ project: defaultProject }}
    />
  );
};
