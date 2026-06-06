import { Feather } from "@expo/vector-icons";
import { View, StyleSheet } from "react-native";

import { FileCategory, fileTypes, radius } from "@/src/theme";

type Props = {
  category: FileCategory;
  size?: number;
};

export default function FileIcon({ category, size = 48 }: Props) {
  const meta = fileTypes[category] ?? fileTypes.altro;
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: meta.bg,
        },
      ]}
    >
      <Feather name={meta.icon} size={size * 0.46} color={meta.color} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
  },
});
