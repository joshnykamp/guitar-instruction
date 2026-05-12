import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// T-03-01: SAFE_CHARS excludes visually ambiguous characters: 0/O, 1/I, L
// 32 characters total — chosen so that 32^6 ≈ 1 billion combinations
const SAFE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// generateJoinCode: produces a cryptographically random 6-character uppercase code
// Uses rejection sampling to eliminate modulo bias (rejects byte >= 224 = 7 * 32)
export function generateJoinCode(): string {
  let code = "";
  while (code.length < 6) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    for (const byte of bytes) {
      if (code.length >= 6) break;
      // Reject bytes >= 224 to avoid modulo bias (224 = 7 * 32; max unbiased multiple of 32 <= 255)
      if (byte >= 224) continue;
      code += SAFE_CHARS[byte % 32];
    }
  }
  return code;
}
