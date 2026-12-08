import { analyzeAudio } from "@vedit/audio";
import {
  InputProjectV1Schema,
  TemplateRequestV1Schema,
  type InputProjectV1,
  type RenderJobInputV1,
  type TemplateRequestV1,
} from "@vedit/contracts";

import { buildHonoredLoopEdit } from "../templates/honoredLoop.js";

export async function expandTemplateRequest(request: TemplateRequestV1): Promise<InputProjectV1> {
  const validatedRequest = TemplateRequestV1Schema.parse(request);

  switch (validatedRequest.templateId) {
    case "honored_loop_edit":
      return InputProjectV1Schema.parse(
        buildHonoredLoopEdit(validatedRequest, await analyzeAudio(validatedRequest.assets.music)),
      );
    case "dialogue_to_montage_edit":
    case "beat_escalation_edit":
      throw new Error(`Template "${validatedRequest.templateId}" is not implemented yet.`);
    default: {
      const exhaustiveCheck: never = validatedRequest.templateId;
      throw new Error(`Unhandled template id: ${String(exhaustiveCheck)}`);
    }
  }
}

export const expandTemplateIfNeeded = async (input: RenderJobInputV1): Promise<InputProjectV1> => {
  if (input.type === "templateRequest") {
    return expandTemplateRequest(input.request);
  }

  if (input.type === "inputProject") {
    return InputProjectV1Schema.parse(input.project);
  }

  return InputProjectV1Schema.parse(input.project);
};
