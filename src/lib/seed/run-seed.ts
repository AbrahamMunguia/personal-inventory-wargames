import inventoryFile from "@/data/inventory.json";
import { applyInventorySeed, type SeedResult } from "./apply-seed";
import { parseInventoryFile } from "./inventory-file";

let pending: Promise<SeedResult> | null = null;

/**
 * Applies src/data/inventory.json once per page load. Memoized so React
 * StrictMode's double effects (or several callers) cannot import twice.
 * Invalid files reject with InventoryFileError (the unit test on the real
 * file catches that before deploy).
 */
export function runInventorySeed(): Promise<SeedResult> {
  pending ??= Promise.resolve().then(() =>
    applyInventorySeed(parseInventoryFile(inventoryFile)),
  );
  return pending;
}

/** Test-only: forget the memoized run. */
export function resetInventorySeedForTests(): void {
  pending = null;
}
