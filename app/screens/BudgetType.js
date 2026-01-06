import { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { auth, db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";

export default function BudgetType() {
  const navigation = useNavigation();
  const route = useRoute();

  const budgetName = route.params?.budgetName || "Unnamed Budget";

  const [selectedType, setSelectedType] = useState(null);

  const budgetTypes = [
    { id: "1", name: "Monthly", icon: "calendar" },
    { id: "2", name: "Weekly", icon: "calendar" },
    { id: "3", name: "Daily", icon: "clock" },
    { id: "4", name: "Custom", icon: "edit" },
  ];

  const saveBudgetType = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "You must be logged in to save a budget.");
        return;
      }

      const selectedTypeName = budgetTypes.find((b) => b.id === selectedType)?.name || "";

      await addDoc(collection(db, "users", user.uid, "budgets"), {
        budgetName: budgetName,
        budgetType: selectedTypeName,
        createdAt: new Date()
      });

      Alert.alert("Success", "Budget type saved successfully!");

      navigation.navigate("CreateBudgetScreen", {
        budgetName: budgetName,
        budgetType: selectedTypeName
      });
    } catch (error) {
      console.error("Error saving budget:", error);
      Alert.alert("Error", "Failed to save budget.");
    }
  };

  const renderBudgetType = ({ item }) => {
    const isSelected = selectedType === item.id;
    return (
      <TouchableOpacity
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => setSelectedType(item.id)}
      >
        <Feather
          name={item.icon}
          size={28}
          color={isSelected ? "#fff" : "#00aaff"}
        />
        <Text style={[styles.cardText, isSelected && { color: "#fff" }]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#00aaFF" />
        </TouchableOpacity>
      </View>
      <Text style={styles.headerTitle}>Select Budget Type</Text>

      {/* List */}
      <FlatList
        data={budgetTypes}
        renderItem={renderBudgetType}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={{ paddingVertical: 20 }}
      />

      {/* Continue Button */}
      <TouchableOpacity
        style={[styles.button, !selectedType && { backgroundColor: "#ccc" }]}
        disabled={!selectedType}
        onPress={saveBudgetType}
      >
        <Text style={styles.buttonText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffffff", paddingTop: 40 },
topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  headerTitle: { fontSize: 20, textAlign: "center", fontWeight: "bold", color: "#00aaff" },
  row: { justifyContent: "space-between", marginBottom: 20 },
  card: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    padding: 20,
    alignItems: "center",
    borderRadius: 12,
    marginHorizontal: 5,
  },
  selectedCard: {
    backgroundColor: "#00aaff",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  cardText: { marginTop: 10, fontSize: 16, fontWeight: "500", color: "#333" },
  button: {
    backgroundColor: "#00aaff",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: "auto",
    marginBottom: 20,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});