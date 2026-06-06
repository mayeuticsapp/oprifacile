import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AudioPlayerView, VideoPlayerView } from "@/src/components/MediaPlayers";
import { api } from "@/src/api";
import { readAsBase64, readAsText } from "@/src/fileio";
import { FileCategory, fileTypes, colors, spacing, radius } from "@/src/theme";

const TEXT_LIKE: FileCategory[] = ["text", "pdf", "word", "excel", "ppt"];

export default function Viewer() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    uri?: string;
    name?: string;
    category?: string;
    ext?: string;
  }>();

  const uri = params.uri ?? "";
  const name = params.name ?? "File";
  const category = (params.category as FileCategory) ?? "altro";

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!TEXT_LIKE.includes(category)) {
        setStatus("ready");
        return;
      }
      try {
        setStatus("loading");
        let text = "";
        if (category === "text") {
          text = await readAsText(uri);
        } else if (category === "pdf") {
          const b64 = await readAsBase64(uri);
          const res = await api.pdfToText(b64);
          text = res.text;
        } else {
          const b64 = await readAsBase64(uri);
          const res = await api.extract(b64, name);
          text = res.text;
        }
        if (!active) return;
        setContent(text);
        setStatus("ready");
      } catch (e: any) {
        if (!active) return;
        setError(e?.message ?? "Impossibile aprire il file.");
        setStatus("error");
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [uri, name, category]);

  const onShare = async () => {
    try {
      if (Platform.OS === "web") return;
      const can = await Sharing.isAvailableAsync();
      if (can) await Sharing.shareAsync(uri);
    } catch {
      // ignore
    }
  };

  const meta = fileTypes[category] ?? fileTypes.altro;

  const renderContent = () => {
    if (status === "loading") {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.centerText}>Apertura in corso…</Text>
        </View>
      );
    }
    if (status === "error") {
      return (
        <View style={styles.center}>
          <Feather name="alert-circle" size={36} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
          {Platform.OS !== "web" && (
            <TouchableOpacity style={styles.openBtn} onPress={onShare}>
              <Feather name="external-link" size={16} color={colors.primaryText} />
              <Text style={styles.openBtnText}>Apri con un’altra app</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (category === "image") {
      return (
        <Image
          testID="viewer-image"
          source={{ uri }}
          style={styles.image}
          contentFit="contain"
        />
      );
    }
    if (category === "audio") return <AudioPlayerView uri={uri} />;
    if (category === "video") return <VideoPlayerView uri={uri} />;

    if (TEXT_LIKE.includes(category)) {
      return (
        <ScrollView
          testID="viewer-content"
          contentContainerStyle={styles.textScroll}
        >
          {category === "pdf" && (
            <View style={styles.banner}>
              <Feather name="file-text" size={14} color={colors.textSecondary} />
              <Text style={styles.bannerText}>Anteprima testo del PDF</Text>
            </View>
          )}
          <Text style={styles.bodyText} selectable>
            {content || "(Nessun testo disponibile)"}
          </Text>
        </ScrollView>
      );
    }

    // altro
    return (
      <View style={styles.center}>
        <View style={[styles.bigIcon, { backgroundColor: meta.bg }]}>
          <Feather name={meta.icon} size={40} color={meta.color} />
        </View>
        <Text style={styles.centerTitle}>{name}</Text>
        <Text style={styles.centerText}>
          Anteprima non disponibile per questo formato.
        </Text>
        {Platform.OS !== "web" && (
          <TouchableOpacity style={styles.openBtn} onPress={onShare}>
            <Feather name="external-link" size={16} color={colors.primaryText} />
            <Text style={styles.openBtnText}>Apri con un’altra app</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-back-viewer"
          style={styles.iconBtn}
          onPress={() => router.back()}
        >
          <Feather name="chevron-left" size={26} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {name}
          </Text>
          <Text style={[styles.headerBadge, { color: meta.color }]}>
            {meta.label}
          </Text>
        </View>
        <TouchableOpacity
          testID="btn-share-viewer"
          style={styles.iconBtn}
          onPress={onShare}
        >
          <Feather name="share-2" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <View
        testID="screen-viewer"
        style={[styles.body, { paddingBottom: insets.bottom }]}
      >
        {renderContent()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { padding: spacing.xs },
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: spacing.sm },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    maxWidth: "100%",
  },
  headerBadge: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 1,
  },
  body: { flex: 1, backgroundColor: colors.appBg },
  image: { flex: 1, width: "100%", backgroundColor: colors.appBg },
  textScroll: { padding: spacing.lg },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.elevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    marginBottom: spacing.md,
    alignSelf: "flex-start",
  },
  bannerText: { fontSize: 12, color: colors.textSecondary, fontWeight: "600" },
  bodyText: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textPrimary,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  centerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
  },
  centerText: { fontSize: 14, color: colors.textSecondary, textAlign: "center" },
  errorText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  bigIcon: {
    width: 88,
    height: 88,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  openBtnText: { color: colors.primaryText, fontWeight: "700", fontSize: 15 },
});
