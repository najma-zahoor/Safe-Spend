import  { useEffect, useState } from "react";
import {
  View,Text, FlatList, StyleSheet,TouchableOpacity, ActivityIndicator,
} from "react-native";
import BottomNav from "../../components/BottomNav";
import { Ionicons,MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { getAuth } from "firebase/auth";
import { getFirestore, collection, query, onSnapshot, orderBy } from "firebase/firestore";
const formatCurrency = (num) => {
  if (num == null) return "₨0.00";
  const n = Number(num) || 0;
  return "₨" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};
export default function AmountScreen() {
  const navigation = useNavigation();
  const [incomes, setIncomes] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
 useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      setIncomes([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    const db = getFirestore();
    const q = query(
      collection(db, "users", user.uid, "incomes"),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setIncomes(list);
        const tot = list.reduce((acc, item) => {
          const amt = Number(item.amount) || 0;
          return acc + amt;
        }, 0);
        setTotal(tot);
        setLoading(false);
      },
      (err) => {
        console.error("Income snapshot error:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);
  const renderIncome = ({ item }) => {
    const dateStr = item.date
      ? new Date(item.date.seconds ? item.date.seconds * 1000 : item.date).toLocaleDateString()
      : "";
    return (
      <View style={styles.itemRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>{item.category || "Uncategorized"}</Text>
          {item.description && (
            <Text style={styles.itemDesc}>{item.description}</Text>
          )}
          <Text style={styles.itemDate}>{dateStr}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.itemAmount}>{formatCurrency(item.amount)}</Text>
        </View>
      </View>
    );
  };
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.headerContent}>
           <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={28} color="#fff" />
                  </TouchableOpacity>
          <Text style={styles.screenTitle}>Amount</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <FlatList
  data={incomes}
  keyExtractor={(item) => item.id}
  renderItem={renderIncome}
  ListHeaderComponent={
    <>
      <View style={styles.summaryBox}>
        <View>
          <Text style={styles.summaryLabel}>Total Income</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(total)}</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("IncomeScreen")}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.addBtnText}>Add Income</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Income History</Text>
        <Text style={styles.countText}>{incomes.length} records</Text>
      </View>
    </>
  }
  ListEmptyComponent={
    loading ? (
      <ActivityIndicator size="large" style={{ marginTop: 24 }} />
    ) : (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No income records found</Text>
      </View>
    )
  }
  contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
/>
    <BottomNav />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E8F1FC",
  },
  topBar: {
    backgroundColor: "#00aaff",
    paddingTop: 40,
    paddingBottom: 15,
    paddingHorizontal: 15,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  screenTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
    letterSpacing: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  summaryBox: {
    backgroundColor: "#f5f7fb",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  summaryLabel: { color: "#6b7280", fontSize: 14 },
  summaryAmount: { fontSize: 20, fontWeight: "700", marginTop: 6 },
  addBtn: {
    backgroundColor: "#00aaff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  addBtnText: { color: "#fff", marginLeft: 6, fontWeight: "600" },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  listHeaderText: { fontSize: 18, fontWeight: "700" },
  countText: { color: "#6b7280" },
  itemRow: {
    flexDirection: "row",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fff",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#eef2ff",
  },
  itemTitle: { fontSize: 16, fontWeight: "600" },
  itemDesc: { color: "#6b7280", marginTop: 2 },
  itemDate: { color: "#9ca3af", marginTop: 6, fontSize: 12 },
  itemAmount: { fontWeight: "700", fontSize: 16 },
  emptyBox: {
    marginTop: 24,
    alignItems: "center",
    padding: 20,
  },
  emptyText: { color: "#6b7280" },
  bottomNav: {
    position: 'absolute',
    bottom: 30,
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
    height: 70,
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
    marginTop: 6,
    fontWeight: '800',
  },
});
