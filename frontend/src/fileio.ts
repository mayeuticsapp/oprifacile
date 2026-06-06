import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function readAsBase64(uri: string): Promise<string> {
  if (Platform.OS === "web") {
    const res = await fetch(uri);
    const blob = await res.blob();
    return blobToBase64(blob);
  }
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

export async function readAsText(uri: string): Promise<string> {
  if (Platform.OS === "web") {
    const res = await fetch(uri);
    return res.text();
  }
  return FileSystem.readAsStringAsync(uri);
}

export async function persistToDocuments(
  uri: string,
  name: string,
): Promise<string> {
  if (Platform.OS === "web") return uri;
  try {
    const safe = name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const dest = `${FileSystem.documentDirectory}${Date.now()}_${safe}`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    return dest;
  } catch {
    return uri;
  }
}

export async function exportBase64(
  base64: string,
  filename: string,
  mime: string,
): Promise<void> {
  if (Platform.OS === "web") {
    const doc = (globalThis as any).document;
    if (doc) {
      const link = doc.createElement("a");
      link.href = `data:${mime};base64,${base64}`;
      link.download = filename;
      doc.body.appendChild(link);
      link.click();
      doc.body.removeChild(link);
    }
    return;
  }
  const fileUri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: mime,
      dialogTitle: filename,
      UTI: mime === "application/pdf" ? "com.adobe.pdf" : undefined,
    });
  }
}
