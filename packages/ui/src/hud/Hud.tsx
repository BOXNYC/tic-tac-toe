import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { GameApi } from "../useGame";
import { StatusBar } from "./StatusBar";
import { SettingsButton } from "./SettingsButton";
import { SettingsModal } from "./SettingsModal";
import { ResetButton } from "./ResetButton";

/** Chrome overlaid on the Canvas; touches pass through to the board. */
export function Hud(props: GameApi) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <View style={[StyleSheet.absoluteFill, styles.passthrough]}>
      <View style={[styles.top, styles.passthrough]}>
        <StatusBar state={props.state} human={props.human} thinking={props.thinking} />
      </View>
      <View style={styles.settings}>
        <SettingsButton onPress={() => setSettingsOpen(true)} />
      </View>
      <View style={[styles.bottom, styles.passthrough]}>
        <ResetButton
          disabled={props.board.every((cell) => cell === null)}
          onReset={props.reset}
        />
      </View>
      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        difficultyId={props.difficultyId}
        setDifficultyId={props.setDifficultyId}
        computer={props.computer}
        setComputer={props.setComputer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // style.pointerEvents replaces the deprecated pointerEvents prop;
  // box-none lets touches pass through to the canvas between HUD controls.
  passthrough: {
    pointerEvents: "box-none",
  },
  top: {
    left: 0,
    position: "absolute",
    right: 0,
    top: 64,
  },
  settings: {
    position: "absolute",
    right: 16,
    top: 56,
  },
  bottom: {
    bottom: 48,
    gap: 12,
    left: 0,
    position: "absolute",
    right: 0,
  },
});
