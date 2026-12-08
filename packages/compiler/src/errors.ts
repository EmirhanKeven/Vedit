export type CompilerErrorCode =
  | "TIMING_REFERENCE_NOT_FOUND"
  | "TIMING_CYCLE"
  | "INVALID_DURATION"
  | "INVALID_PREVIOUS_REFERENCE"
  | "INVALID_COMPILE_INPUT"
  | "ASSET_REFERENCE_NOT_FOUND"
  | "UNSUPPORTED_ASSET_SOURCE"
  | "INVALID_TIMELINE"
  | "UNKNOWN_THEME"
  | "UNSUPPORTED_DURATION_MODE"
  | "UNKNOWN_TYPOGRAPHY_ROLE"
  | "UNKNOWN_MOTION_PRESET"
  | "INVALID_CHOREOGRAPHY"
  | "CHOREOGRAPHY_DURATION_EXCEEDED";

export class CompilerError extends Error {
  constructor(
    public readonly code: CompilerErrorCode,
    message: string,
    public readonly path?: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "CompilerError";
  }
}

export const createCompilerError = (
  code: CompilerErrorCode,
  message: string,
  path?: string,
  details?: Record<string, unknown>,
): CompilerError => {
  return new CompilerError(code, message, path, details);
};
