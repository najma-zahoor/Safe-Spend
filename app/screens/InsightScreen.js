import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,TouchableOpacity, Dimensions, ActivityIndicator,Alert, StatusBar
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { Picker } from '@react-native-picker/picker';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import BottomNav from "../../components/BottomNav";
const screenWidth = Dimensions.get('window').width;

export default function InsightScreen() {
  const [activeTab, setActiveTab] = useState('trends');
  const [trendData, setTrendData] = useState(null);
  const [predictionData, setPredictionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeFrame, setTimeFrame] = useState('monthly');
  const [forecastPeriod, setForecastPeriod] = useState('3 months');
  const [dateRange, setDateRange] = useState('');

  useEffect(() => {
    fetchFinancialData();
  }, [timeFrame, activeTab, forecastPeriod]);

  const linearRegression = (x, y) => {
    const n = x.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (let i = 0; i < n; i++) {
      sumX += x[i]; sumY += y[i]; sumXY += x[i] * y[i]; sumXX += x[i] * x[i];
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return { slope, intercept };
  };

  const generatePredictions = (historicalData, periods) => {
    const x = historicalData.map((_, index) => index);
    const y = historicalData;
    const { slope, intercept } = linearRegression(x, y);
    const predictions = [];
    for (let i = 0; i < periods; i++) {
      predictions.push(slope * (x.length + i) + intercept);
    }
    return predictions;
  };

  async function fetchFinancialData() {
    setLoading(true);
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) { setLoading(false); return; }

      const now = new Date();
      let startDate;
      switch (timeFrame) {
        case 'weekly': startDate = new Date(now); startDate.setDate(now.getDate() - 7); break;
        case 'monthly': startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1); break;
        case 'yearly': startDate = new Date(now.getFullYear() - 2, 0, 1); break;
        default: startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      }
      const endDate = new Date();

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

      processData(expenses, incomes, timeFrame, startDate, endDate);
    } catch (err) {
      console.error('Error fetching data:', err);
      Alert.alert("Error", "Could not load financial data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function processData(expenses, incomes, timeFrame, startDate, endDate) {
    const labels = [], incomeTrend = [], expenseTrend = [], savingsTrend = [];

    if (timeFrame === 'weekly') {
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(endDate);
        dt.setDate(dt.getDate() - i);
        labels.push(dt.toLocaleString(undefined, { weekday: 'short' }));
        incomeTrend.push(0); expenseTrend.push(0); savingsTrend.push(0);
      }

      incomes.forEach(({ amount, date }) => {
        const dayDiff = Math.floor((endDate - new Date(date)) / (1000*60*60*24));
        if (dayDiff >=0 && dayDiff < 7) incomeTrend[6 - dayDiff] += amount;
      });
      expenses.forEach(({ amount, date }) => {
        const dayDiff = Math.floor((endDate - new Date(date)) / (1000*60*60*24));
        if (dayDiff >=0 && dayDiff < 7) expenseTrend[6 - dayDiff] += amount;
      });

      const options = { day: 'numeric', month: 'short', year: 'numeric' };
      setDateRange(`${startDate.toLocaleDateString(undefined, options)} - ${endDate.toLocaleDateString(undefined, options)}`);

    } else if (timeFrame === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const dt = new Date(endDate); dt.setMonth(dt.getMonth() - i);
        labels.push(dt.toLocaleString(undefined, { month: 'short' }));
        incomeTrend.push(0); expenseTrend.push(0); savingsTrend.push(0);
      }
      incomes.forEach(({ amount, date }) => {
        const dt = new Date(date);
        const monthDiff = (endDate.getMonth() - dt.getMonth()) + (12 * (endDate.getFullYear() - dt.getFullYear()));
        if (monthDiff >=0 && monthDiff < 6) incomeTrend[5 - monthDiff] += amount;
      });
      expenses.forEach(({ amount, date }) => {
        const dt = new Date(date);
        const monthDiff = (endDate.getMonth() - dt.getMonth()) + (12 * (endDate.getFullYear() - dt.getFullYear()));
        if (monthDiff >=0 && monthDiff < 6) expenseTrend[5 - monthDiff] += amount;
      });

    } else if (timeFrame === 'yearly') {
      for (let i = 2; i >= 0; i--) {
        labels.push((endDate.getFullYear() - i).toString());
        incomeTrend.push(0); expenseTrend.push(0); savingsTrend.push(0);
      }
      incomes.forEach(({ amount, date }) => {
        const yearDiff = endDate.getFullYear() - new Date(date).getFullYear();
        if (yearDiff >=0 && yearDiff < 3) incomeTrend[2 - yearDiff] += amount;
      });
      expenses.forEach(({ amount, date }) => {
        const yearDiff = endDate.getFullYear() - new Date(date).getFullYear();
        if (yearDiff >=0 && yearDiff < 3) expenseTrend[2 - yearDiff] += amount;
      });
    }

    for (let i=0; i<labels.length; i++) savingsTrend[i] = incomeTrend[i] - expenseTrend[i];
    setTrendData({ labels, incomeTrend, expenseTrend, savingsTrend });

    if (incomeTrend.length >= 3 && expenseTrend.length >= 3) {
      let periods; const predictionLabels = [];
      switch(forecastPeriod){
        case '1 week': periods=7; for(let i=1;i<=periods;i++) predictionLabels.push(`Day ${i}`); break;
        case '2 weeks': periods=14; for(let i=1;i<=periods;i++) predictionLabels.push(i%7===0?`W${i/7}`:''); break;
        case '1 month': periods=30; for(let i=1;i<=periods;i++) predictionLabels.push(i%7===0?`W${i/7}`:''); break;
        case '3 months': periods=3; for(let i=1;i<=periods;i++){ const futureDate = new Date(endDate); futureDate.setMonth(endDate.getMonth()+i); predictionLabels.push(futureDate.toLocaleString(undefined, {month:'short'}));} break;
        case '6 months': periods=6; for(let i=1;i<=periods;i++){ const futureDate = new Date(endDate); futureDate.setMonth(endDate.getMonth()+i); predictionLabels.push(futureDate.toLocaleString(undefined, {month:'short'}));} break;
        case '1 year': periods=12; for(let i=1;i<=periods;i++) predictionLabels.push(`M${i}`); break;
        case '3 years': periods=3; for(let i=1;i<=periods;i++) predictionLabels.push((endDate.getFullYear()+i).toString()); break;
        default: periods=3;
      }
      const incomePredictions = generatePredictions(incomeTrend, periods);
      const expensePredictions = generatePredictions(expenseTrend, periods);
      const savingsPredictions = incomePredictions.map((income,i)=>income-expensePredictions[i]);
      setPredictionData({ labels: predictionLabels, incomePredictions, expensePredictions, savingsPredictions });
    } else { setPredictionData(null); }
  }

  const chartConfig = {
    backgroundGradientFrom: '#fff',
    backgroundGradientTo: '#fff',
    color: (opacity = 1) => `rgba(0,86,210,${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.6,
    decimalPlaces: 0,
    propsForDots: { r:'4', strokeWidth:'2' },
  };


  const formatCurrency = (amount) => `Rs ${Math.round(amount).toLocaleString('en-IN')}`;

  const getTimeFrameTitle = () => {
    switch (timeFrame) {
      case 'weekly': return 'Weekly Trends';
      case 'monthly': return 'Monthly Trends';
      case 'yearly': return 'Yearly Trends';
      default: return 'Financial Trends';
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#00aaff" barStyle="light-content" />
      {/* Top Bar */}
      <View style={styles.titleBar}>
        <View style={styles.headerContent}>
          <Text style={styles.screenTitle}>Insights</Text>
          <TouchableOpacity onPress={fetchFinancialData}>
            <MaterialIcons name="refresh" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'trends' && styles.activeTab]}
          onPress={() => setActiveTab('trends')}
        >
          <MaterialIcons name="trending-up" size={20} color={activeTab === 'trends' ? '#fff' : '#8E8E93'} />
          <Text style={[styles.tabText, activeTab === 'trends' && styles.activeTabText]}>Trends</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'predictions' && styles.activeTab]}
          onPress={() => setActiveTab('predictions')}
        >
          <MaterialIcons name="analytics" size={20} color={activeTab === 'predictions' ? '#fff' : '#8E8E93'} />
          <Text style={[styles.tabText, activeTab === 'predictions' && styles.activeTabText]}>Predictions</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>

{loading ? (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#00aaff" />
    <Text style={styles.loadingText}>Analyzing your financial data...</Text>
  </View>
) : activeTab === 'trends' ? (
  <>
    {/* Time Frame Selector */}
    <View style={styles.controlPanel}>
      <Text style={styles.sectionTitle}>Time Frame</Text>
      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={timeFrame}
          onValueChange={(value) => setTimeFrame(value)}
          mode="dropdown"
          style={styles.picker}
        >
          <Picker.Item label="Weekly View" value="weekly" />
          <Picker.Item label="Monthly View" value="monthly" />
          <Picker.Item label="Yearly View" value="yearly" />
        </Picker>
      </View>
    </View>

    {/* Trends Chart */}
    <Text style={styles.sectionTitle}>{getTimeFrameTitle()}</Text>

    {trendData && trendData.labels?.length > 0 ? (
      <View style={styles.chartContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <LineChart
            data={{
              labels: trendData.labels,
              datasets: [
                { data: trendData.incomeTrend.map(d => parseFloat(d.toFixed(2))), color: () => '#34C759', strokeWidth: 3 },
                { data: trendData.expenseTrend.map(d => parseFloat(d.toFixed(2))), color: () => '#FF3B30', strokeWidth: 3 },
                { data: trendData.savingsTrend.map(d => parseFloat(d.toFixed(2))), color: () => '#00aaff', strokeWidth: 3 },
              ],
            }}
            width={Math.max(screenWidth - 40, trendData.labels.length * 60)}
            height={256}
            chartConfig={chartConfig}
            bezier
            style={styles.chart}
            withVerticalLines={true}
            withHorizontalLines={true}
          />
        </ScrollView>

        <Text style={styles.dateRangeText}>Data from {dateRange}</Text>

        {/* Legend */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#34C759' }]} />
            <Text style={styles.legendText}>Income</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#FF3B30' }]} />
            <Text style={styles.legendText}>Expenses</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#00aaff' }]} />
            <Text style={styles.legendText}>Savings</Text>
          </View>
        </View>

        {/* Summary Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#34C759' }]}>
              {formatCurrency(trendData.incomeTrend.reduce((a, b) => a + b, 0))}
            </Text>
            <Text style={styles.statLabel}>Total Income</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#FF3B30' }]}>
              {formatCurrency(trendData.expenseTrend.reduce((a, b) => a + b, 0))}
            </Text>
            <Text style={styles.statLabel}>Total Expenses</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: trendData.savingsTrend.reduce((a, b) => a + b, 0) >= 0 ? '#00aaff' : '#FF3B30' }]}>
              {formatCurrency(trendData.savingsTrend.reduce((a, b) => a + b, 0))}
            </Text>
            <Text style={styles.statLabel}>Net Savings</Text>
          </View>
        </View>
      </View>
    ) : (
      <View style={styles.noDataContainer}>
        <MaterialIcons name="show-chart" size={50} color="#E5E5EA" />
        <Text style={styles.noDataText}>Not enough data for trends</Text>
        <Text style={styles.noDataSubtext}>Add more transactions to see insights</Text>
      </View>
    )}
  </>
) : (
  /* PREDICTIONS TAB */
  <>
    <View style={styles.controlPanel}>
      <Text style={styles.sectionTitle}>Forecast Period</Text>
      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={forecastPeriod}
          onValueChange={(value) => setForecastPeriod(value)}
          mode="dropdown"
          style={styles.picker}
        >
          <Picker.Item label="1 Week" value="1 week" />
          <Picker.Item label="2 Weeks" value="2 weeks" />
          <Picker.Item label="1 Month" value="1 month" />
          <Picker.Item label="3 Months" value="3 months" />
          <Picker.Item label="6 Months" value="6 months" />
          <Picker.Item label="1 Year" value="1 year" />
          <Picker.Item label="3 Years" value="3 years" />
        </Picker>
      </View>
    </View>

    <Text style={styles.sectionTitle}>{forecastPeriod} Financial Forecast</Text>

    {predictionData && predictionData.labels?.length > 0 ? (
      <View style={styles.chartContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <BarChart
            data={{
              labels: predictionData.labels,
              datasets: [
                { data: predictionData.incomePredictions.map(d => parseFloat(d.toFixed(2))), color: (opacity = 1) => `rgba(52, 199, 89, ${opacity})` },
                { data: predictionData.expensePredictions.map(d => parseFloat(d.toFixed(2))), color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})` },
              ],
            }}
            width={Math.max(screenWidth - 40, predictionData.labels.length * 60)}
            height={256}
            yAxisLabel="Rs "
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(0, 86, 210, ${opacity})`,
              barPercentage: 0.5,
              propsForBackgroundLines: { strokeDasharray: "" },
            }}
            style={styles.chart}
            showValuesOnTopOfBars
            fromZero
            withHorizontalLabels={true}
          />
        </ScrollView>

        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#34C759' }]} />
            <Text style={styles.legendText}>Predicted Income</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#FF3B30' }]} />
            <Text style={styles.legendText}>Predicted Expenses</Text>
          </View>
        </View>

        {/* Prediction Insights */}
        <View style={styles.insightsContainer}>
          <Text style={styles.insightTitle}>Forecast Insights</Text>
          <View style={styles.insightItem}>
            <MaterialIcons 
              name={predictionData.savingsPredictions[0] >= 0 ? "arrow-upward" : "arrow-downward"} 
              size={20} 
              color={predictionData.savingsPredictions[0] >= 0 ? '#34C759' : '#FF3B30'} 
            />
            <Text style={styles.insightText}>
              Next period: {predictionData.savingsPredictions[0] >= 0 ? 'Projected savings of ' : 'Potential deficit of '}
              <Text style={{ fontWeight: 'bold', color: predictionData.savingsPredictions[0] >= 0 ? '#34C759' : '#FF3B30' }}>
                {formatCurrency(Math.abs(predictionData.savingsPredictions[0]))}
              </Text>
            </Text>
          </View>

          <View style={styles.insightItem}>
            <MaterialIcons 
              name="trending-up" 
              size={20} 
              color={predictionData.incomePredictions[predictionData.incomePredictions.length-1] > predictionData.incomePredictions[0] ? '#34C759' : '#FF3B30'} 
            />
            <Text style={styles.insightText}>
              Income trend: {predictionData.incomePredictions[predictionData.incomePredictions.length-1] > predictionData.incomePredictions[0] ? 'Increasing' : 'Decreasing'}
            </Text>
          </View>

          <View style={styles.insightItem}>
            <MaterialIcons name="lightbulb-outline" size={20} color="#FF9500" />
            <Text style={styles.insightText}>
              Recommendation: {predictionData.savingsPredictions.reduce((a, b) => a + b, 0) >= 0 
                ? 'Maintain your current spending habits' 
                : 'Consider reducing discretionary expenses'}
            </Text>
          </View>
        </View>
      </View>
    ) : (
      <View style={styles.noDataContainer}>
        <MaterialIcons name="analytics" size={50} color="#E5E5EA" />
        <Text style={styles.noDataText}>Not enough data for predictions</Text>
        <Text style={styles.noDataSubtext}>Add at least 3 months of data for accurate forecasts</Text>
      </View>
    )}
  </>
)}

      </ScrollView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    // paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    backgroundColor: '#ffffffff',
  },
  titleBar: {
    backgroundColor: '#00aaff',
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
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
  tabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 15,
    paddingHorizontal: 20,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginHorizontal: 5,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  
  activeTab: {
    backgroundColor: '#00aaff',
    borderColor: '#00aaff',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
    color: '#8E8E93',
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 20,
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
  controlPanel: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00aaff',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginHorizontal: 20,
  },
  picker: {
    height: 50,
    width: '100%',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  chart: {
    borderRadius: 8,
    marginBottom: 15,
  },
  dateRangeText: {
  fontSize: 14,
  color: '#00aaff',
  textAlign: 'center',
  marginBottom: 10,
},

  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
    marginBottom: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 5,
  },
  legendText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
  },
  insightsContainer: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00aaff',
    marginBottom: 10,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  insightText: {
    flex: 1,
    marginLeft: 10,
    color: '#333',
    lineHeight: 20,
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