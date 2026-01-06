import { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { getDocs, collection, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { db } from "../firebaseConfig";
import { MaterialIcons } from "@expo/vector-icons";

export default function IncomeList() {
  const [incomes, setIncomes] = useState([]);

  useEffect(() => {
    fetchIncomes();
  }, []);

  const fetchIncomes = async () => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;

    const incomeRef = collection(db, `users/${user.uid}/incomes`);
    try {
      const q = query(incomeRef, orderBy("date", "desc"));
      const snapshot = await getDocs(q);

      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setIncomes(list);
    } catch (error) {
      console.error("Failed to fetch incomes:", error);
    }
  };

  const handleDelete = async (id) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/incomes`, id));
      setIncomes((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Failed to delete income:", error);
      Alert.alert("Error", "Failed to delete income.");
    }
  };

  const confirmDelete = (id) => {
    Alert.alert(
      "Delete Income",
      "Are you sure you want to delete this income?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => handleDelete(id) },
      ]
    );
  };

  const renderItem = ({ item }) => {
    let dateString = "";
    if (item.date?.toDate) {
      dateString = item.date.toDate().toDateString();
    } else {
      dateString = new Date(item.date).toDateString();
    }

    return (
      <View style={styles.item}>
        <View style={{ flex: 1 }}>
          <Text style={styles.amount}>Rs {item.amount}</Text>
          <Text style={styles.categoryNote}>{item.category} - {item.note}</Text>
          <Text style={styles.date}>{dateString}</Text>
        </View>
        <TouchableOpacity onPress={() => confirmDelete(item.id)}>
          <MaterialIcons name="delete" size={24} color="red" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#E8F1FC" }}>
      <View style={styles.container}>
        <Text style={styles.title}>Income List</Text>
        <FlatList
          data={incomes}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 40,
    backgroundColor: "#E8F1FC",
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f1f1",
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
  },
  amount: {
    fontSize: 18,
    fontWeight: "bold",
  },
  categoryNote: {
    fontSize: 14,
    color: "#333",
  },
  date: {
    color: "#777",
    fontSize: 12,
    marginTop: 4,
  },
});
