import { Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import {
  HighlighterIcon,
  NotebookPenIcon,
  LanguagesIcon,
  Volume2Icon,
  XIcon,
} from "@/components/ui/Icon";
import { HIGHLIGHT_COLORS, HIGHLIGHT_COLOR_HEX } from "@readany/core/types";
import type { HighlightColor, ReadSettings } from "@readany/core/types";
import { useColors, ui } from "@/styles/theme";

export type PenMode = NonNullable<ReadSettings["selectionAction"]>;
export function PenModeSheet({
  visible,
  mode,
  color,
  onChange,
  onClose,
}: {
  visible: boolean;
  mode: PenMode;
  color: HighlightColor;
  onChange: (mode: PenMode, color: HighlightColor) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const options = [
    {
      mode: "menu" as const,
      label: t("reader.penMenu", "Choose an action each time"),
      Icon: HighlighterIcon,
    },
    {
      mode: "highlight" as const,
      label: t("reader.highlight", "Highlight"),
      Icon: HighlighterIcon,
    },
    { mode: "note" as const, label: t("reader.addNote", "Add note"), Icon: NotebookPenIcon },
    { mode: "translate" as const, label: t("reader.translate", "Translate"), Icon: LanguagesIcon },
    { mode: "speak" as const, label: t("reader.readAloud", "Read aloud"), Icon: Volume2Icon },
  ];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" }}>
        <Pressable
          style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
          onPress={onClose}
          accessibilityLabel={t("common.close", "Close")}
        />
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 20,
            paddingBottom: insets.bottom + 20,
            maxHeight: "85%",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: ui(20), fontWeight: "600", color: colors.foreground }}>
              {t("reader.penAction", "Pen action")}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel={t("common.close", "Close")}
              style={{ padding: 10 }}
            >
              <XIcon size={22} color={colors.foreground} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.mutedForeground, fontSize: ui(14), marginBottom: 12 }}>
            {t(
              "reader.penActionHint",
              "Drag to select. Your chosen action stays active until you change it here.",
            )}
          </Text>
          <View style={{ flexDirection: "row", gap: 12, paddingVertical: 12 }}>
            {HIGHLIGHT_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                accessibilityRole="button"
                accessibilityLabel={`${t("reader.highlight", "Highlight")}: ${c}`}
                accessibilityState={{ selected: c === color }}
                onPress={() => onChange("highlight", c)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: HIGHLIGHT_COLOR_HEX[c],
                  borderWidth: c === color ? 3 : 1,
                  borderColor: c === color ? colors.foreground : colors.border,
                }}
              />
            ))}
          </View>
          <ScrollView>
            {options.map((option) => (
              <TouchableOpacity
                key={option.mode}
                onPress={() => onChange(option.mode, color)}
                accessibilityRole="radio"
                accessibilityState={{ checked: mode === option.mode }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  padding: 14,
                  borderRadius: 12,
                  marginTop: 6,
                  backgroundColor: mode === option.mode ? colors.muted : "transparent",
                }}
              >
                <option.Icon
                  size={22}
                  color={mode === option.mode ? colors.primary : colors.foreground}
                />
                <Text style={{ color: colors.foreground, fontSize: ui(16), flex: 1 }}>
                  {option.label}
                </Text>
                {mode === option.mode && <Text style={{ color: colors.primary }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
