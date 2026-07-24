import { Image, StyleSheet, View } from "react-native";

export function Logo() {
  return (
    <View style={styles.container}>
      <View style={styles.outerCircle}>
        <Image
          source={require("../assets/images/eventosss.jpg")}
          style={styles.logo}
          resizeMode="cover"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  outerCircle: {
    alignItems: "center",
    justifyContent: "center",
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 7,
  },
  logo: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
});
