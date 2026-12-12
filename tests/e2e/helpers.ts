import type { TestInfo } from "@playwright/test";

export const widths = [320, 390, 768, 1440] as const;

export function mode(testInfo: TestInfo): "dev" | "start" {
  return testInfo.config.metadata.mode === "dev" ? "dev" : "start";
}
