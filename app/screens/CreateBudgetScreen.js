import { useEffect, useState } from "react";
import { MaterialIcons } from "@expo/vector-icons";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  StyleSheet,
  Alert,
  SafeAreaView,
  Modal,
} from "react-native";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  doc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";
import { useNavigation, useRoute } from "@react-navigation/native";
import { KeyboardAvoidingView } from "react-native";

export default function CreateBudgetScreen() {
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [budgetName, setBudgetName] = useState("");
  const [isEdit, setIsEdit] = useState(false);
  const [budgetId, setBudgetId] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCategory, setNewCategory] = useState("");

  const auth = getAuth();
  const db = getFirestore();
  const navigation = useNavigation();
  const route = useRoute();

  const budgetTypeParam = route.params?.budgetType || "";
  const budgetIdParam = route.params?.budgetId || null;

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const querySnapshot = await getDocs(
        collection(db, "users", user.uid, "categories")
      );

      const categoryList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCategories(categoryList);

      if (budgetIdParam) {
        setIsEdit(true);
        setBudgetId(budgetIdParam);

        const budgetRef = doc(db, "users", user.uid, "budgets", budgetIdParam);
        const budgetSnap = await getDoc(budgetRef);

        if (budgetSnap.exists()) {
          const budgetData = budgetSnap.data();
          setBudgetName(budgetData.budgetName || "");
        }

        const categoriesSnapshot = await getDocs(
          collection(db, "users", user.uid, "budgets", budgetIdParam, "categories")
        );

        let existingBudgets = {};
        categoriesSnapshot.docs.forEach((catDoc) => {
          existingBudgets[catDoc.id] = String(catDoc.data().amount || "");
        });
        setBudgets(existingBudgets);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleAddCategory = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      if (!newCategory.trim()) {
        return Alert.alert("Error", "Category name cannot be empty");
      }

      const categoryRef = doc(
        db,
        "users",
        user.uid,
        "categories",
        newCategory.toLowerCase()
      );

      await setDoc(categoryRef, { name: newCategory });
      setNewCategory("");
      setModalVisible(false);
      fetchCategories();
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      await deleteDoc(doc(db, "users", user.uid, "categories", id));
      fetchCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  const handleSaveBudget = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return Alert.alert("Error", "You must be logged in");

      if (!budgetName.trim()) {
        return Alert.alert("Error", "Please enter a budget name");
      }

      const budgetRef = doc(
        db,
        "users",
        user.uid,
        "budgets",
        isEdit ? budgetId : budgetName
      );

      let budgetTypeToSave = budgetTypeParam;
      if (isEdit && !budgetTypeParam) {
        const existingSnap = await getDoc(budgetRef);
        if (existingSnap.exists()) {
          budgetTypeToSave = existingSnap.data().budgetType || "";
        }
      }

      await setDoc(
        budgetRef,
        {
          budgetName,
          budgetType: budgetTypeToSave,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      for (const categoryId of Object.keys(budgets)) {
        await setDoc(
          doc(
            db,
            "users",
            user.uid,
            "budgets",
            isEdit ? budgetId : budgetName,
            "categories",
            categoryId
          ),
          { amount: parseFloat(budgets[categoryId]) || 0 },
          { merge: true }
        );
      }

      Alert.alert("Success", isEdit ? "Budget updated!" : "Budget saved!");
      navigation.navigate("BudgetScreen", { refresh: true });
    } catch (error) {
      console.error("Error saving budget:", error);
      Alert.alert("Error", "Could not save budget");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffffff" }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#E8F1FC" }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={10}
        >
          <ScrollView
            contentContainerStyle={{
              padding: 20,
              paddingTop: 30,
              paddingBottom: 60,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Top Bar */}
            <View style={styles.topBar}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <MaterialIcons name="arrow-back" size={28} color="#00aaFF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.title}>
              {isEdit ? "Edit Budget" : "Set Your Budget"}
            </Text>

           <TouchableOpacity
  style={styles.budgetTypeBox}
  onPress={() => navigation.navigate("BudgetType", { from: "CreateBudgetScreen" })}
>
  <Text style={styles.subtitle}>
    {budgetTypeParam
      ? `Budget Type: ${budgetTypeParam}`
      : "Budget Type"}
  </Text>
</TouchableOpacity>


            <TextInput
              style={styles.budgetNameInput}
              placeholder="Enter Budget Name"
              value={budgetName}
              editable={!isEdit}
              onChangeText={setBudgetName}
            />

            {/* Add Category Button */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "flex-end",
                marginBottom: 20,
              }}
            >
              <TouchableOpacity onPress={() => setModalVisible(true)}>
                <MaterialIcons name="add" size={28} color="#00aaFF" />
              </TouchableOpacity>
            </View>

            {/* Categories List */}
            {categories.map((item) => (
              <View key={item.id} style={styles.categoryRow}>
                <Text style={styles.categoryName}>{item.name}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Amount"
                  keyboardType="numeric"
                  value={budgets[item.id] || ""}
                  onChangeText={(value) => {
                    if ((value.match(/\./g) || []).length > 1) {
                      Alert.alert(
                        "Invalid Input",
                        "Please enter value with one decimal point."
                      );
                      return;
                    }
                    if (/^\d*\.?\d*$/.test(value)) {
                      setBudgets((prev) => ({ ...prev, [item.id]: value }));
                    } else if (value !== "") {
                      Alert.alert("Invalid Input", "Please enter a positive number");
                    }
                  }}
                />
                <TouchableOpacity onPress={() => handleDeleteCategory(item.id)}>
                  <MaterialIcons name="delete" size={24} color="red" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={handleSaveBudget}>
        <Text style={styles.saveButtonText}>
          {isEdit ? "Update Budget" : "Save Budget"}
        </Text>
      </TouchableOpacity>

      {/* Modal for Adding Category */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Category</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Category Name"
              value={newCategory}
              onChangeText={setNewCategory}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleAddCategory}
              >
                <Text style={{ color: "#fff" }}>Add</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "gray" }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: "#fff" }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#00aaff",
    textAlign: "center",
  },
  budgetTypeBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    marginBottom: 20,
  },
  subtitle: { fontSize: 16, color: "#506672ff" },
  budgetNameInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 20,
    height: 45,
  },
  categoryRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 10,
  backgroundColor: "#fff",
  padding: 10,
  borderRadius: 8,
},
  categoryName: { fontSize: 16, fontWeight: "500" },
input: {
  borderWidth: 1,
  borderColor: "#ccc",
  paddingHorizontal: 10,
  borderRadius: 8,
  width: 120,             // fixed width for consistent alignment
  height: 40,             // consistent height
  textAlign: "center",    // center align text
  backgroundColor: "#fff",
  marginHorizontal: 10,   // spacing between category name and delete icon
},
  saveButton: {
    backgroundColor: "#00aaff",
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },
  saveButtonText: { color: "#fff", fontWeight: "bold" },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 15,
    height: 45,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalButton: {
    flex: 1,
    backgroundColor: "#00aaff",
    padding: 12,
    alignItems: "center",
    marginHorizontal: 5,
    borderRadius: 8,
  },
});
