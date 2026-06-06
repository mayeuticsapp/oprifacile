import { FileCategory } from "./theme";

const BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;

export type FileRecord = {
  id: string;
  name: string;
  ext: string;
  category: FileCategory;
  size: number;
  uri: string;
  opened_at: string;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let detail = `Errore ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listFiles: () => request<FileRecord[]>("/files"),

  createFile: (data: {
    name: string;
    ext: string;
    category: FileCategory;
    size: number;
    uri: string;
  }) =>
    request<FileRecord>("/files", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteFile: (id: string) =>
    request<{ ok: boolean }>(`/files/${id}`, { method: "DELETE" }),

  textToPdf: (text: string, title: string) =>
    request<{ filename: string; base64: string }>("/convert/text-to-pdf", {
      method: "POST",
      body: JSON.stringify({ text, title }),
    }),

  pdfToText: (base64: string) =>
    request<{ text: string; pages: number }>("/convert/pdf-to-text", {
      method: "POST",
      body: JSON.stringify({ base64 }),
    }),

  extract: (base64: string, filename: string) =>
    request<{ text: string; pages: number }>("/extract", {
      method: "POST",
      body: JSON.stringify({ base64, filename }),
    }),

  wordToPdf: (base64: string, filename: string) =>
    request<{ filename: string; base64: string }>("/convert/word-to-pdf", {
      method: "POST",
      body: JSON.stringify({ base64, filename }),
    }),
};
