import { cp, mkdir, rm } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await mkdir("dist/drizzle", { recursive: true });
await cp("worker/index.js", "dist/server/index.js");
await cp(".openai/hosting.json", "dist/.openai/hosting.json");
await cp("drizzle/0001_stories.sql", "dist/drizzle/0001_stories.sql");
await cp("drizzle/0002_art.sql", "dist/drizzle/0002_art.sql");

