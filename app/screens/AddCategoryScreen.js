import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  StatusBar,
} from "react-native";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  where,
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import { FontAwesome } from "@expo/vector-icons";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

export default function AddCategoryScreen() {
  const [budgetName, setBudgetName] = useState("");
  const [category, setCategory] = useState("");
  const [budgets, setBudgets] = useState([]);
  const navigation = useNavigation();

  // 🔹 Fetch budgets (optionally filter by category)
  const fetchBudgets = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      let budgetsRef = collection(db, "users", user.uid, "budgets");
      let q = budgetsRef;

      // If category is entered, filter
      if (category.trim()) {
        q = query(budgetsRef, where("category", "==", category));
      }

      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setBudgets(list);
    } catch (error) {
      console.error("Error fetching budgets: ", error);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [category]); // 🔹 refetch when category changes

  const addBudget = async () => {
    if (!budgetName.trim()) {
      Alert.alert("Please enter a budget name");
      return;
    }

    if (!category.trim()) {
      Alert.alert("Please enter a category");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) return;

      await addDoc(collection(db, "users", user.uid, "budgets"), {
        budgetName,
        category,
        createdAt: serverTimestamp(),
      });

      setBudgetName("");
      setCategory(""); // reset category field after adding a budget
      fetchBudgets();
    } catch (error) {
      console.error("Error adding budget: ", error);
    }
  };

  const deleteBudget = async (id) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      await deleteDoc(doc(db, "users", user.uid, "budgets", id));
      fetchBudgets();
    } catch (error) {
      console.error("Error deleting budget: ", error);
    }
  };

  if (!auth.currentUser) {
    return (
      <View style={styles.container}>
        <Text style={styles.info}>Please log in to manage budgets.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#00aaff" barStyle="light-content" />
      
      {/* Title Bar */}
      <View style={styles.titleBar}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Add Budget Category</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <View style={styles.content}>
        <TextInput
          style={styles.input}
          placeholder="Enter budget name"
          value={budgetName}
          onChangeText={setBudgetName}
        />

        <TextInput
          style={styles.input}
          placeholder="Enter category"
          value={category}
          onChangeText={setCategory}
        />

        <TouchableOpacity style={styles.addButton} onPress={addBudget}>
          <Text style={styles.addButtonText}>Add Budget</Text>
        </TouchableOpacity>

        {budgets.length === 0 && (
          <Text style={styles.info}>No budgets found.</Text>
        )}

        {budgets.length > 0 && (
          <FlatList
            data={budgets}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.budgetItem}>
                <View>
                  <Text style={styles.budgetText}>{item.budgetName}</Text>
                  <Text style={styles.categoryText}>
                    Category: {item.category}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => deleteBudget(item.id)}>
                  <FontAwesome name="trash" size={20} color="red" />
                </TouchableOpacity>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAF2FF",
  },
  titleBar: {
    backgroundColor: '#00aaff',
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  screenTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  input: { 
    borderWidth: 1, 
    borderColor: "#ccc", 
    padding: 10, 
    marginBottom: 10,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  addButton: {
    backgroundColor: "#00aaff",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  addButtonText: { 
    color: "#fff", 
    fontWeight: "bold",
    fontSize: 16,
  },
  budgetItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    backgroundColor: "#fff",
    borderRadius: 8,
    marginBottom: 10,
  },
  budgetText: { 
    fontSize: 16,
    fontWeight: "bold",
  },
  categoryText: { 
    fontSize: 14, 
    color: "gray" 
  },
  info: { 
    textAlign: "center", 
    marginTop: 20, 
    color: "gray" 
  },
});