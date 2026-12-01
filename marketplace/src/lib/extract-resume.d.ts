export function resumeKind(name?: string, type?: string): "pdf" | "docx" | "txt" | null;
export function ensureSkillsHeading(text: string): string;
export function extractResumeBytes(
  bytes: Buffer | Uint8Array,
  meta?: { name?: string; type?: string },
): Promise<{ text: string; kind: string }>;
export function extractResumeFile(
  file: File,
): Promise<{ text: string; fileName: string; kind: string }>;
