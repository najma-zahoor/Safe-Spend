import { useState, useEffect } from "react";
import {
  View,Text,TextInput,TouchableOpacity, FlatList, StyleSheet,Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { FontAwesome } from "@expo/vector-icons";
import { db, auth } from "../firebaseConfig";
import {
  collection, addDoc,doc,deleteDoc,onSnapshot,
} from "firebase/firestore";
import BottomNav from "../../components/BottomNav";

export default function SavingScreen() {
  const [newGoal, setNewGoal] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [savingGoals, setSavingGoals] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);
const navigation = useNavigation();
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    const goalsRef = collection(db, "users", user.uid, "savingsGoals");

    const unsubscribe = onSnapshot(goalsRef, (snapshot) => {
      const goalsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setSavingGoals(goalsData);

      const total = goalsData.reduce(
        (sum, goal) => sum + (parseFloat(goal.savedAmount) || 0),
        0
      );
      setTotalSavings(total);
    });

    return () => unsubscribe();
  }, [user]);

  const addGoal = async () => {
  if (newGoal.trim() === "" || goalAmount.trim() === "") {
    Alert.alert("Missing Fields", "Please enter both goal name and target amount.");
    return;
  }

  if (isNaN(goalAmount) || parseFloat(goalAmount) <= 0) {
    Alert.alert("Invalid Amount", "Target amount must be a positive number.");
    return;
  }

  if (!user) {
    Alert.alert("Not Logged In", "You must be logged in to add a goal.");
    return;
  }

  try {
    await addDoc(collection(db, "users", user.uid, "savingsGoals"), {
      label: newGoal,
      targetAmount: parseFloat(goalAmount),
      savedAmount: 0,
      progress: 0,
    });

    setNewGoal("");
    setGoalAmount("");

    Alert.alert("Success", "New savings goal added successfully!");
  } catch (error) {
    console.error("Error adding goal: ", error);
    Alert.alert("Error", "Failed to add savings goal. Please try again.");
  }
};

const handleDeleteGoal = async (id) => {
  if (!user) {
    Alert.alert("Not Logged In", "You must be logged in to delete a goal.");
    return;
  }

  Alert.alert(
    "Delete Goal",
    "Are you sure you want to delete this saving goal?",
    [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", user.uid, "savingsGoals", id));
            Alert.alert("Deleted", "Savings goal has been deleted.");
          } catch (error) {
            console.error("Error deleting goal: ", error);
            Alert.alert("Error", "Failed to delete goal. Please try again.");
          }
        },
      },
    ]
  );
};

  return (
    <View style={{ flex: 1 }}>
    <View style={styles.container}>
      <Text style={styles.header}>Savings Goals</Text>

      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Enter goal name"
          value={newGoal}
          onChangeText={setNewGoal}
          style={styles.input}
        />
        <TextInput
          placeholder="Enter target amount"
          value={goalAmount}
          onChangeText={setGoalAmount}
          style={styles.input}
          keyboardType="numeric"
        />
        <TouchableOpacity style={styles.addButton} onPress={addGoal}>
          <Text style={styles.addButtonText}> Add Goal</Text>
        </TouchableOpacity>
        <View style={{ marginTop: 10 }}>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate("ManageGoals")}
          >
            <Text style={styles.addButtonText}>Manage Goals</Text>
          </TouchableOpacity>
        </View>
      </View>

     <FlatList
  data={savingGoals}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => (
    <View style={styles.goalCard}>
      <View style={styles.goalHeader}>
        <Text style={styles.goalTitle}>{item.label}</Text>
        {/* Still allow delete here if you want */}
        <TouchableOpacity onPress={() => handleDeleteGoal(item.id)}>
          <FontAwesome name="trash" size={22} color="red" />
        </TouchableOpacity>
      </View>

      <Text style={styles.goalText}>Target: {item.targetAmount}</Text>
      <Text style={styles.goalText}>Saved: {item.savedAmount || 0}</Text>
      <Text style={styles.progressText}>
        Progress: {Math.round(item.progress)}%
      </Text>
    </View>
  )}
  ListEmptyComponent={
    <Text style={{ textAlign: "center", marginTop: 20 }}>
      No goals added yet. Add one!
    </Text>
  }
/>


      <Text style={styles.totalSavings}>Total Savings: {totalSavings}</Text>
    </View>
      <BottomNav />
    </View>
    
  );
};



const styles = StyleSheet.create({
  container: {
    flex: 1,
    //  paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  header: {
    color: "white",
       fontSize: 20,
  paddingBottom: 17,
    paddingHorizontal: 20,
    paddingTop: 40,
    backgroundColor: "#00aaff",
   
       fontWeight: "bold",
       textAlign: "center",
  },
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  addButton: {
    backgroundColor: "#00aaff",
    padding: 12,
    borderRadius: 8,
     marginHorizontal: 4,
    alignItems: "center",
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  goalCard: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    marginHorizontal: 4,
    elevation: 2,
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  goalText: {
    fontSize: 16,
    marginTop: 5,
  },
  progressText: {
    fontSize: 14,
    color: "#888",
    marginTop: 5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  savedAmountInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 8,
    borderRadius: 8,
    marginRight: 10,
  },
  saveButton: {
    backgroundColor: "#00aaff",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  saveText: {
    color: "#fff",
    fontWeight: "bold",
  },
  totalSavings: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    color: "#00aaff",
    marginBottom: 70, 
  },
});
