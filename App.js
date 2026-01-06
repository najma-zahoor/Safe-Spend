import "react-native-gesture-handler";
import "react-native-reanimated";
import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./app/firebaseConfig";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import CreateNewAccountScreen from "./app/screens/CreateNewAccountScreen";
import LoginScreen from "./app/screens/LoginScreen";
import BudgetScreen from "./app/screens/BudgetScreen";
import HomeScreen from "./app/screens/HomeScreen";
import AboutScreen from "./app/screens/AboutScreen";
import CreateBudgetScreen from "./app/screens/CreateBudgetScreen";
import ExpenseScreen from "./app/screens/ExpenseScreen";
import InsightScreen from "./app/screens/InsightScreen";
import ProfileScreen from "./app/screens/ProfileScreen";
import SavingScreen from "./app/screens/SavingScreen";
import ForgotPassword from "./app/screens/ForgotPassword";
import IncomeList from "./app/screens/IncomeList";
import VisualScreen from "./app/screens/VisualScreen";
import ChangePasswordScreen from "./app/screens/ChangePasswordScreen";
import AmountScreen from "./app/screens/AmountScreen";
import Splash from "./app/screens/SplashScreen";
import HelpScreen from "./app/screens/HelpScreen";
import IncomeScreen from "./app/screens/IncomeScreen";
import AddCategoryScreen from "./app/screens/AddCategoryScreen";
import BudgetType from "./app/screens/BudgetType";
import ReportScreen from "./app/screens/ReportScreen";
import ManageGoals from "./app/screens/ManageGoals";
import AuthScreen from "./app/screens/AuthScreen";
import ExpenseListScreen from "./app/screens/ExpenseListScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  const [loading, setLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState("LoginScreen");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setInitialRoute("HomeScreen");
      } else {
        setInitialRoute("LoginScreen");
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#00aaff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="SplashScreen" component={Splash} />
        <Stack.Screen name="LoginScreen" component={LoginScreen} />
        <Stack.Screen name="CreateNewAccountScreen" component={CreateNewAccountScreen} />
        <Stack.Screen name="HomeScreen" component={HomeScreen} />
        <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
        <Stack.Screen name="SavingScreen" component={SavingScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
        <Stack.Screen name="IncomeList" component={IncomeList} />
        <Stack.Screen name="ExpenseScreen" component={ExpenseScreen} />
        <Stack.Screen name="HelpScreen" component={HelpScreen} />
        <Stack.Screen name="VisualScreen" component={VisualScreen} />
        <Stack.Screen name="AboutScreen" component={AboutScreen} />
        <Stack.Screen name="ChangePasswordScreen" component={ChangePasswordScreen} />
        <Stack.Screen name="InsightScreen" component={InsightScreen} />
        <Stack.Screen name="CreateBudgetScreen" component={CreateBudgetScreen} />
        <Stack.Screen name="BudgetScreen" component={BudgetScreen} />
        <Stack.Screen name="IncomeScreen" component={IncomeScreen} />
        <Stack.Screen name="AmountScreen" component={AmountScreen} />
        <Stack.Screen name="AddCategoryScreen" component={AddCategoryScreen} />
        <Stack.Screen name="BudgetType" component={BudgetType} />
        <Stack.Screen name="ReportScreen" component={ReportScreen} />
        <Stack.Screen name="ManageGoals" component={ManageGoals} />
        <Stack.Screen name="AuthScreen" component={AuthScreen} />
        <Stack.Screen name="ExpenseListScreen" component={ExpenseListScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
