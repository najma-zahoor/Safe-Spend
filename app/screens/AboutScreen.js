import React from "react";
import { View, Text, Linking, StyleSheet,TouchableOpacity, ScrollView } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

export default function AboutScreen() {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.headerContent}>
           <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={28} color="#fff" />
                  </TouchableOpacity>
          <Text style={styles.screenTitle}>About</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* App Information */}
        <View style={styles.section}>
          
          <Text style={styles.sectionTitle}>Personal Finance Manager</Text>
          <Text style={styles.sectionText}>
            Take complete control of your finances with our comprehensive money management solution.
            Track expenses, manage budgets, and achieve your financial goals.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Features</Text>
          
          <View style={styles.featureCard}>
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <MaterialIcons name="attach-money" size={24} color="#00aaff" />
              </View>
              <Text style={styles.featureText}>Track income and expenses</Text>
            </View>
            
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <MaterialIcons name="account-balance-wallet" size={24} color="#00aaff" />
              </View>
              <Text style={styles.featureText}>Budget planning tools</Text>
            </View>
            
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <MaterialIcons name="savings" size={24} color="#00aaff" />
              </View>
              <Text style={styles.featureText}>Savings goals tracking</Text>
            </View>
            
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <MaterialIcons name="insights" size={24} color="#00aaff" />
              </View>
              <Text style={styles.featureText}>Financial insights and reports</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Version Information</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>Current Version: 1.0.0</Text>
            <Text style={styles.infoText}>Last Updated: June 2023</Text>
          </View>
        </View>

        {/* Developer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Us</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>Developed by SafeSpend Team</Text>
  <Text
      style={[styles.infoText, { color: "#00aaffS", textDecorationLine: "underline" }]}
      onPress={() =>
        Linking.openURL("mailto:support@financeapp.com?subject=Help Request")
      }
    >
      Email: support@financeapp.com </Text>            
      <Text style={styles.infoText}>Support: support@safespend.com</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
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
    paddingBottom: 20,
  },
  section: {
    marginBottom: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00aaff',
    marginBottom: 15,
    textAlign: 'center',
  },
  sectionText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 5,
  },
  featureCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  featureIcon: {
    backgroundColor: '#e6f0ff',
    width: 30,
    height: 30,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  featureText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  infoCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
  },
});