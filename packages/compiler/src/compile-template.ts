import type { InputProjectV1, TemplateRequestV1 } from "@vedit/contracts";

import { expandTemplateRequest } from "./pipeline/expand-template.js";

export async function compileTemplate(request: TemplateRequestV1): Promise<InputProjectV1> {
  return expandTemplateRequest(request);
}
