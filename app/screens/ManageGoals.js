import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { getAuth } from "firebase/auth";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebaseConfig";
import BottomNav from "../../components/BottomNav";

export default function ManageGoals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inputValues, setInputValues] = useState({});
  const auth = getAuth();

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = collection(db, "users", auth.currentUser.uid, "savingsGoals");

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGoals = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          goalName: data.label || "Unnamed Goal",
          targetAmount: Number(data.targetAmount) || 0,
          savedAmount: Number(data.savedAmount) || 0,
          progress:
            data.targetAmount > 0
              ? Math.round((data.savedAmount / data.targetAmount) * 100)
              : 0,
        };
      });
      setGoals(fetchedGoals);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSave = async (goalId) => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Not Logged In", "You must be logged in to save money.");
      return;
    }

    if (!inputValues[goalId]) {
      Alert.alert("Missing Input", "Please enter an amount to save.");
      return;
    }

    const goalRef = doc(db, "users", user.uid, "savingsGoals", goalId);
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const addedAmount = parseFloat(inputValues[goalId]);

    if (isNaN(addedAmount) || addedAmount <= 0) {
      Alert.alert("Invalid Input", "Please enter a valid positive number.");
      return;
    }

    const newSavedAmount = (goal.savedAmount || 0) + addedAmount;

    if (newSavedAmount > goal.targetAmount) {
      Alert.alert(
        "Limit Reached",
        "You cannot save more than the target amount for this goal."
      );
      return;
    }

    const progress = (newSavedAmount / goal.targetAmount) * 100;

    try {
      await updateDoc(goalRef, {
        savedAmount: newSavedAmount,
        progress: progress,
      });

      await addDoc(collection(goalRef, "savingsHistory"), {
        amount: addedAmount,
        timestamp: serverTimestamp(),
      });

      setInputValues((prev) => ({ ...prev, [goalId]: "" }));
      Alert.alert("Success", "Amount added to your savings goal!");
    } catch (error) {
      console.error("Error updating saved amount: ", error);
      Alert.alert("Error", "Failed to update saved amount. Please try again.");
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.container}>
        <Text style={styles.header}>Manage Goals</Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#00aaff" />
          </View>
        ) : (
          <FlatList
            data={goals}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <Text style={styles.goalTitle}>{item.goalName}</Text>

                  {item.savedAmount >= item.targetAmount && (
                    <Text style={styles.completedTick}>✔</Text>
                  )}
                </View>

                <Text style={styles.goalText}>
                  Target: {item.targetAmount}
                </Text>
                <Text style={styles.goalText}>Saved: {item.savedAmount}</Text>
                <Text style={styles.progressText}>
                  Progress: {item.progress}%
                </Text>

                {item.savedAmount < item.targetAmount && (
                  <View style={styles.row}>
                    <TextInput
                      placeholder="Enter amount to save"
                      keyboardType="numeric"
                      value={inputValues[item.id] || ""}
                      onChangeText={(text) =>
                        setInputValues((prev) => ({
                          ...prev,
                          [item.id]: text,
                        }))
                      }
                      style={styles.savedAmountInput}
                    />
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={() => handleSave(item.id)}
                    >
                      <Text style={styles.saveText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            ListEmptyComponent={
              <Text style={{ textAlign: "center", marginTop: 20 }}>
                No goals to manage yet.
              </Text>
            }
          />
        )}
      </View>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    marginTop: 40,
  },
  header: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#00aaff",
    textAlign: "center",
  },
  goalCard: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 2,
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
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  completedTick: {
    fontSize: 22,
    color: "green",
    fontWeight: "bold",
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
