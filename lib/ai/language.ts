const HINGLISH_KEYWORDS = [
  "kal",
  "aaj",
  "parso",
  "subah",
  "shaam",
  "raat",
  "kitna",
  "kitni",
  "kitne",
  "milegi",
  "milega",
  "chahiye",
  "chahenge",
  "hain",
  "hai",
  "kya",
  "kab",
  "kahan",
  "kaun",
  "baje",
  "fees",
  "kar do",
  "kardo",
  "batao",
  "bataiye",
  "namaste",
  "dhanyawad",
  "shukriya",
  "aapka",
  "mera",
  "meri",
  "booking",
  "ke liye",
  "seva",
  "samay",
  "khula",
  "band",
  "haan",
  "nahi",
  "ji",
];

export function detectLanguage(text: string): "en" | "hi" {
  if (!text) return "en";

  // Devanagari Unicode block
  if (/[\u0900-\u097F]/.test(text)) {
    return "hi";
  }

  const normalized = text.toLowerCase();
  const words = normalized.split(/[^a-z]+/).filter(Boolean);

  let hits = 0;
  for (const kw of HINGLISH_KEYWORDS) {
    if (kw.includes(" ")) {
      if (normalized.includes(kw)) hits += 2;
    } else if (words.includes(kw)) {
      hits += 1;
    }
  }

  return hits >= 2 ? "hi" : "en";
}

export function sanitizeUntrustedCustomerInput(input: string): string {
  // Remove non-printable control characters except newlines and tabs
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, 2000);
}
