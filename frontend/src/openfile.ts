import * as DocumentPicker from "expo-document-picker";

import { api, FileRecord } from "./api";
import { persistToDocuments } from "./fileio";
import { getExt, categorize } from "./filemeta";

export type PickedFile = {
  uri: string;
  name: string;
  size: number;
  ext: string;
};

export async function pickFile(
  type: string | string[] = "*/*",
): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets || res.assets.length === 0) return null;
  const a = res.assets[0];
  const name = a.name ?? "file";
  return { uri: a.uri, name, size: a.size ?? 0, ext: getExt(name) };
}

export async function registerFile(file: PickedFile): Promise<FileRecord> {
  const persistedUri = await persistToDocuments(file.uri, file.name);
  const category = categorize(file.ext);
  try {
    const record = await api.createFile({
      name: file.name,
      ext: file.ext,
      category,
      size: file.size,
      uri: persistedUri,
    });
    return record;
  } catch {
    return {
      id: `local_${Date.now()}`,
      name: file.name,
      ext: file.ext,
      category,
      size: file.size,
      uri: persistedUri,
      opened_at: new Date().toISOString(),
    };
  }
}
