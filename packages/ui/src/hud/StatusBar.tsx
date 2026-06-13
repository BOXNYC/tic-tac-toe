import type { GameState, Player } from "@ttt/engine";
import { StyleSheet, Text, View } from "react-native";
import { playerLabel } from "./playerLabel";

interface StatusBarProps {
  state: GameState;
  human: Player;
  thinking: boolean;
}

export function StatusBar({ state, human, thinking }: StatusBarProps) {
  let text: string;
  if (state.status === "win") {
    text = state.winner === human ? "YOU WIN! 🎉" : "COMPUTER WINS";
  } else if (state.status === "draw") {
    text = "IT'S A DRAW!";
  } else {
    text = thinking ? "THINKING…" : `YOUR TURN (${playerLabel(human)})`;
  }

  return (
    <View style={styles.pill}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "center",
    backgroundColor: "rgba(15, 20, 32, 0.85)",
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  text: {
    color: "#f2f5fa",
    fontSize: 18,
    fontWeight: "600",
    textTransform: "capitalize",
  },
});
