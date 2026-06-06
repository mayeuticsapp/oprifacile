import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { draftStore } from "@/src/draftStore";
import { exportBase64 } from "@/src/fileio";
import { colors, spacing, radius } from "@/src/theme";

export default function Editor() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ title?: string; fromStore?: string }>();

  const [title, setTitle] = useState(params.title || "Documento");
  const [text, setText] = useState(
    params.fromStore === "1" ? draftStore.get() : "",
  );
  const [exporting, setExporting] = useState(false);

  const onExport = async () => {
    if (exporting) return;
    if (!text.trim()) {
      Alert.alert("Testo vuoto", "Scrivi qualcosa prima di esportare il PDF.");
      return;
    }
    try {
      setExporting(true);
      const safeTitle = (title.trim() || "documento").replace(/[^\w\s-]/g, "");
      const res = await api.textToPdf(text, safeTitle);
      await exportBase64(res.base64, res.filename, "application/pdf");
    } catch (e: any) {
      Alert.alert("Errore", e?.message ?? "Esportazione non riuscita.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-back-editor"
          style={styles.iconBtn}
          onPress={() => router.back()}
        >
          <Feather name="chevron-left" size={26} color={colors.textPrimary} />
        </TouchableOpacity>
        <TextInput
          testID="editor-title"
          style={styles.titleInput}
          value={title}
          onChangeText={setTitle}
          placeholder="Titolo"
          placeholderTextColor={colors.textTertiary}
        />
        <TouchableOpacity
          testID="btn-export"
          style={styles.exportBtn}
          onPress={onExport}
          disabled={exporting}
          activeOpacity={0.85}
        >
          {exporting ? (
            <ActivityIndicator size="small" color={colors.primaryText} />
          ) : (
            <>
              <Feather name="download" size={15} color={colors.primaryText} />
              <Text style={styles.exportText}>PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={spacing.md}
      >
        <TextInput
          testID="text-editor-area"
          style={styles.editor}
          value={text}
          onChangeText={setText}
          placeholder="Scrivi qui il tuo testo…"
          placeholderTextColor={colors.textTertiary}
          multiline
          textAlignVertical="top"
          scrollEnabled
        />
        <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
          <Text style={styles.counter}>{text.length} caratteri</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { padding: spacing.xs },
  titleInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    minWidth: 68,
    justifyContent: "center",
  },
  exportText: { color: colors.primaryText, fontWeight: "700", fontSize: 14 },
  editor: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  counter: { fontSize: 12, color: colors.textTertiary },
});
