import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  StatusBar,
  ScrollView
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";
import {
  collection,
  addDoc,
  setDoc,
  doc,
  deleteDoc,
  onSnapshot,
  Timestamp, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebaseConfig";
import { auth } from "../firebaseConfig";
import Icon from 'react-native-vector-icons/MaterialIcons';
import BottomNav from "../../components/BottomNav";

export default function IncomeScreen() {
  const navigation = useNavigation();

  const [selectedCategory, setSelectedCategory] = useState("Salary");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    const unsubscribe = onSnapshot(
      collection(db, "users", userId, "categories"),
      (snapshot) => {
        const fetchedCategories = [];
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!fetchedCategories.some((cat) => cat.name === data.name)) {
            fetchedCategories.push(data);
          }
        });
        setCategories(fetchedCategories);
      }
    );
    return unsubscribe;
  }, [currentUser]);

  const handleAddIncome = async () => {
    if (!currentUser) {
      Alert.alert("Error", "Please sign in to add income");
      return;
    }

    const userId = currentUser.uid;

    if (!amount || isNaN(parseFloat(amount))) {
      Alert.alert("Validation Error", "Please enter a valid amount");
      return;
    }

    const newIncome = {
      category: selectedCategory,
      amount: parseFloat(amount),
      note,
      date: Timestamp.fromDate(date),
      createdAt: serverTimestamp(),
      userEmail: currentUser.email || null,
      userPhone: currentUser.phoneNumber || null,
    };

    try {
      await addDoc(collection(db, "users", userId, "incomes"), newIncome);
      Alert.alert("Success", "Income added successfully!");
      setAmount("");
      setNote("");
      setDate(new Date());
      setSelectedCategory("Salary");
    } catch (error) {
      console.error("Error adding income: ", error);
      Alert.alert("Error", "Failed to add income. Please try again.");
    }
  };

  const generateRandomColor = () => {
    const colors = ["#4CAF50", "#2196F3", "#FF9800", "#9C27B0", "#F44336", "#607D8B"];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const handleAddCategory = async () => {
  const trimmedName = newCategoryName.trim();

  if (!trimmedName) {
    Alert.alert("Error", "Please enter a category name");
    return;
  }

  // Only allow letters and spaces
  const lettersOnly = /^[A-Za-z\s]+$/;
  if (!lettersOnly.test(trimmedName)) {
    Alert.alert("Error", "Category name can only contain letters and spaces");
    return;
  }

  // Check if category already exists
  const exists = categories.find(
    (cat) => cat.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (exists) {
    Alert.alert("Error", "This category already exists");
    return;
  }

  const userId = currentUser.uid;
  const newCategory = { name: trimmedName, color: generateRandomColor() };

  try {
    await setDoc(doc(db, "users", userId, "categories", trimmedName), newCategory);
    setNewCategoryName("");
    Alert.alert("Success", "Category added successfully!");
  } catch (error) {
    console.error("Error adding category:", error);
    Alert.alert("Error", "Failed to add category");
  }
};


  const deleteCategory = async (categoryName) => {
    if (!currentUser) return;
    const userId = currentUser.uid;

    Alert.alert(
      "Confirm Delete",
     `Are you sure you want to delete "${categoryName}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "users", userId, "categories", categoryName));
              if (selectedCategory === categoryName) {
                setSelectedCategory("Salary");
              }
            } catch (error) {
              console.error("Error deleting category:", error);
              Alert.alert("Error", "Failed to delete category");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <StatusBar backgroundColor="#00aaff" barStyle="light-content" />

        <View style={styles.titleBar}>
          <Text style={styles.screenTitle}>Income</Text>
        </View>

        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Income Source</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedCategory}
                  onValueChange={(itemValue) => setSelectedCategory(itemValue)}
                  style={styles.picker}
                  dropdownIconColor="#00aaff"
                >
                  {categories.map((category) => (
                    <Picker.Item
                      key={category.name}
                      label={category.name}
                      value={category.name}
                      color={category.color}
                    />
                  ))}
                </Picker>
              </View>

              <TouchableOpacity
                onPress={() => setShowAddCategoryModal(true)}
                style={styles.addCategoryButton}
              >
                <Icon name="add-circle" size={20} color="#00aaff" />
                <Text style={styles.addCategoryText}>Add Income Source</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Amount</Text>
              <View style={styles.amountContainer}>
                <Text style={styles.currencySymbol}>Rs</Text>
                <TextInput
                  style={styles.amountInput}
                  keyboardType="numeric"
                  placeholder="0"
                  value={amount}
                  onChangeText={setAmount}
                  placeholderTextColor="#999"
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Note (Optional)</Text>
              <TextInput
                style={[styles.input, styles.noteInput]}
                placeholder="Add a description..."
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Date</Text>
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                style={styles.dateButton}
              >
                <Icon name="calendar-today" size={20} color="#666" />
                <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
              </TouchableOpacity>
            </View>

           {showDatePicker && (
  <DateTimePicker
    value={date}
    mode="date"
    display="default"
    maximumDate={new Date()} 
    onChange={(event, selectedDate) => {
      setShowDatePicker(false);
      if (selectedDate) {
        const today = new Date();
        // Remove time from comparison
        const selected = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        if (selected > current) {
          Alert.alert("Invalid Date", "You cannot select a future date.");
          return;
        }

        setDate(selectedDate);
      }
    }}
  />
)}


            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleAddIncome}
                activeOpacity={0.8}
              >
                <Icon name="attach-money" size={20} color="white" />
                <Text style={styles.primaryButtonText}>Add Income</Text>
              </TouchableOpacity>

              <View style={styles.rowButtons}>
                <TouchableOpacity
                  style={[styles.secondaryButton, styles.halfButton]}
                  onPress={() => navigation.navigate("IncomeList")}
                  activeOpacity={0.8}
                >
                  <Icon name="list" size={16} color="#00aaff" />
                  <Text style={styles.secondaryButtonText}>History</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryButton, styles.halfButton]}
                  onPress={() => navigation.navigate("ExpenseScreen")}
                  activeOpacity={0.8}
                >
                  <Icon name="swap-horiz" size={16} color="#00aaff" />
                  <Text style={styles.secondaryButtonText}>Expenses</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>

        {/* Modal for Add/Delete Income Sources */}
        <Modal visible={showAddCategoryModal} transparent animationType="slide">
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Manage Income Sources</Text>
                <TouchableOpacity
                  onPress={() => setShowAddCategoryModal(false)}
                  style={styles.closeButton}
                >
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.addCategoryContainer}>
                <TextInput
                  style={[styles.input, styles.flexInput]}
                  placeholder="Enter new income source"
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                  placeholderTextColor="#999"
                />
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={handleAddCategory}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.categoriesList}>
                <Text style={styles.categoriesTitle}>Your Income Sources:</Text>
                <ScrollView style={{ maxHeight: 150 }}>
                  {categories.map((cat) => (
                    <View key={cat.name} style={styles.categoryItem}>
                      <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                      <Text style={styles.categoryName}>{cat.name}</Text>
                      <TouchableOpacity
                        onPress={() => deleteCategory(cat.name)}
                        style={styles.deleteButton}
                      >
                        <Icon name="delete" size={20} color="#ff4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              </View>

              <TouchableOpacity
                style={styles.closeModalButton}
                onPress={() => setShowAddCategoryModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.closeModalText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAF2FF",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 20,
    paddingBottom: 100,
  },
  titleBar: {
    backgroundColor: "#00aaff",
    padding: 16,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  screenTitle: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
  },
  section: {
    marginBottom: 16,
    backgroundColor: "#eaeef5ff",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    backgroundColor: "white",
    marginBottom: 12,
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  addCategoryButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#00aaff",
    borderStyle: "dashed",
  },
  addCategoryText: {
    color: "#00aaff",
    fontSize: 14,
    marginLeft: 8,
    fontWeight: "500",
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    backgroundColor: "white",
    paddingHorizontal: 14,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#00aaff",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    height: 50,
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    backgroundColor: "white",
    padding: 14,
    fontSize: 16,
    color: "#333",
  },
  flexInput: {
    flex: 1,
  },
  noteInput: {
    minHeight: 50,
    textAlignVertical: "top",
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  dateText: {
    fontSize: 16,
    marginLeft: 12,
    color: "#333",
    fontWeight: "500",
  },
  actionButtons: {
    marginTop: 20,
  },
  rowButtons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00aaff",
    padding: 16,
    borderRadius: 8,
    marginBottom: 6,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#00aaff",
    marginBottom: 1,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  secondaryButtonText: {
    color: "#00aaff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    width: "90%",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 4,
  },
  addCategoryContainer: {
    flexDirection: "row",
    marginBottom: 20,
    gap: 10,
  },
  addButton: {
    backgroundColor: "#00aaff",
    padding: 14,
    borderRadius: 8,
    minWidth: 70,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  addButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 14,
  },
  categoriesList: {
    maxHeight: 200,
    marginBottom: 20,
  },
  categoriesTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    color: "#333",
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  colorDot: {
    width: 12,
    height: 10,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  deleteButton: {
    padding: 4,
  },
  closeModalButton: {
    backgroundColor: "#f0f0f0",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    elevation: 1,
  },
  closeModalText: {
    color: "#666",
    fontWeight: "600",
    fontSize: 14,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 20,
    height: 80,
    paddingBottom: Platform.OS === 'android' ? 20 : 0,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    minWidth: 60,
  },
  navText: {
    fontSize: 12,
    marginTop: 1,
    fontWeight: '800',
  },
});