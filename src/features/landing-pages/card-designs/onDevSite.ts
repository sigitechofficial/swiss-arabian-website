import { appEnv } from "@/lib/config/runtime";

/** The card comparison is for the team: only on this computer and the dev site, never a real store. */
export function cardDesignsShown(): boolean {
  const env = appEnv();
  return env === "local" || env === "dev";
}
