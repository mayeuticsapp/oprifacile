import { Feather } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import FileIcon from "@/src/components/FileIcon";
import { api, FileRecord } from "@/src/api";
import { formatDate, formatSize } from "@/src/filemeta";
import { fileTypes, colors, spacing, radius } from "@/src/theme";

export default function Libreria() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.listFiles();
      setFiles(data);
    } catch {
      // keep previous list on error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const openFile = (file: FileRecord) => {
    router.push({
      pathname: "/viewer",
      params: {
        uri: file.uri,
        name: file.name,
        category: file.category,
        ext: file.ext,
      },
    });
  };

  const confirmDelete = (file: FileRecord) => {
    Alert.alert(
      "Rimuovere dalla libreria?",
      `"${file.name}" verrà rimosso dall'elenco dei file recenti.`,
      [
        { text: "Annulla", style: "cancel" },
        {
          text: "Rimuovi",
          style: "destructive",
          onPress: async () => {
            setFiles((prev) => prev.filter((f) => f.id !== file.id));
            try {
              if (!file.id.startsWith("local_")) await api.deleteFile(file.id);
            } catch {
              // ignore
            }
          },
        },
      ],
    );
  };

  const filtered = files.filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const renderItem = ({ item }: { item: FileRecord }) => {
    const meta = fileTypes[item.category] ?? fileTypes.altro;
    const sub = [meta.label, formatDate(item.opened_at), formatSize(item.size)]
      .filter(Boolean)
      .join("  ·  ");
    return (
      <TouchableOpacity
        testID={`file-item-${item.id}`}
        style={styles.item}
        activeOpacity={0.6}
        onPress={() => openFile(item)}
        onLongPress={() => confirmDelete(item)}
      >
        <FileIcon category={item.category} />
        <View style={styles.itemBody}>
          <Text style={styles.itemTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.itemSub} numberOfLines={1}>
            {sub}
          </Text>
        </View>
        <Feather name="chevron-right" size={20} color={colors.textTertiary} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        testID="screen-libreria"
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.overline}>APRI FACILE</Text>
            <Text style={styles.title}>Libreria</Text>
            <View style={styles.searchBox}>
              <Feather name="search" size={18} color={colors.textTertiary} />
              <TextInput
                testID="search-input"
                style={styles.searchInput}
                placeholder="Cerca file..."
                placeholderTextColor={colors.textTertiary}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery("")}>
                  <Feather name="x" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>
            {filtered.length > 0 && (
              <Text style={styles.sectionLabel}>RECENTI</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Feather name="folder" size={32} color={colors.textTertiary} />
              </View>
              <Text style={styles.emptyTitle}>
                {query ? "Nessun risultato" : "Nessun file ancora"}
              </Text>
              <Text style={styles.emptyText}>
                {query
                  ? "Prova con un altro nome."
                  : "Apri il tuo primo documento per vederlo qui."}
              </Text>
              {!query && (
                <TouchableOpacity
                  testID="empty-open-btn"
                  style={styles.emptyBtn}
                  onPress={() => router.push("/apri")}
                >
                  <Feather name="plus" size={18} color={colors.primaryText} />
                  <Text style={styles.emptyBtnText}>Apri un file</Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.appBg },
  listContent: { paddingBottom: spacing.xl },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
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
    marginBottom: spacing.lg,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.textTertiary,
    marginTop: spacing.lg,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemBody: { flex: 1 },
  itemTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 3,
  },
  itemSub: { fontSize: 13, color: colors.textSecondary },
  empty: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingTop: 80,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.elevated,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  emptyBtnText: { color: colors.primaryText, fontWeight: "700", fontSize: 15 },
});
