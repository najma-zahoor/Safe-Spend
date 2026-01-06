import { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
} from "firebase/auth";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [userLoaded, setUserLoaded] = useState(false);
  const navigation = useNavigation();
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Check if user's email is verified
        if (user.emailVerified) {
          // Update Firestore to reflect verified status
          try {
            await setDoc(
              doc(db, "users", user.uid),
              { emailVerified: true },
              { merge: true }
            );
          } catch (error) {
            console.error("Error updating emailVerified status:", error);
          }
          
          setUserLoaded(true);
          setLoading(false);
          navigation.reset({
            index: 0,
            routes: [{ name: "HomeScreen" }],
          });
        } else {
          // User is signed in but email not verified
          // Sign them out and show message
          await signOut(auth);
          Alert.alert(
            "Email Not Verified",
            "Please verify your email before logging in. Check your inbox for the verification link."
          );
        }
      } else {
        setUserLoaded(false);
      }
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing fields", "Please enter both email and password");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Invalid Email", "Please enter a valid email address");
      return;
    }

    try {
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(
        auth, 
        email.trim(), 
        password
      );
      const loggedInUser = userCredential.user;

      // Check if email is verified
      if (!loggedInUser.emailVerified) {
        // Sign out the user
        await signOut(auth);
        
        Alert.alert(
          "Email Not Verified",
          "Your email address is not verified. Would you like us to send a new verification email?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Send Email",
              onPress: async () => {
                try {
                  await sendEmailVerification(loggedInUser);
                  Alert.alert(
                    "Verification Email Sent",
                    "Please check your inbox and click the verification link."
                  );
                } catch (error) {
                  Alert.alert("Error", "Failed to send verification email. Please try again.");
                }
              },
            },
          ]
        );
        setLoading(false);
        return;
      }

      // User is verified, update Firestore
      try {
        await setDoc(
          doc(db, "users", loggedInUser.uid),
          {
            email: loggedInUser.email,
            emailVerified: true,
            lastLoginAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (error) {
        console.error("Error updating user data:", error);
      }

      // Navigation will be handled by onAuthStateChanged
    } catch (error) {
      setLoading(false);
      console.error("Login error:", error);
      
      let errorMessage = "Login failed. Please try again.";
      
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = "No account found with this email address.";
          break;
        case 'auth/wrong-password':
          errorMessage = "Incorrect password. Please try again.";
          break;
        case 'auth/invalid-email':
          errorMessage = "Please enter a valid email address.";
          break;
        case 'auth/user-disabled':
          errorMessage = "This account has been disabled.";
          break;
        case 'auth/too-many-requests':
          errorMessage = "Too many failed attempts. Please try again later.";
          break;
        case 'auth/network-request-failed':
          errorMessage = "Network error. Please check your connection.";
          break;
        case 'auth/invalid-credential':
          errorMessage = "Invalid email or password.";
          break;
      }
      
      Alert.alert("Login Failed", errorMessage);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require("./../../assets/images/safespend.png")}
          style={styles.logo}
        />
        <Text style={styles.title}>Login Here!</Text>

        <View style={styles.inputWrapper}>
          <Image
            source={require("./../../assets/images/email icon.png")}
            style={styles.icon}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#A9A9A9"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            editable={!loading}
          />
        </View>

        <View style={styles.inputWrapper}>
          <Image
            source={require("./../../assets/images/password-email.png")}
            style={styles.icon}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#A9A9A9"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!passwordVisible}
            editable={!loading}
          />
          <TouchableOpacity 
            onPress={() => setPasswordVisible(!passwordVisible)}
            disabled={loading}
          >
            <Feather
              name={passwordVisible ? "eye" : "eye-off"} 
              size={20}
              color="#00aaff"
            />
          </TouchableOpacity>
        </View>
        
        <View style={{ height: 10 }} />
        
        <TouchableOpacity
          style={styles.footerAlt}
          onPress={() => navigation.navigate("ForgotPassword")}
          disabled={loading}
        >
          <Text style={styles.Button}>Forgot Password?</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Login</Text>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("CreateNewAccountScreen")}
            disabled={loading}
          >
            <Text style={styles.Button}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footerAlt}>
          <Text style={styles.footerText}>Or </Text>
          <TouchableOpacity 
            onPress={() => navigation.navigate("AuthScreen")}
            disabled={loading}
          >
            <Text style={styles.Button}>Login with Phone</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  logo: {
    width: 150,
    height: 150,
    resizeMode: "contain",
    marginBottom: 10,
    borderRadius: 70,
  },
  title: {
    fontSize: 24,
    color: "#00aaff",
    fontWeight: "bold",
    marginBottom: 20,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 12,
    marginBottom: 15,
    width: "100%",
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333333",
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
    tintColor: "#00aaff",
  },
  button: {
    width: "100%",
    height: 50,
    backgroundColor: "#00aaff",
    borderRadius: 8,
    marginTop: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  buttonDisabled: {
    backgroundColor: "#cccccc",
  },
  footer: {
    flexDirection: "row",
    marginTop: 20,
  },
  footerText: {
    fontSize: 14,
    color: "#333",
  },
  Button: {
    fontSize: 14,
    color: "#00aaff",
    fontWeight: "bold",
  },
  footerAlt: {
    flexDirection: "row",
    marginTop: 10,
    alignItems: "center",
  },
});