import { migrateTestDatabase } from "./database.js";

export function setup(): void {
  migrateTestDatabase();
}
