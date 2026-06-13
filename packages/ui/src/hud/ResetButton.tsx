import { Pressable, StyleSheet, Text } from "react-native";

interface ResetButtonProps {
  onReset: () => void;
  /** Nothing to reset on an empty board. */
  disabled?: boolean;
}

export function ResetButton({ onReset, disabled = false }: ResetButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onReset}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.label}>NEW GAME</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "center",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  buttonDisabled: {
    opacity: 0.35,
  },
  label: {
    color: "#0f1420",
    fontSize: 16,
    fontWeight: "700",
  },
});
