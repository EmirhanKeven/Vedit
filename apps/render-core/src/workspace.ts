import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { loadRuntimeConfig } from "@vedit/config";

const config = loadRuntimeConfig();

export class WorkspaceManager {
  public readonly workspacePath: string;
  public readonly outputDirectory: string;

  constructor(public readonly jobId: string) {
    this.workspacePath = path.join(config.workspaceRoot, jobId);
    this.outputDirectory = path.join(this.workspacePath, "output");
  }

  async createWorkspace(): Promise<string> {
    await mkdir(this.outputDirectory, { recursive: true });
    return this.workspacePath;
  }

  getOutputPath(): string {
    return path.join(this.outputDirectory, "final.mp4");
  }

  async cleanup(): Promise<void> {
    await rm(this.workspacePath, { recursive: true, force: true });
  }
}
