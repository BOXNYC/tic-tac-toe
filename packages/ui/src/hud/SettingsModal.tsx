import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import type { DifficultyId, Player } from "@ttt/engine";
import { DifficultyPicker } from "./DifficultyPicker";
import { SideToggle } from "./SideToggle";

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  difficultyId: DifficultyId;
  setDifficultyId: (d: DifficultyId) => void;
  computer: Player;
  setComputer: (p: Player) => void;
}

export function SettingsModal({
  visible,
  onClose,
  difficultyId,
  setDifficultyId,
  computer,
  setComputer,
}: SettingsModalProps) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <Pressable onPress={onClose} style={styles.backdrop}>
        {/* Stop backdrop press from closing when tapping inside the card. */}
        <Pressable onPress={() => {}} style={styles.card}>
          <Text style={styles.title}>Game options</Text>
          <View style={styles.section}>
            <Text style={styles.caption}>Difficulty</Text>
            <DifficultyPicker difficultyId={difficultyId} setDifficultyId={setDifficultyId} />
          </View>
          <View style={styles.section}>
            <SideToggle computer={computer} setComputer={setComputer} />
          </View>
          <Pressable onPress={onClose} style={styles.done}>
            <Text style={styles.doneLabel}>Done</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(5, 8, 14, 0.7)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#141a28",
    borderColor: "rgba(94, 200, 248, 0.25)",
    borderRadius: 20,
    borderWidth: 1,
    gap: 20,
    maxWidth: 480,
    padding: 24,
    width: "100%",
  },
  title: {
    color: "#f2f5fa",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  section: {
    gap: 8,
  },
  caption: {
    color: "#aab4c4",
    fontSize: 14,
    textAlign: "center",
  },
  done: {
    alignSelf: "center",
    backgroundColor: "#5ec8f8",
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  doneLabel: {
    color: "#0f1420",
    fontSize: 16,
    fontWeight: "700",
  },
});
