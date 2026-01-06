import React, { useState } from "react";
import { 
  StyleSheet, 
  Text, 
  TextInput, 
  View, 
  TouchableOpacity, 
  Alert, 
  SafeAreaView, 
  KeyboardAvoidingView, 
  ScrollView, 
  Platform, 
  TouchableWithoutFeedback, 
  Image,
  Keyboard, 
  ActivityIndicator
} from "react-native";
import { Feather } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import { createUserWithEmailAndPassword, sendEmailVerification, signOut } from "firebase/auth";
import { auth, db } from "../firebaseConfig"; 
import { doc, setDoc } from "firebase/firestore"; 

export default function CreateNewAccountScreen() {
  const navigation = useNavigation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const isStrongPassword = (password) => {
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const isLongEnough = password.length >= 8;

    return (
      hasUpperCase &&
      hasLowerCase &&
      hasNumber &&
      hasSpecialChar &&
      isLongEnough
    );
  };

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateUsername = (username) => {
    return username.trim().length >= 3 && username.trim().length <= 20;
  };

  const handleSignUp = async () => {
    // Input validation
    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill all the fields.");
      return;
    }

    if (!validateUsername(username)) {
      Alert.alert("Error", "Username must be between 3 and 20 characters.");
      return;
    }

    if (!validateEmail(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address.");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match.");
      return;
    }

    if (!isStrongPassword(password)) {
      Alert.alert(
        "Weak Password",
        "Password must be at least 8 characters and include:\n• Uppercase letter\n• Lowercase letter\n• Number\n• Special character"
      );
      return;
    }

    setLoading(true);

    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        email.trim(), 
        password
      );
      const user = userCredential.user;

      // Send email verification first
      await sendEmailVerification(user);

      // Store additional user data
      await setDoc(doc(db, "users", user.uid), { 
        username: username.trim(),
        createdAt: new Date().toISOString(),
        emailVerified: false,
      });

      // Sign out user to prevent auto-login without verification
      await signOut(auth);

      Alert.alert(
        "Account Created", 
        "Your account has been created successfully! Please check your email and click the verification link before logging in.",
        [
          { 
            text: "OK", 
            onPress: () => navigation.navigate("LoginScreen")
          }
        ]
      );

    } catch (error) {
      console.error("Signup error:", error);
      
      let errorMessage = "Unable to create account. Please try again.";
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = "An account with this email already exists.";
          break;
        case 'auth/invalid-email':
          errorMessage = "Please enter a valid email address.";
          break;
        case 'auth/operation-not-allowed':
          errorMessage = "Email/password accounts are not enabled.";
          break;
        case 'auth/weak-password':
          errorMessage = "Please choose a stronger password.";
          break;
        case 'auth/network-request-failed':
          errorMessage = "Network error. Please check your connection.";
          break;
        case 'auth/too-many-requests':
          errorMessage = "Too many failed attempts. Please try again later.";
          break;
        case 'permission-denied':
        case 'insufficient-permissions':
          errorMessage = "Database configuration error. Please contact support.";
          break;
      }
      
      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            contentContainerStyle={styles.scrollView}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.inner}>
              <Image
                source={require("./../../assets/images/safespend.png")}
                style={styles.logo}
              />
              <Text style={styles.title}>Create Account!</Text>

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Image
                    source={require("./../../assets/images/username icon.png")}
                    style={styles.inputicon}
                  />
                  <TextInput
                    placeholder="Username"
                    placeholderTextColor="#A9A9A9"
                    style={styles.input}
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    value={username}
                    onChangeText={setUsername}
                    returnKeyType="next"
                    editable={!loading}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Image
                    source={require("./../../assets/images/email icon.png")}
                    style={styles.icon}
                  />
                  <TextInput
                    placeholder="Email"
                    placeholderTextColor="#A9A9A9"
                    style={styles.input}
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                    returnKeyType="next"
                    editable={!loading}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Image
                    source={require("./../../assets/images/password-email.png")}
                    style={styles.icon}
                  />
                  <TextInput
                    placeholder="Password"
                    placeholderTextColor="#A9A9A9"
                    style={styles.input}
                    secureTextEntry={!passwordVisible}
                    value={password}
                    onChangeText={setPassword}
                    returnKeyType="next"
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setPasswordVisible(!passwordVisible)}
                    disabled={loading}
                  >
                    <Feather
                      name={passwordVisible ? "eye-off" : "eye"}
                      size={18}
                      color="#00aaff"
                      style={styles.eyeIcon}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputWrapper}>
                  <Image
                    source={require("./../../assets/images/password-email.png")}
                    style={styles.icon}
                  />
                  <TextInput
                    placeholder="Confirm Password"
                    placeholderTextColor="#A9A9A9"
                    style={styles.input}
                    secureTextEntry={!confirmPasswordVisible}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    returnKeyType="done"
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                    disabled={loading}
                  >
                    <Feather
                      name={confirmPasswordVisible ? "eye-off" : "eye"}
                      size={18}
                      color="#00aaff"
                      style={styles.eyeIcon}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.signUpButton, loading && styles.signUpButtonDisabled]} 
                onPress={handleSignUp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.signUpButtonText}>Sign Up</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <TouchableOpacity 
                  onPress={() => navigation.navigate("LoginScreen")}
                  disabled={loading}
                >
                  <Text style={styles.footerLink}>Log In</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  inner: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center", 
  },
  logo: {
    width: 150,
    height: 150,
    resizeMode: "contain",
    borderRadius: 70,
    marginBottom: 10,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
    tintColor: "#00aaff"
  },
  inputicon: {
    width: 20,
    height: 20,
    marginRight: 10,
    tintColor: "#00aaff"
  },
  eyeIcon: {
    width: 20,
    height: 20,
    marginLeft: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00aaff",
    marginBottom: 30,
    textAlign: "center",
  },
  inputContainer: {
    width: "100%",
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
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333333",
  },
  signUpButton: {
    backgroundColor: "#00aaff",
    borderRadius: 8,
    width: "100%",
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  signUpButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  signUpButtonDisabled: {
    backgroundColor: "#cccccc",
  },
  footer: {
    flexDirection: "row",
    marginTop: 20,
    justifyContent: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#666666",
  },
  footerLink: {
    fontSize: 14,
    color: "#00aaff",
    fontWeight: "bold",
  },
});