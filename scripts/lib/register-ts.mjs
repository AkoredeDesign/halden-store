// Lets plain Node scripts import the app's TypeScript modules.
// Node (22.18+) strips types natively; this hook adds the "@/" alias and
// extensionless imports so src/ files resolve as they do in Next.
import { register } from "node:module";

register("./resolve-hooks.mjs", import.meta.url);
