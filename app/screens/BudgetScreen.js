import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView,Platform, Alert } from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import BottomNav from "../../components/BottomNav";

export default function BudgetScreen() {
  const navigation = useNavigation();
  const [budgets, setBudgets] = useState([]);

  // Fetch budgets + categories
  const fetchBudgets = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      let allBudgets = [];

      const budgetsSnapshot = await getDocs(
        collection(db, "users", user.uid, "budgets")
      );

      for (const budgetDoc of budgetsSnapshot.docs) {
        const budgetData = budgetDoc.data();

        const categoriesSnapshot = await getDocs(
          collection(db, "users", user.uid, "budgets", budgetDoc.id, "categories")
        );

        const budgetCategories = categoriesSnapshot.docs.map((catDoc) => ({
          id: catDoc.id,
          ...catDoc.data(),
        }));

        allBudgets.push({
          id: budgetDoc.id,
          budgetName: budgetData.budgetName || "Unnamed",
          budgetType: budgetData.budgetType || "N/A",
          categories: budgetCategories,
        });
      }

      setBudgets(allBudgets);
    } catch (error) {
      console.error("Error fetching budgets:", error);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  // Delete budget + its categories
  const handleDeleteBudget = async (budgetId) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      Alert.alert(
        "Delete Budget",
        "Are you sure you want to delete this budget and all its categories?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              // Delete all categories first
              const categoriesSnapshot = await getDocs(
                collection(db, "users", user.uid, "budgets", budgetId, "budgetcategories")
              );

              for (const catDoc of categoriesSnapshot.docs) {
                await deleteDoc(
                  doc(db, "users", user.uid, "budgets", budgetId, "budgetcategories", catDoc.id)
                );
              }

              // Delete budget itself
              await deleteDoc(doc(db, "users", user.uid, "budgets", budgetId));

              fetchBudgets();
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error deleting budget:", error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.headerContent}>
          <Text style={styles.screenTitle}>Budget</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Create Budget */}
        <View style={styles.actionCardContainer}>
          <TouchableOpacity
            style={[styles.actionCard, styles.primaryCard]}
            onPress={() => navigation.navigate("CreateBudgetScreen")}
          >
            <FontAwesome name="plus-circle" size={24} color="white" />
            <Text style={styles.actionCardText}>Create New Budget</Text>
          </TouchableOpacity>
        </View>

        {/* Budget Types */}
        <View style={styles.actionCardContainer}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate("BudgetType")}
          >
            <FontAwesome name="list-alt" size={20} color="#00aaff" />
            <Text style={[styles.actionCardText, { color: "#00aaff" }]}>
              Budget Types
            </Text>
          </TouchableOpacity>
        </View>

        {/* Display Budgets with Categories */}
        <View style={{ marginTop: 15 }}>
          {budgets.length > 0 ? (
            budgets.map((budget) => (
              <View key={budget.id} style={styles.budgetBlock}>
                {/* Budget Header with Edit + Delete */}
                <View style={styles.budgetHeader}>
                  <View>
                    <Text style={styles.budgetName}>{budget.budgetName}</Text>
                    <Text style={styles.budgetType}>{budget.budgetType}</Text>
                  </View>
                  <View style={{ flexDirection: "row" }}>
                    {/* Edit Button -> goes to CreateBudgetScreen with existing data */}
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate("CreateBudgetScreen", { budgetsSnapshot:budgets, budgetId: budget.id })
                      }
                      style={styles.editBtn}
                    >
                      <FontAwesome name="edit" size={20} color="white" />
                    </TouchableOpacity>

                    {/* Delete Button */}
                    <TouchableOpacity
                      onPress={() => handleDeleteBudget(budget.id)}
                      style={styles.deleteBtn}
                    >
                      <FontAwesome name="trash" size={20} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Categories under this budget */}
                {budget.categories.length > 0 ? (
                  budget.categories.map((cat) => (
                    <View key={cat.id} style={styles.categoryCard}>
                      <Text style={styles.categoryText}>
                        {cat.id} – {cat.amount || 0}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={{ marginLeft: 10, color: "gray" }}>
                    No categories found
                  </Text>
                )}
              </View>
            ))
          ) : (
            <Text style={{ textAlign: "center", marginTop: 10, color: "gray" }}>
              No budgets found
            </Text>
          )}
        </View>
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#EAF2FF" },
 topBar: {
    backgroundColor: '#00aaff',
    padding: 16,
    // paddingTop: Platform.OS === 'android' ? 40 : 60,
    elevation: 4,
    color: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  headerContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  screenTitle: {
    marginTop: 10,
    color: "#ffffffff",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    flex: 1,
    letterSpacing: 1,
  },
  scrollContent: { padding: 20, paddingBottom: 100 },
  actionCardContainer: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  actionCard: {
    flex: 1,
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#00aaff",
  },
  primaryCard: { backgroundColor: "#00aaff", borderWidth: 0 },
  actionCardText: { fontWeight: "600", marginLeft: 10, color: "white" },
  budgetBlock: { marginBottom: 20, padding: 10, borderRadius: 10, backgroundColor: "#f9f9f9" },
  budgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  budgetName: { fontSize: 18, fontWeight: "bold", color: "#00aaff" },
  budgetType: { fontSize: 14, color: "gray" },
  categoryCard: { padding: 8, borderRadius: 6, backgroundColor: "#f2f2f2", marginVertical: 4 },
  categoryText: { fontSize: 15, fontWeight: "500", color: "#333" },
  editBtn: {
    backgroundColor: "#00aaff",
    padding: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  deleteBtn: {
    backgroundColor: "red",
    padding: 6,
    borderRadius: 6,
  },
});