import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { draftStore } from "@/src/draftStore";
import { readAsBase64 } from "@/src/fileio";
import { pickFile } from "@/src/openfile";
import { colors, spacing, radius } from "@/src/theme";

type ActionDef = {
  id: string;
  testID: string;
  icon: keyof typeof import("@expo/vector-icons/Feather").glyphMap;
  color: string;
  bg: string;
  title: string;
  subtitle: string;
  run: () => Promise<void>;
};

export default function Converti() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState<string | null>(null);

  const withBusy = async (id: string, fn: () => Promise<void>) => {
    if (busy) return;
    try {
      setBusy(id);
      await fn();
    } catch (e: any) {
      Alert.alert("Conversione non riuscita", e?.message ?? "Riprova.");
    } finally {
      setBusy(null);
    }
  };

  const textToPdf = async () => {
    draftStore.set("");
    router.push({
      pathname: "/editor",
      params: { title: "Nuovo documento", fromStore: "1" },
    });
  };

  const pdfToText = async () => {
    const picked = await pickFile(["application/pdf"]);
    if (!picked) return;
    const base64 = await readAsBase64(picked.uri);
    const res = await api.pdfToText(base64);
    if (!res.text.trim()) {
      Alert.alert(
        "Nessun testo trovato",
        "Questo PDF potrebbe essere una scansione (immagine). Il riconoscimento OCR non è ancora disponibile.",
      );
      return;
    }
    draftStore.set(res.text);
    router.push({
      pathname: "/editor",
      params: {
        title: picked.name.replace(/\.[^.]+$/, ""),
        fromStore: "1",
      },
    });
  };

  const wordToPdf = async () => {
    const picked = await pickFile([
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ]);
    if (!picked) return;
    const base64 = await readAsBase64(picked.uri);
    const res = await api.wordToPdf(base64, picked.name);
    const { exportBase64 } = await import("@/src/fileio");
    await exportBase64(res.base64, res.filename, "application/pdf");
  };

  const extractOffice = async () => {
    const picked = await pickFile("*/*");
    if (!picked) return;
    const base64 = await readAsBase64(picked.uri);
    const res = await api.extract(base64, picked.name);
    if (!res.text.trim()) {
      Alert.alert("Nessun testo", "Non è stato possibile estrarre del testo da questo file.");
      return;
    }
    draftStore.set(res.text);
    router.push({
      pathname: "/editor",
      params: { title: picked.name.replace(/\.[^.]+$/, ""), fromStore: "1" },
    });
  };

  const actions: ActionDef[] = [
    {
      id: "txt-pdf",
      testID: "action-txt-pdf",
      icon: "file-plus",
      color: "#DC2626",
      bg: "#FEF2F2",
      title: "Da Testo a PDF",
      subtitle: "Scrivi un testo ed esportalo in PDF",
      run: textToPdf,
    },
    {
      id: "pdf-txt",
      testID: "action-pdf-txt",
      icon: "file-text",
      color: "#475569",
      bg: "#F1F5F9",
      title: "Da PDF a Testo",
      subtitle: "Estrai il testo, modificalo ed esporta",
      run: pdfToText,
    },
    {
      id: "word-pdf",
      testID: "action-word-pdf",
      icon: "file",
      color: "#2563EB",
      bg: "#EFF6FF",
      title: "Da Word a PDF",
      subtitle: "Converti un documento Word in PDF",
      run: wordToPdf,
    },
    {
      id: "extract",
      testID: "action-extract",
      icon: "type",
      color: "#16A34A",
      bg: "#F0FDF4",
      title: "Estrai testo da Office",
      subtitle: "Word, Excel o PowerPoint in testo",
      run: extractOffice,
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        testID="screen-converti"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.overline}>STRUMENTI</Text>
        <Text style={styles.title}>Converti</Text>
        <Text style={styles.subtitle}>
          Trasforma i tuoi documenti da un formato all’altro in pochi tocchi.
        </Text>

        {actions.map((a) => (
          <TouchableOpacity
            key={a.id}
            testID={a.testID}
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => withBusy(a.id, a.run)}
            disabled={!!busy}
          >
            <View style={[styles.rowIcon, { backgroundColor: a.bg }]}>
              {busy === a.id ? (
                <ActivityIndicator size="small" color={a.color} />
              ) : (
                <Feather name={a.icon} size={22} color={a.color} />
              )}
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>{a.title}</Text>
              <Text style={styles.rowSub}>{a.subtitle}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        ))}

        <View style={styles.note}>
          <Feather name="wifi" size={16} color={colors.textSecondary} />
          <Text style={styles.noteText}>
            Le conversioni dei file Office richiedono la connessione a internet.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.appBg },
  content: { padding: spacing.lg, paddingTop: spacing.md },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.textTertiary,
    marginBottom: 2,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  rowIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: { flex: 1 },
  rowTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 2,
  },
  rowSub: { fontSize: 13, color: colors.textSecondary },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  noteText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
});
