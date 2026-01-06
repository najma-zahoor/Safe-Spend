import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { BarChart, PieChart } from "react-native-chart-kit";
import { MaterialIcons, Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import BottomNav from "../../components/BottomNav";
import { getAuth } from "firebase/auth";
import { getFirestore, collection, getDocs } from "firebase/firestore";

export default function VisualScreen() {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState("barChart");
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const screenWidth = Dimensions.get("window").width;

  const auth = getAuth();
  const db = getFirestore();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // Fetch expenses
      const expensesRef = collection(db, "users", user.uid, "expenses");
      const expensesSnapshot = await getDocs(expensesRef);
      const fetchedExpenses = [];
      expensesSnapshot.forEach((doc) => fetchedExpenses.push(doc.data()));
      setExpenses(fetchedExpenses);

      // Fetch incomes
      const incomesRef = collection(db, "users", user.uid, "incomes");
      const incomesSnapshot = await getDocs(incomesRef);
      const fetchedIncomes = [];
      incomesSnapshot.forEach((doc) => fetchedIncomes.push(doc.data()));
      setIncomes(fetchedIncomes);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const groupByCategory = (items) => {
    const grouped = {};
    items.forEach((item) => {
      const category = item.category || "Other";
      if (!grouped[category]) {
        grouped[category] = 0;
      }
      grouped[category] += parseFloat(item.amount || 0);
    });
    return grouped;
  };

  // Grouped data
  const expenseTotals = groupByCategory(expenses);
  const incomeTotals = groupByCategory(incomes);

  // Chart data
  const expenseBarData = {
    labels: Object.keys(expenseTotals),
    datasets: [{ data: Object.values(expenseTotals) }],
  };
  const incomeBarData = {
    labels: Object.keys(incomeTotals),
    datasets: [{ data: Object.values(incomeTotals) }],
  };

  const expensePieData = Object.keys(expenseTotals).map((cat, index) => {
    const colors = ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF"];
    return {
      name: cat,
      amount: expenseTotals[cat],
      color: colors[index % colors.length],
      legendFontColor: "#7F7F7F",
      legendFontSize: 14,
    };
  });

  const incomePieData = Object.keys(incomeTotals).map((cat, index) => {
    const colors = ["#34D399", "#60A5FA", "#FBBF24", "#F472B6", "#A78BFA"];
    return {
      name: cat,
      amount: incomeTotals[cat],
      color: colors[index % colors.length],
      legendFontColor: "#7F7F7F",
      legendFontSize: 14,
    };
  });

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`, 
    barPercentage: 0.5,
  };

  const handleCategoryPress = (type, category) => {
    navigation.navigate("ExpenseListScreen", { type, category });
  };

  const renderContent = () => {
    switch (activeTab) {
      case "barChart":
        return (
          <>
            <Text style={styles.sectionTitle}>Expenses</Text>
            <View style={styles.chartContainer}>
              <BarChart
                data={expenseBarData}
                width={screenWidth - 70}
                height={260}
                yAxisLabel="Rs"
                chartConfig={chartConfig}
                style={styles.chart}
                verticalLabelRotation={30}
                fromZero
              />
            </View>

            <Text style={styles.sectionTitle}>Incomes</Text>
            <View style={styles.chartContainer}>
              <BarChart
                data={incomeBarData}
                width={screenWidth - 70}
                height={260}
                yAxisLabel="Rs"
                chartConfig={chartConfig}
                style={styles.chart}
                verticalLabelRotation={30}
                fromZero
              />
            </View>
          </>
        );

      case "pieChart":
        return (
          <>
            <Text style={styles.sectionTitle}>Expenses</Text>
            <View style={styles.chartContainer}>
              <PieChart
                data={expensePieData}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="7"
                absolute
              />
            </View>

            <Text style={styles.sectionTitle}>Incomes</Text>
            <View style={styles.chartContainer}>
              <PieChart
                data={incomePieData}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="7"
                absolute
              />
            </View>
          </>
        );

      case "categories":
        return (
          <>
            <Text style={styles.sectionTitle}>Expense Categories</Text>
            <View style={styles.categoriesContainer}>
              {Object.keys(expenseTotals).map((category, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.categoryItem}
                  onPress={() => handleCategoryPress("expense", category)}
                >
                  <View
                    style={[
                      styles.colorIndicator,
                      { backgroundColor: expensePieData[index]?.color || "#ccc" },
                    ]}
                  />
                  <Text style={styles.categoryName}>{category}</Text>
                  <View style={styles.amountContainer}>
                    <Text style={styles.categoryAmount}>
                      Rs{expenseTotals[category]}
                    </Text>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={20}
                    color="#8E8E93"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Income Categories</Text>
            <View style={styles.categoriesContainer}>
              {Object.keys(incomeTotals).map((category, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.categoryItem}
                  onPress={() => handleCategoryPress("income", category)}
                >
                  <View
                    style={[
                      styles.colorIndicator,
                      { backgroundColor: incomePieData[index]?.color || "#ccc" },
                    ]}
                  />
                  <Text style={styles.categoryName}>{category}</Text>
                  <View style={styles.amountContainer}>
                    <Text style={styles.categoryAmount}>
                      Rs {incomeTotals[category]}
                    </Text>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={20}
                    color="#8E8E93"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#00aaff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.titleBar}>
        <Text style={styles.screenTitle}>Visuals</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === "barChart" && styles.activeTab]}
            onPress={() => setActiveTab("barChart")}
          >
            <Feather
              name="bar-chart-2"
              size={20}
              color={activeTab === "barChart" ? "white" : "#00aaff"}
            />
            <Text style={[styles.tabText, activeTab === "barChart" && styles.activeTabText]}>
              Bar Chart
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === "pieChart" && styles.activeTab]}
            onPress={() => setActiveTab("pieChart")}
          >
            <MaterialIcons
              name="pie-chart"
              size={20}
              color={activeTab === "pieChart" ? "white" : "#00aaff"}
            />
            <Text style={[styles.tabText, activeTab === "pieChart" && styles.activeTabText]}>
              Pie Chart
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === "categories" && styles.activeTab]}
            onPress={() => setActiveTab("categories")}
          >
            <MaterialIcons
              name="category"
              size={20}
              color={activeTab === "categories" ? "white" : "#00aaff"}
            />
            <Text style={[styles.tabText, activeTab === "categories" && styles.activeTabText]}>
              Categories
            </Text>
          </TouchableOpacity>
        </View>

        {renderContent()}
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E8F1FC",   
 },
  scrollContainer: { paddingBottom: 20 },
  screenTitle: {
    color: "#ffffffff",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
      paddingBottom: 17,
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  titleBar: {
    backgroundColor: "#00aaff",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 20,
    marginVertical: 10,
    color: "#333",
  },
  tabContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 20,
    marginBottom: 20,
    marginTop: 20,
  },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderRadius: 20,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E5E5EA",
    flex: 1,
    marginHorizontal: 2,
    justifyContent: "center",
  },
  activeTab: {
    backgroundColor: "#00aaff",
    borderColor: "#00aaff",
  },
  tabText: {
    marginLeft: 7,
    fontSize: 13,
    color: "#00aaff",
    fontWeight: "500",
  },
  activeTabText: { color: "white" },
  chartContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  chart: { borderRadius: 12 },
  categoriesContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F7",
  },
  colorIndicator: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  categoryName: { flex: 1, fontSize: 16, color: "#1C1C1E", fontWeight: "500" },
  amountContainer: { flexDirection: "row", alignItems: "center" },
  categoryAmount: { fontSize: 16, fontWeight: "600", color: "#1C1C1E" },
});