import { Feather } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";

import { colors, spacing, radius } from "@/src/theme";

function fmtTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function AudioPlayerView({ uri }: { uri: string }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const playing = status?.playing ?? false;
  const current = status?.currentTime ?? 0;
  const duration = status?.duration ?? 0;
  const progress = duration > 0 ? Math.min(current / duration, 1) : 0;

  return (
    <View style={styles.audioWrap} testID="audio-player">
      <View style={styles.audioDisc}>
        <Feather name="music" size={40} color={colors.primary} />
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.timeText}>
        {fmtTime(current)} / {fmtTime(duration)}
      </Text>
      <TouchableOpacity
        testID="audio-play-btn"
        style={styles.playBtn}
        onPress={() => (playing ? player.pause() : player.play())}
        activeOpacity={0.8}
      >
        <Feather
          name={playing ? "pause" : "play"}
          size={26}
          color={colors.primaryText}
        />
      </TouchableOpacity>
    </View>
  );
}

export function VideoPlayerView({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (p) => {
    p.loop = false;
  });
  return (
    <View style={styles.videoWrap} testID="video-player">
      <VideoView
        player={player}
        style={styles.video}
        allowsFullscreen
        nativeControls
      />
    </View>
  );
}

const styles = StyleSheet.create({
  audioWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.lg,
  },
  audioDisc: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.elevated,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    width: "80%",
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: "hidden",
  },
  progressFill: { height: 4, backgroundColor: colors.primary },
  timeText: { fontSize: 13, color: colors.textSecondary },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  videoWrap: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  video: { width: "100%", height: 280, borderRadius: radius.md },
});
