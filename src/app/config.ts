import { z } from "zod";

const Config = z.object({
  OPENAI_API_KEY: z.string().min(1),
  MODEL: z.string().default("gpt-4o-mini"),
  TIMEOUT_MS: z.coerce.number().default(60_000),
});

export type AppConfig = z.infer<typeof Config>;

export function loadConfig(): AppConfig {
  return Config.parse({
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    MODEL: process.env.MODEL,
    TIMEOUT_MS: process.env.TIMEOUT_MS,
  });
}
