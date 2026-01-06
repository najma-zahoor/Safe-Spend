import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  StatusBar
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
  query,
  where,
  getDocs
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import { MaterialIcons } from "@expo/vector-icons";
import BottomNav from "../../components/BottomNav"; 

export default function ExpenseScreen() {
  const navigation = useNavigation();

  const [selectedCategory, setSelectedCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    
    // Fetch categories
    const unsubscribeCategories = onSnapshot(
      collection(db, "users", userId, "expenseCategories"),
      (snapshot) => {
        const fetchedCategories = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setCategories(fetchedCategories);
        if (fetchedCategories.length > 0 && !selectedCategory) {
          setSelectedCategory(fetchedCategories[0].name);
        }
      }
    );

    // Fetch expenses
    const unsubscribeExpenses = onSnapshot(
      collection(db, "users", userId, "expenses"),
      (snapshot) => {
        const fetchedExpenses = snapshot.docs.map((doc) => ({ 
          id: doc.id, 
          ...doc.data(),
          date: doc.data().date?.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
        }));
        setExpenses(fetchedExpenses);
        
        // Calculate total expenses
        const total = fetchedExpenses.reduce((sum, expense) => sum + expense.amount, 0);
        setTotalExpenses(total);
      }
    );

    return () => {
      unsubscribeCategories();
      unsubscribeExpenses();
    };
  }, [currentUser]);

  const handleAddExpense = async () => {
    if (!currentUser) {
      Alert.alert("Error", "Please sign in to add expense");
      return;
    }
    const userId = currentUser.uid;

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert("Validation Error", "Please enter a valid amount");
      return;
    }

    if (!selectedCategory) {
      Alert.alert("Validation Error", "Please select a category");
      return;
    }

    const newExpense = {
      category: selectedCategory,
      amount: parseFloat(amount),
      note,
      date: date,
      createdAt: new Date()
    };

    try {
      await addDoc(collection(db, "users", userId, "expenses"), newExpense);
      Alert.alert("Success", "Expense added successfully!");
      setAmount("");
      setNote("");
      setDate(new Date());
    } catch (error) {
      console.error("Error adding expense: ", error);
      Alert.alert("Error", "Failed to add expense. Please try again.");
    }
  };

  const generateRandomColor = () => {
    const colors = ["#FF3B30", "#FF9500", "#FFCC00", "#4CD964", "#5AC8FA", "#00aaff", "#00aaff", "#FF2D55"];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const handleAddCategory = async () => {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) {
      Alert.alert("Error", "Please enter a category name");
      return;
    }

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
      await setDoc(doc(db, "users", userId, "expenseCategories", trimmedName), newCategory);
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

    // Check if category is used in any expenses
    const expensesQuery = query(
      collection(db, "users", userId, "expenses"),
      where("category", "==", categoryName)
    );
    const expensesSnapshot = await getDocs(expensesQuery);
    
    if (!expensesSnapshot.empty) {
      Alert.alert(
        "Cannot Delete", 
        "This category is being used in existing expenses. Please delete those expenses first or change their category."
      );
      return;
    }

    Alert.alert("Confirm Delete",` Are you sure you want to delete "${categoryName}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", userId, "expenseCategories", categoryName));
            if (selectedCategory === categoryName && categories.length > 0) {
              setSelectedCategory(categories[0].name);
            }
          } catch (error) {
            console.error("Error deleting category:", error);
            Alert.alert("Error", "Failed to delete category");
          }
        },
      },
    ]);
  };

  const deleteExpense = async (expenseId) => {
    if (!currentUser) return;
    const userId = currentUser.uid;

    Alert.alert("Confirm Delete", "Are you sure you want to delete this expense?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", userId, "expenses", expenseId));
          } catch (error) {
            console.error("Error deleting expense:", error);
            Alert.alert("Error", "Failed to delete expense");
          }
        },
      },
    ]);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return `Rs${Math.round(amount).toLocaleString('en-IN')}`;
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <StatusBar backgroundColor="#00aaff" barStyle="light-content" />
      
      {/* Title Bar */}
      <View style={styles.titleBar}>
        <Text style={styles.screenTitle}>Expenses</Text>
      </View>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Category Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Expense Category</Text>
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
              <MaterialIcons name="add-circle" size={20} color="#00aaff" />
              <Text style={styles.addCategoryText}>Manage Categories</Text>
            </TouchableOpacity>
          </View>

          {/* Amount Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Amount</Text>
            <View style={styles.amountContainer}>
              <Text style={styles.currencySymbol}>Rs </Text>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                placeholder="0.00"
                value={amount}
                onChangeText={setAmount}
                placeholderTextColor="#999"
              />
            </View>
          </View>

          {/* Note Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Note (Optional)</Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="Add a description..."
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={2}
              placeholderTextColor="#999"
            />
          </View>

          {/* Date Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Date</Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.dateButton}
            >
              <MaterialIcons name="calendar-today" size={20} color="#666" />
              <Text style={styles.dateText}>{formatDate(date)}</Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setDate(selectedDate);
                }
              }}
            />
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={handleAddExpense}
              activeOpacity={0.8}
            >
              <MaterialIcons name="add" size={20} color="white" />
              <Text style={styles.primaryButtonText}>Add Expense</Text>
            </TouchableOpacity>

            {/* Two buttons in same row */}
            <View style={styles.rowButtons}>
              <TouchableOpacity
                style={[styles.secondaryButton, styles.halfButton]}
                onPress={() => navigation.navigate("ExpenseListScreen")}
                activeOpacity={0.8}
              >
                <MaterialIcons name="list" size={16} color="#00aaff" />
                <Text style={styles.secondaryButtonText}>History</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryButton, styles.halfButton]}
                onPress={() => navigation.navigate("IncomeScreen")}
                activeOpacity={0.8}
              >
                <MaterialIcons name="swap-horiz" size={16} color="#00aaff" />
                <Text style={styles.secondaryButtonText}>Income</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Total Expenses */}
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total Expenses</Text>
            <Text style={styles.totalAmount}>{formatCurrency(totalExpenses)}</Text>
          </View>

          {/* Recent Expenses */}
          <Text style={styles.sectionTitle}>Recent Expenses</Text>
          
          {expenses.length > 0 ? (
            <FlatList
              data={expenses.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={styles.expenseCard}>
                  <View style={styles.expenseHeader}>
                    <View style={styles.expenseInfo}>
                      <View style={[styles.categoryColor, { backgroundColor: categories.find(cat => cat.name === item.category)?.color || '#00aaff' }]} />
                      <Text style={styles.expenseCategory}>{item.category}</Text>
                    </View>
                    <TouchableOpacity 
                      onPress={() => deleteExpense(item.id)}
                      style={styles.deleteButton}
                    >
                      <MaterialIcons name="delete" size={18} color="#ff4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.expenseAmount}> Rs {item.amount.toFixed(2)}</Text>
                  {item.note ? <Text style={styles.expenseNote}>{item.note}</Text> : null}
                  <Text style={styles.expenseDate}>{formatDate(item.date)}</Text>
                </View>
              )}
            />
          ) : (
            <View style={styles.noDataContainer}>
              <MaterialIcons name="receipt" size={50} color="#E5E5EA" />
              <Text style={styles.noDataText}>No expenses yet</Text>
              <Text style={styles.noDataSubtext}>Add your first expense to get started</Text>
            </View>
          )}
        </ScrollView>
      </TouchableWithoutFeedback>

      {/* Category Management Modal */}
      <Modal
        visible={showAddCategoryModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Expense Categories</Text>
              <TouchableOpacity 
                onPress={() => setShowAddCategoryModal(false)}
                style={styles.closeButton}
              >
                <MaterialIcons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.addCategoryContainer}>
              <TextInput
                style={[styles.input, styles.flexInput]}
                placeholder="Enter new category name"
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

            <ScrollView style={styles.categoriesList}>
              <Text style={styles.categoriesTitle}>Your Categories:</Text>
              {categories.map((cat) => (
                <View key={cat.name} style={styles.categoryItem}>
                  <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                  <Text style={styles.categoryName}>{cat.name}</Text>
                  <TouchableOpacity 
                    onPress={() => deleteCategory(cat.name)}
                    style={styles.deleteButton}
                  >
                    <MaterialIcons name="delete" size={20} color="#00aaff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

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

      <BottomNav />
    </KeyboardAvoidingView>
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
    paddingBottom: 100,
  },
  titleBar: {
    backgroundColor: "#00aaff",
    padding: 16,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 60,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  screenTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  section: {
    marginBottom: 20,
    backgroundColor: "white",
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
    paddingHorizontal: 16,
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
    minHeight: 60,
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
    justifyContent: "space-between",
    gap: 10,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00aaff",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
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
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#00aaff",
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  secondaryButtonText: {
    color: "#00aaff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  totalContainer: {
    backgroundColor: "#f0f8ff",
    padding: 20,
    borderRadius: 12,
    marginVertical: 15,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00aaff",
  },
  expenseCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  expenseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  expenseInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  expenseCategory: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FF3B30",
    marginBottom: 4,
  },
  expenseNote: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
    fontStyle: "italic",
  },
  expenseDate: {
    fontSize: 12,
    color: "#999",
  },
  deleteButton: {
    padding: 4,
  },
  noDataContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  noDataText: {
    fontSize: 16,
    color: "#8E8E93",
    marginTop: 10,
    textAlign: "center",
  },
  noDataSubtext: {
    fontSize: 14,
    color: "#C7C7CC",
    marginTop: 5,
    textAlign: "center",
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
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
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
});