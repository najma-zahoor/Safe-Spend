import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, StatusBar
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import BottomNav from '../../components/BottomNav';

export default function ReportScreen() {
  const navigation = useNavigation();
  const [activeReport, setActiveReport] = useState('weekly');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReportData();
  }, [activeReport]);

  async function fetchReportData() {
    setLoading(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        setLoading(false);
        return;
      }

      const now = new Date();
      let startDate;
      let endDate = new Date();

      switch (activeReport) {
        case 'weekly':
          startDate = new Date(now);
          startDate.setDate(now.getDate() - 7);
          break;
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          break;
        case 'yearly':
          startDate = new Date(now.getFullYear() - 1, 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      }

      // Fetch expenses
      const expensesRef = collection(db, 'users', userId, 'expenses');
      const expensesQuery = query(
        expensesRef,
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        orderBy('date', 'asc')
      );
      const expenseSnap = await getDocs(expensesQuery);
      const expenses = expenseSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        date: doc.data().date?.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
      }));

      // Fetch incomes
      const incomeRef = collection(db, 'users', userId, 'incomes');
      const incomeQuery = query(
        incomeRef,
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        orderBy('date', 'asc')
      );
      const incomeSnap = await getDocs(incomeQuery);
      const incomes = incomeSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        date: doc.data().date?.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
      }));

      // Fetch savings
      const savingsRef = collection(db, 'users', userId, 'savingsGoals');
      const savingsQuery = query(
        savingsRef,
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        orderBy('date', 'asc')
      );
      const savingsSnap = await getDocs(savingsQuery);
      const savings = savingsSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        date: doc.data().date?.toDate ? doc.data().date.toDate() : new Date(doc.data().date)
      }));

      // Process data for reports
      processReportData(expenses, incomes, savings, activeReport, startDate, endDate);
    } catch (err) {
      console.error('Error fetching report data:', err);
      Alert.alert("Error", "Could not load report data. Please try again.");
    } finally {
      setLoading(false);
    }
  }
