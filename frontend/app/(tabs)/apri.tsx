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

import { pickFile, registerFile } from "@/src/openfile";
import { colors, spacing, radius } from "@/src/theme";

export default function Apri() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  const handleOpen = async () => {
    if (busy) return;
    try {
      setBusy(true);
      const picked = await pickFile("*/*");
      if (!picked) return;
      const record = await registerFile(picked);
      router.push({
        pathname: "/viewer",
        params: {
          uri: record.uri,
          name: record.name,
          category: record.category,
          ext: record.ext,
        },
      });
    } catch (e: any) {
      Alert.alert("Errore", e?.message ?? "Impossibile aprire il file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        testID="screen-apri"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.overline}>IMPORTA</Text>
        <Text style={styles.title}>Apri</Text>
        <Text style={styles.subtitle}>
          Scegli un file da aprire. Apri Facile riconosce automaticamente il
          formato.
        </Text>

        <TouchableOpacity
          testID="btn-open-device"
          style={styles.primaryCard}
          activeOpacity={0.85}
          onPress={handleOpen}
          disabled={busy}
        >
          <View style={styles.primaryIcon}>
            <Feather name="smartphone" size={26} color={colors.primaryText} />
          </View>
          <View style={styles.primaryBody}>
            <Text style={styles.primaryTitle}>Apri da dispositivo</Text>
            <Text style={styles.primarySub}>
              Documenti, immagini, audio, video e altro
            </Text>
          </View>
          <Feather name="arrow-right" size={22} color={colors.primaryText} />
        </TouchableOpacity>

        <TouchableOpacity
          testID="btn-open-cloud"
          style={styles.card}
          activeOpacity={0.7}
          onPress={handleOpen}
          disabled={busy}
        >
          <View style={[styles.cardIcon, { backgroundColor: "#EFF6FF" }]}>
            <Feather name="cloud" size={22} color="#2563EB" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Da cloud</Text>
            <Text style={styles.cardSub}>Google Drive, Dropbox, iCloud…</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textTertiary} />
        </TouchableOpacity>

        <View style={styles.note}>
          <Feather name="info" size={18} color={colors.textSecondary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Da WhatsApp o Telegram</Text>
            <Text style={styles.noteText}>
              Apri il file nella chat, premi “Condividi” e scegli{" "}
              <Text style={styles.noteStrong}>Apri Facile</Text> dall’elenco
              delle app.
            </Text>
          </View>
        </View>
      </ScrollView>

      {busy && (
        <View style={styles.overlay} testID="apri-loading">
          <View style={styles.overlayCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.overlayText}>Apertura in corso…</Text>
          </View>
        </View>
      )}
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
  primaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  primaryIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBody: { flex: 1 },
  primaryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primaryText,
    marginBottom: 3,
  },
  primarySub: { fontSize: 13, color: "rgba(255,255,255,0.7)" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { flex: 1 },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 2,
  },
  cardSub: { fontSize: 13, color: colors.textSecondary },
  note: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: colors.elevated,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 3,
  },
  noteText: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  noteStrong: { fontWeight: "700", color: colors.textPrimary },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  overlayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  overlayText: { fontSize: 14, color: colors.textSecondary, fontWeight: "600" },
});
