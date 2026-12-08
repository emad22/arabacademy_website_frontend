/**
 * Stable, collision-resistant unique node ID generator.
 */

let counter = 0;

export function generateNodeId(prefix = "n"): string {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 7);
  counter = (counter + 1) % 10000;
  return `${prefix}_${time}_${rand}_${counter.toString(36)}`;
}

export function isNodeId(id: unknown): id is string {
  return typeof id === "string" && id.trim().length > 0;
}
