import assert from "node:assert/strict";
import { test } from "node:test";
import { formatKeyShortcut, keyEventToBinding } from "../src/keys.ts";

const press = (code: string, key: string, modifiers: Partial<KeyboardEvent> = {}) =>
  keyEventToBinding({ code, key, ...modifiers } as KeyboardEvent);

test("records the physical key when modifiers change the character", () => {
  assert.deepEqual(press("Minus", "–", { altKey: true }), { key: "-", modifiers: ["alt"] });
  assert.deepEqual(press("Semicolon", ":", { shiftKey: true }), { key: ";", modifiers: ["shift"] });
  assert.deepEqual(press("KeyE", "Dead", { altKey: true }), { key: "e", modifiers: ["alt"] });
});

test("rejects keys the engine can't press", () => {
  assert.equal(press("IntlBackslash", "§"), null);
  assert.equal(press("NumpadAdd", "+"), null);
  assert.equal(press("ShiftLeft", "Shift", { shiftKey: true }), null);
});

test("formats modifiers in macOS order", () => {
  assert.equal(formatKeyShortcut("n", ["meta", "shift"]), "⇧⌘N");
});
