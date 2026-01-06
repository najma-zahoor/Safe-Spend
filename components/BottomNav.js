import { View, TouchableOpacity, StyleSheet,Platform } from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
export default function BottomNav() {
  const navigation = useNavigation();
  const route = useRoute();
  const currentScreen = route.name;
  const getIconColor = (screenName) => {
    return currentScreen === screenName ? "#00aaff" : "#888";
  };
  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity onPress={() => navigation.navigate("HomeScreen")}>
        <FontAwesome name="home" size={28} color={getIconColor("HomeScreen")} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("IncomeScreen")}>
        <FontAwesome name="money" size={28} color={getIconColor("IncomeScreen")} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("BudgetScreen")}>
        <FontAwesome name="credit-card" size={28} color={getIconColor("BudgetScreen")} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("SavingScreen")}>
        <FontAwesome name="dollar" size={28} color={getIconColor("SavingScreen")} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("InsightScreen")}>
        <FontAwesome name="lightbulb-o" size={28} color={getIconColor("InsightScreen")} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("VisualScreen")}>
        <FontAwesome name="bar-chart" size={28} color={getIconColor("VisualScreen")} />
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
   bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    width: "100%", 
    position: "absolute",
    bottom: 0,
    backgroundColor: "#fff",
    height: 60, 
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingVertical: 10, 
  },
});
