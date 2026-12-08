import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../theme";

export default function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  multiline,
}) {
  return (
    <View style={s.wrap}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, multiline && s.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#98a5a5"
        keyboardType={keyboardType || "default"}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        autoCapitalize={
          keyboardType === "email-address" || secureTextEntry
            ? "none"
            : "sentences"
        }
        autoCorrect={!secureTextEntry && keyboardType !== "email-address"}
      />
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { gap: 6 },
  label: { color: "#34494f", fontWeight: "600", fontSize: 12 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: colors.ink,
    backgroundColor: colors.white,
    fontSize: 14,
  },
  multiline: { minHeight: 92, paddingTop: 12, textAlignVertical: "top" },
});
