import { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  StatusBar,
  Platform,
} from "react-native";
import { FontAwesome, MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import { Picker } from "@react-native-picker/picker";
import BottomNav from "../../components/BottomNav";

export default function ExpenseListScreen() {
  const navigation = useNavigation();
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("all");

  // Fetch expenses
  const fetchExpenses = async () => {
    try {
      setRefreshing(true);
      const user = auth.currentUser;
      if (!user) return;

      const expensesSnapshot = await getDocs(collection(db, "users", user.uid, "expenses"));
      const expensesData = expensesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
      }));
      
      // Sort by date (newest first)
      expensesData.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setExpenses(expensesData);
      setFilteredExpenses(expensesData);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      Alert.alert("Error", "Failed to load expenses");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // Filter expenses based on selected period
  useEffect(() => {
    let filtered = [...expenses];
    const now = new Date();
    
    switch (selectedPeriod) {
      case "weekly":
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        filtered = filtered.filter(expense => {
          const expenseDate = new Date(expense.date);
          return expenseDate >= weekStart && expenseDate <= weekEnd;
        });
        break;
        
      case "monthly":
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);
        
        filtered = filtered.filter(expense => {
          const expenseDate = new Date(expense.date);
          return expenseDate >= monthStart && expenseDate <= monthEnd;
        });
        break;
        
      case "yearly":
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const yearEnd = new Date(now.getFullYear(), 11, 31);
        yearEnd.setHours(23, 59, 59, 999);
        
        filtered = filtered.filter(expense => {
          const expenseDate = new Date(expense.date);
          return expenseDate >= yearStart && expenseDate <= yearEnd;
        });
        break;
        
      default:
      
        break;
    }
    
    setFilteredExpenses(filtered);
  }, [expenses, selectedPeriod]);

  // Calculate total expenses
  const totalExpenses = filteredExpenses.reduce((total, expense) => total + expense.amount, 0);

  // Delete expense
  const handleDeleteExpense = async (expenseId) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      Alert.alert(
        "Delete Expense",
        "Are you sure you want to delete this expense?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              await deleteDoc(doc(db, "users", user.uid, "expenses", expenseId));
              fetchExpenses();
              Alert.alert("Success", "Expense deleted successfully");
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error deleting expense:", error);
      Alert.alert("Error", "Failed to delete expense");
    }
  };

  // Format date for display
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
     return `Rs ${Math.round(amount).toLocaleString("en-IN")}`;
  };

  // Group expenses by date
  const groupExpensesByDate = () => {
    const grouped = {};
    filteredExpenses.forEach(expense => {
      const dateStr = formatDate(expense.date);
      if (!grouped[dateStr]) {
        grouped[dateStr] = [];
      }
      grouped[dateStr].push(expense);
    });
    return grouped;
  };

  const groupedExpenses = groupExpensesByDate();

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#00aaff" barStyle="light-content" />
      
      {/* Title Bar */}
      <View style={styles.titleBar}>
        <View style={styles.headerContent}>
          <Text style={styles.screenTitle}>Expense History</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchExpenses} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Period Filter */}
        <View style={styles.filterSection}>
          <Text style={styles.filterTitle}>View Expenses For:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedPeriod}
              onValueChange={(value) => setSelectedPeriod(value)}
              style={styles.picker}
              dropdownIconColor="#00aaff"
            >
              <Picker.Item label="All Time" value="all" />
              <Picker.Item label="This Week" value="weekly" />
              <Picker.Item label="This Month" value="monthly" />
              <Picker.Item label="This Year" value="yearly" />
            </Picker>
          </View>
        </View>

        {/* Total Expenses */}
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total Expenses</Text>
          <Text style={styles.totalAmount}>{formatCurrency(totalExpenses)}</Text>
          <Text style={styles.expenseCount}>{filteredExpenses.length} expenses</Text>
        </View>

        {/* Expenses List */}
        {Object.keys(groupedExpenses).length > 0 ? (
          Object.entries(groupedExpenses).map(([date, dateExpenses]) => (
            <View key={date} style={styles.dateGroup}>
              <Text style={styles.dateHeader}>{date}</Text>
              {dateExpenses.map(expense => (
                <View key={expense.id} style={styles.expenseCard}>
                  <View style={styles.expenseInfo}>
                    <View style={styles.expenseHeader}>
                      <Text style={styles.expenseCategory}>{expense.category}</Text>
                      <Text style={styles.expenseAmount}> Rs {expense.amount.toFixed(2)}</Text>
                    </View>
                    {expense.note ? (
                      <Text style={styles.expenseNote}>{expense.note}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteExpense(expense.id)}
                  >
                    <MaterialIcons name="delete" size={20} color="#ff4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ))
        ) : (
         <Text style={styles.noExpensesSubtext}>
  {selectedPeriod !== "all" ? `No expenses for this ${selectedPeriod}` : "No expenses yet"}
</Text>

        )}
      </ScrollView>
<BottomNav />
      
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAF2FF",
  },
  titleBar: {
    backgroundColor: "#00aaff",
    padding: 16,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  screenTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 80,
  },
  filterSection: {
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    backgroundColor: "white",
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  totalContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ff3b30",
    marginBottom: 5,
  },
  expenseCount: {
    fontSize: 14,
    color: "#999",
  },
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#00aaff",
    marginBottom: 12,
    paddingLeft: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#00aaff",
  },
  expenseCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ff3b30",
  },
  expenseNote: {
    fontSize: 14,
    color: "#666",
    fontStyle: "italic",
  },
  deleteButton: {
    padding: 8,
    marginLeft: 10,
  },
  noExpensesContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  noExpensesText: {
    fontSize: 18,
    color: "#8E8E93",
    marginTop: 16,
    textAlign: "center",
  },
  noExpensesSubtext: {
    fontSize: 14,
    color: "#C7C7CC",
    marginTop: 8,
    textAlign: "center",
  },

});