import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

const memoryStorage = new Map<string, string>();
const mockStorage: Storage = {
  get length() {
    return memoryStorage.size;
  },
  clear: () => memoryStorage.clear(),
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  key: (index: number) => Array.from(memoryStorage.keys())[index] ?? null,
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, String(value));
  },
};

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, "localStorage", {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  cleanup();
  memoryStorage.clear();
});