function processReportData(expenses, incomes, savings, reportType, startDate, endDate) {
    let categories = {};
    let totalIncome = 0;
    let totalExpense = 0;
    let totalSavings = 0;

    // Process expenses by category
    expenses.forEach(({ amount, category }) => {
      totalExpense += amount;
      const categoryName = category || 'General Expense';
      if (categories[categoryName]) {
        categories[categoryName].expense += amount;
      } else {
        categories[categoryName] = { expense: amount, income: 0, savings: 0 };
      }
    });

    // Process incomes
    incomes.forEach(({ amount, category }) => {
      totalIncome += amount;
      const categoryName = category || 'General Income';
      if (categories[categoryName]) {
        categories[categoryName].income += amount;
      } else {
        categories[categoryName] = { expense: 0, income: amount, savings: 0 };
      }
    });

    // Process savings
    savings.forEach(({ amount, category }) => {
      totalSavings += amount;
      const categoryName = category || 'General Savings';
      if (categories[categoryName]) {
        categories[categoryName].savings += amount;
      } else {
        categories[categoryName] = { expense: 0, income: 0, savings: amount };
      }
    });

    const categoryData = Object.entries(categories).map(([name, data]) => ({
      name,
      ...data
    }));

    setReportData({
      totalIncome,
      totalExpense,
      totalSavings,
      netSavings: totalIncome - totalExpense,
      categories: categoryData,
      period: getPeriodTitle(reportType, startDate, endDate)
    });
  }

  const getPeriodTitle = (reportType, startDate, endDate) => {
    switch (reportType) {
      case 'weekly':
        return `Weekly Report (${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()})`;
      case 'monthly':
        return `Monthly Report (${startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})`;
      case 'yearly':
        return `Yearly Report (${startDate.getFullYear()} - ${endDate.getFullYear()})`;
      default:
        return 'Financial Report';
    }
  };

  const formatCurrency = (amount) => {
    return `Rs ${Math.round(amount).toLocaleString('en-IN')}`;
  };

  const getPercentage = (part, total) => {
    if (total === 0) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  };

  const getColorForIndex = (index) => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFBE0B', '#FF9F1C', '#E71D36', '#2EC4B6', '#F46036'];
    return colors[index % colors.length];
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#00aaff" barStyle="light-content" />
      
      {/* Top Bar */}
      <View style={styles.titleBar}>
        <View style={styles.headerContent}>
          <Text style={styles.screenTitle}>Reports</Text>
          <TouchableOpacity onPress={fetchReportData}>
            <MaterialIcons name="refresh" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Report Type Selector */}
      <View style={styles.reportTabs}>
        {['weekly', 'monthly', 'yearly'].map((reportType) => (
          <TouchableOpacity
            key={reportType}
            style={[styles.reportTab, activeReport === reportType && styles.activeReportTab]}
            onPress={() => setActiveReport(reportType)}
          >
            <Text style={[styles.reportTabText, activeReport === reportType && styles.activeReportTabText]}>
              {reportType.charAt(0).toUpperCase() + reportType.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00aaff" />
            <Text style={styles.loadingText}>Generating your financial report...</Text>
          </View>
        ) : reportData ? (
          <>
            {/* Report Header */}
            <View style={styles.reportHeader}>
              <Text style={styles.reportPeriod}>{reportData.period}</Text>
            </View>

            {/* Summary Cards */}
            <View style={styles.summaryContainer}>
              <View style={[styles.summaryCard, { backgroundColor: '#34C759' }]}>
                <MaterialIcons name="trending-up" size={24} color="white" />
                <Text style={styles.summaryValue}>{formatCurrency(reportData.totalIncome)}</Text>
                <Text style={styles.summaryLabel}>Total Income</Text>
              </View>

              <View style={[styles.summaryCard, { backgroundColor: '#FF3B30' }]}>
                <MaterialIcons name="trending-down" size={24} color="white" />
                <Text style={styles.summaryValue}>{formatCurrency(reportData.totalExpense)}</Text>
                <Text style={styles.summaryLabel}>Total Expenses</Text>
              </View>

              <View style={[styles.summaryCard, { 
                backgroundColor: reportData.netSavings >= 0 ? '#00aaff' : '#FF9500' 
              }]}>
                <MaterialIcons 
                  name={reportData.netSavings >= 0 ? "savings" : "warning"} 
                  size={24} 
                  color="white" 
                />
                <Text style={styles.summaryValue}>{formatCurrency(reportData.netSavings)}</Text>
                <Text style={styles.summaryLabel}>
                  {reportData.netSavings >= 0 ? 'Net Savings' : 'Deficit'}
                </Text>
              </View>
            </View>

            {/* Category Breakdown */}
            <Text style={styles.sectionTitle}>Category Breakdown</Text>
            <View style={styles.categoryContainer}>
              {reportData.categories.map((category, index) => (
                <View key={index} style={styles.categoryItem}>
                  <View style={styles.categoryHeader}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryTotal}>
                      {formatCurrency(category.income + category.savings - category.expense)}
                    </Text>
                  </View>
                  
                  <View style={styles.categoryDetails}>
                    {category.income > 0 && (
                      <View style={styles.categoryRow}>
                        <Text style={[styles.categoryLabel, { color: '#34C759' }]}>Income</Text>
                        <Text style={styles.categoryAmount}>
                          {formatCurrency(category.income)}
                        </Text>
                      </View>
                    )}
                    
                    {category.expense > 0 && (
                      <View style={styles.categoryRow}>
                        <Text style={[styles.categoryLabel, { color: '#FF3B30' }]}>Expense</Text>
                        <Text style={styles.categoryAmount}>
                          {formatCurrency(category.expense)}
                        </Text>
                      </View>
                    )}
                    
                    {category.savings > 0 && (
                      <View style={styles.categoryRow}>
                        <Text style={[styles.categoryLabel, { color: '#00aaff' }]}>Savings</Text>
                        <Text style={styles.categoryAmount}>
                          {formatCurrency(category.savings)}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>

            {/* Expense Distribution */}
{reportData.totalExpense > 0 && (
  <>
    <Text style={styles.sectionTitle}>Expense Distribution</Text>
    <View style={styles.distributionContainer}>
      {reportData.categories
        .filter(cat => cat.expense > 0)
        .map((category, index) => (
          <View key={index} style={styles.distributionItem}>
            <View style={styles.distributionHeader}>
              <Text style={styles.distributionName}>{category.name}</Text>
              <Text style={styles.distributionPercentage}>
                {getPercentage(category.expense, reportData.totalExpense)}
              </Text>
            </View>
            <View style={styles.distributionBar}>
              <View 
                style={[styles.distributionFill, { 
                  width: getPercentage(category.expense, reportData.totalExpense),
                  backgroundColor: getColorForIndex(index)
                }]} 
              />
            </View>
            <Text style={styles.distributionAmount}>
              {formatCurrency(category.expense)}
            </Text>
          </View>
        ))}
    </View>
  </>
)}

{/* Income Distribution */}
{reportData.totalIncome > 0 && (
  <>
    <Text style={styles.sectionTitle}>Income Distribution</Text>
    <View style={styles.distributionContainer}>
      {reportData.categories
        .filter(cat => cat.income > 0)
        .map((category, index) => (
          <View key={index} style={styles.distributionItem}>
            <View style={styles.distributionHeader}>
              <Text style={styles.distributionName}>{category.name}</Text>
              <Text style={styles.distributionPercentage}>
                {getPercentage(category.income, reportData.totalIncome)}
              </Text>
            </View>
            <View style={styles.distributionBar}>
              <View 
                style={[styles.distributionFill, { 
                  width: getPercentage(category.income, reportData.totalIncome),
                  backgroundColor: getColorForIndex(index) 
                }]} 
              />
            </View>
            <Text style={styles.distributionAmount}>
              {formatCurrency(category.income)}
            </Text>
          </View>
        ))}
    </View>
  </>
)}
          </>
        ) : (
          <View style={styles.noDataContainer}>
            <MaterialIcons name="description" size={50} color="#E5E5EA" />
            <Text style={styles.noDataText}>No financial data available</Text>
            <Text style={styles.noDataSubtext}>Add transactions to generate reports</Text>
          </View>
        )}
      </ScrollView>

      <BottomNav />
    </View>
  );
}


const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#EAF2FF',
  },
  titleBar: {
    backgroundColor: '#00aaff',
      paddingBottom: 17,
    paddingHorizontal: 20,
    paddingTop: 40,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  screenTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
  },
  reportTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 15,
    paddingHorizontal: 20,
  },
  reportTab: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  activeReportTab: {
    backgroundColor: '#00aaff',
    borderColor: '#00aaff',
  },
  reportTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8E8E93',
  },
  activeReportTabText: {
    color: '#fff',
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    color: '#8E8E93',
    textAlign: 'center',
  },
  reportHeader: {
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  reportPeriod: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00aaff',
    textAlign: 'center',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 5,
    marginBottom: 2,
  },
  summaryLabel: {
    fontSize: 12,
    color: 'white',
    opacity: 0.9,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00aaff',
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  categoryContainer: {
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  categoryItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  categoryTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00aaff',
  },
  categoryDetails: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingTop: 10,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryAmount: {
    fontSize: 14,
    color: '#666',
  },
  distributionContainer: {
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  distributionItem: {
    marginBottom: 15,
  },
  distributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  distributionName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  distributionPercentage: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  distributionBar: {
    height: 8,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    marginBottom: 5,
    overflow: 'hidden',
  },
  distributionFill: {
    height: '100%',
    borderRadius: 4,
  },
  distributionAmount: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'right',
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  noDataText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 10,
    textAlign: 'center',
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#C7C7CC',
    marginTop: 5,
    textAlign: 'center',
  },
});