/**
 * Server-side resume text extraction (PDF / DOCX / TXT).
 * Named skills already present in the file are folded under a Skills heading
 * so classifySkillGaps() can see them — nothing is invented.
 */

import { createRequire } from "node:module";
import { extractSkills } from "../../../skill-extract.mjs";

const require = createRequire(import.meta.url);

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_CHARS = 200_000;

/**
 * @param {string} name
 * @param {string} type
 * @returns {'pdf' | 'docx' | 'txt' | null}
 */
export function resumeKind(name, type) {
  const file = String(name || "").toLowerCase();
  const mime = String(type || "").toLowerCase();
  if (file.endsWith(".pdf") || mime.includes("pdf")) return "pdf";
  if (file.endsWith(".docx") || mime.includes("wordprocessingml") || mime.includes("officedocument")) {
    return "docx";
  }
  if (file.endsWith(".txt") || file.endsWith(".md") || mime.startsWith("text/")) return "txt";
  return null;
}

/**
 * @param {string} text
 * @returns {string}
 */
export function ensureSkillsHeading(text) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  if (/^#{1,3}\s+skills\b/im.test(raw)) return raw.endsWith("\n") ? raw : `${raw}\n`;
  const skills = [...extractSkills(raw)];
  if (skills.length === 0) return raw.endsWith("\n") ? raw : `${raw}\n`;
  return `${raw}\n\n## Skills\n\n- ${skills.join(", ")}\n`;
}

/**
 * @param {Buffer | Uint8Array} bytes
 * @param {{name?: string, type?: string}} meta
 * @returns {Promise<{text: string, kind: string}>}
 */
export async function extractResumeBytes(bytes, meta = {}) {
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (buf.length === 0) {
    throw new Error("That file is empty.");
  }
  if (buf.length > MAX_BYTES) {
    throw new Error("Resume must be 8 MB or smaller.");
  }
  const kind = resumeKind(meta.name, meta.type);
  if (!kind) {
    throw new Error("Upload a PDF, DOCX, or TXT resume.");
  }
  let text = "";
  if (kind === "txt") {
    text = buf.toString("utf8");
  } else if (kind === "docx") {
    const mammoth = require("mammoth");
    const result = await mammoth.extractRawText({ buffer: buf });
    text = String(result?.value || "");
  } else {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buf) });
    try {
      const result = await parser.getText();
      text = String(result?.text || "");
    } finally {
      await parser.destroy();
    }
  }
  text = text.replace(/\u0000/g, "").trim();
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);
  if (text.length < 40) {
    throw new Error("Could not read enough text from that file. Try a text-based PDF, DOCX, or TXT.");
  }
  return { text: ensureSkillsHeading(text), kind };
}

/**
 * @param {File} file
 * @returns {Promise<{text: string, fileName: string, kind: string}>}
 */
export async function extractResumeFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("Upload a PDF, DOCX, or TXT resume.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const { text, kind } = await extractResumeBytes(bytes, { name: file.name, type: file.type });
  return { text, kind, fileName: String(file.name || "resume").slice(0, 180) };
}
