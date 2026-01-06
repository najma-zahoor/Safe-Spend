import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  SafeAreaView,
} from "react-native";
import { MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { collection, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import BottomNav from "../../components/BottomNav";

function FeatureCard({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.featureBox} onPress={onPress}>
      <View style={styles.iconContainer}>
        <FontAwesome name={icon} size={30} color="#fff" />
      </View>
      <Text style={styles.featureText}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalSavings, setTotalSavings] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const remainingIncome = totalIncome - totalSavings - totalExpenses;


  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const incomeRef = collection(db, "users", user.uid, "incomes");
    const savingsGoalsRef = collection(db, "users", user.uid, "savingsGoals");
    const expensesRef = collection(db, "users", user.uid, "expenses");

    const unsubscribeIncome = onSnapshot(incomeRef, (snapshot) => {
      const incomeData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      const total = incomeData.reduce(
        (sum, income) => sum + Number(income.amount || 0),
        0
      );
      setTotalIncome(total);
    });

    const unsubscribeSavings = onSnapshot(savingsGoalsRef, (snapshot) => {
      let total = 0;
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        total += Number(data.savedAmount) || 0;
      });
      setTotalSavings(total);
    });
const unsubscribeExpenses = onSnapshot(expensesRef, (snapshot) => {  
    let total = 0;
    snapshot.docs.forEach((doc) => {
      total += Number(doc.data().amount || 0);
    });
    setTotalExpenses(total);
  });
    return () => {
      unsubscribeIncome();
      unsubscribeSavings();
      unsubscribeExpenses();
    };
  }, []);

  return (
     <SafeAreaView style={{ flex: 1, backgroundColor: "#EAF2FF" }}>
    
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.navigate("ProfileScreen")}>
          <MaterialIcons name="menu" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Home</Text>
      </View>

      <ImageBackground
        source={require("./../../assets/images/OIP.jpeg")}
        style={styles.balanceCard}
        imageStyle={{ borderRadius: 16 }}
      >
        <Text style={styles.balanceTitle}>Total Balance</Text>
        <Text style={styles.balanceAmount}>
         PKR {remainingIncome.toFixed(2)}
        </Text>

        <View style={styles.subBalanceRow}>
          <View style={styles.balanceBox}>
            <Text style={styles.balanceBoxText}>Income</Text>
            <Text style={styles.balanceBoxAmount}>
              PKR {totalIncome.toFixed(2)}
            </Text>
          </View>
          <View style={styles.balanceBox}>
            <Text style={styles.balanceBoxText}>Savings</Text>
            <Text style={styles.balanceBoxAmount}>
              PKR {totalSavings.toFixed(2)}
            </Text>
          </View>
        </View>
      </ImageBackground>

      {/* Features Section */}
      <View style={styles.featuresContainer}>
        <View style={styles.row}>
          <FeatureCard
            icon="money"
            label="Income"
            onPress={() => navigation.navigate("IncomeScreen")}
          />
          <FeatureCard
            icon="credit-card"
            label="Budgeting"
            onPress={() => navigation.navigate("BudgetScreen")}
          />
        </View>

        <View style={styles.row}>
          <FeatureCard
            icon="dollar"
            label="Savings"
            onPress={() => navigation.navigate("SavingScreen")}
          />
          <FeatureCard
            icon="lightbulb-o"
            label="Insights"
            onPress={() => navigation.navigate("InsightScreen")}
          />
        </View>

        <View style={styles.row}>
          <FeatureCard
            icon="file-text-o"
            label="Reports"
            onPress={() =>
              navigation.navigate("ReportScreen")
            }
          />
          <FeatureCard
            icon="bar-chart"
            label="Visuals"
            onPress={() => navigation.navigate("VisualScreen")}
          />
        </View>
      </View>
      <BottomNav />
  
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#00aaFF",
  },
  topBar: {
    backgroundColor: "#00aaff",
    paddingBottom: 17,
    paddingHorizontal: 20,
    paddingTop: 40,
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    color: "#fff",
    fontWeight: "bold",
    marginLeft: 20,
  },
  balanceCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    height: 190,
  },
  balanceTitle: {
    fontSize: 18,
    color: "white",
    marginBottom: 8,
    fontWeight: "bold",
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginBottom: 13,
  },
  subBalanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 10,
  },
  balanceBox: {
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    flex: 1,
    marginHorizontal: 5,
  },
  balanceBoxText: {
    fontSize: 14,
    color: "#333",
  },
  balanceBoxAmount: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0056d2",
  },
  featuresContainer: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  featureBox: {
    width: "47%",
    backgroundColor: "#ffffff",
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  iconContainer: {
    backgroundColor: "#00aaff",
    padding: 15,
    borderRadius: 50,
    marginBottom: 8,
  },
  featureText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "400",
  },
});