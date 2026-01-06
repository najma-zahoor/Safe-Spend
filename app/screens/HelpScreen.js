import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export default function HelpScreen (){
  const navigation = useNavigation();
  const faqs = [
    {
      question: "How do I add an expense?",
      answer: "Go to the Report Screen. Select income or expense, enter details, and save."
    },
    {
      question: "How can I set a savings goal?",
      answer: "In saving Screen, enter goal amount and category, then add and manage goals."
    },
    {
    question: "How do I change my password?",
    answer: "Go to the Profile Screen, then click on password. Enter new password and submit it."
  },
    
  ];

  const contactSupport = () => {
    Linking.openURL('mailto:support@financeapp.com?subject=Help Request');
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.headerContent}>
         
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
         <Text style={styles.screenTitle}>Help</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {faqs.map((item, index) => (
          <View key={index} style={styles.faqItem}>
            <Text style={styles.question}>Q: {item.question}</Text>
            <Text style={styles.answer}>A: {item.answer}</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Still Need Help?</Text>
        <TouchableOpacity style={styles.contactButton} onPress={contactSupport}>
          <MaterialIcons name="email" size={24} color="white" />
          <Text style={styles.contactButtonText}>Contact Support</Text>
        </TouchableOpacity>

        <Text style={styles.version}>App Version 1.0.0</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 15,
    color: '#00aaff'
  },
  faqItem: {
    marginBottom: 20,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  question: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#2c3e50'
  },
  answer: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 20
  },
  contactButton: {
    flexDirection: 'row',
    backgroundColor: '#00aaff',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30
  },
  contactButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10
  },
  version: {
    textAlign: 'center',
    color: '#95a5a6',
    marginTop: 20
  }
});