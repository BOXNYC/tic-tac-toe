import { Pressable, StyleSheet, Text, View } from "react-native";
import { DIFFICULTIES } from "@ttt/engine";
import type { DifficultyId } from "@ttt/engine";

interface DifficultyPickerProps {
  difficultyId: DifficultyId;
  setDifficultyId: (d: DifficultyId) => void;
}

export function DifficultyPicker({ difficultyId, setDifficultyId }: DifficultyPickerProps) {
  return (
    <View style={styles.row}>
      {DIFFICULTIES.map((d) => {
        const active = d.id === difficultyId;
        const slipPct = Math.round(d.slip * 100);
        return (
          <Pressable
            key={d.id}
            onPress={() => setDifficultyId(d.id)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{d.label}</Text>
            <Text style={styles.slip}>
              {slipPct === 0 ? "perfect play" : `${slipPct}% slips`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  chip: {
    alignItems: "center",
    backgroundColor: "rgba(15, 20, 32, 0.85)",
    borderColor: "transparent",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    borderColor: "#5ec8f8",
  },
  label: {
    color: "#aab4c4",
    fontSize: 14,
    fontWeight: "600",
  },
  labelActive: {
    color: "#f2f5fa",
  },
  slip: {
    color: "#6b7689",
    fontSize: 11,
  },
});
