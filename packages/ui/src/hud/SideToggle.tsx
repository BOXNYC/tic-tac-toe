import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Player } from "@ttt/engine";
import { playerLabel } from "./playerLabel";

interface SideToggleProps {
  computer: Player;
  setComputer: (p: Player) => void;
}

export function SideToggle({ computer, setComputer }: SideToggleProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.caption}>Computer plays</Text>
      {(["X", "O"] as const).map((p) => {
        const active = computer === p;
        return (
          <Pressable
            key={p}
            onPress={() => setComputer(p)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{playerLabel(p)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  caption: {
    color: "#aab4c4",
    fontSize: 14,
  },
  chip: {
    backgroundColor: "rgba(15, 20, 32, 0.85)",
    borderColor: "transparent",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActive: {
    borderColor: "#f8775e",
  },
  label: {
    color: "#aab4c4",
    fontSize: 16,
    fontWeight: "700",
  },
  labelActive: {
    color: "#f2f5fa",
  },
});
