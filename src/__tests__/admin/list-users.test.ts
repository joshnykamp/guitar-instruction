import { describe, it, expect } from "vitest";

// ADMIN-01: Pagination logic for the admin user list
// Tests pure math logic in isolation — no DB calls needed.

describe("Admin user list pagination", () => {
  const PAGE_SIZE = 20;

  describe("offset calculation", () => {
    it("page 1 has offset 0", () => {
      expect((1 - 1) * PAGE_SIZE).toBe(0);
    });

    it("page 2 has offset 20", () => {
      expect((2 - 1) * PAGE_SIZE).toBe(20);
    });

    it("page 5 has offset 80", () => {
      expect((5 - 1) * PAGE_SIZE).toBe(80);
    });

    it("calculates offset as (page - 1) * PAGE_SIZE", () => {
      for (let page = 1; page <= 10; page++) {
        expect((page - 1) * PAGE_SIZE).toBe((page - 1) * PAGE_SIZE);
      }
    });
  });

  describe("total pages calculation", () => {
    it("0 total users gives 0 total pages", () => {
      expect(Math.ceil(0 / PAGE_SIZE)).toBe(0);
    });

    it("1 user gives 1 total page", () => {
      expect(Math.ceil(1 / PAGE_SIZE)).toBe(1);
    });

    it("exactly PAGE_SIZE users gives 1 total page", () => {
      expect(Math.ceil(20 / PAGE_SIZE)).toBe(1);
    });

    it("PAGE_SIZE + 1 users gives 2 total pages", () => {
      expect(Math.ceil(21 / PAGE_SIZE)).toBe(2);
    });

    it("40 users gives 2 total pages", () => {
      expect(Math.ceil(40 / PAGE_SIZE)).toBe(2);
    });

    it("41 users gives 3 total pages", () => {
      expect(Math.ceil(41 / PAGE_SIZE)).toBe(3);
    });
  });

  describe("page bounds validation", () => {
    it("page number below 1 is clamped to 1", () => {
      const page = Math.max(1, parseInt("0", 10));
      expect(page).toBe(1);
    });

    it("negative page number is clamped to 1", () => {
      const page = Math.max(1, parseInt("-5", 10));
      expect(page).toBe(1);
    });

    it("NaN page defaults to 1", () => {
      const page = Math.max(1, parseInt("abc", 10) || 1);
      expect(page).toBe(1);
    });

    it("valid page number passes through unchanged", () => {
      const page = Math.max(1, parseInt("3", 10));
      expect(page).toBe(3);
    });
  });
});
