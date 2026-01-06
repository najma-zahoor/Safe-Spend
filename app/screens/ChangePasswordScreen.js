import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

// IMPORTANT: import `auth` from your firebaseConfig (most apps export it).
// If you don't export it, replace this import with `import { getAuth } from "firebase/auth"`
// and use `const auth = getAuth();`
import { auth } from "../firebaseConfig";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  signOut,
} from "firebase/auth";

export default function ChangePasswordScreen() {
  const navigation = useNavigation();
  const user = auth?.currentUser;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!user) {
      setError("No authenticated user found. Please log in again.");
      return;
    }

    // Make sure the user actually signed up with email/password.
    const hasPasswordProvider = user.providerData?.some(
      (p) => p.providerId === "password"
    );

    if (!hasPasswordProvider) {
      // If user logged in with Google/Facebook etc, email/password reauth isn't available.
      // Suggest a safer alternative: send reset-email or reauthenticate via the provider.
      setError(
        "This account does not use an email/password sign-in. Use 'Forgot password' to reset via email or reauthenticate with the original provider (Google/Facebook)."
      );
      return;
    }

    setLoading(true);

    try {
      // Reauthenticate first (required for updatePassword)
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Now updatePassword
      await updatePassword(user, newPassword);

      // Optional: sign the user out so they must log back in with the new password
      await signOut(auth);

      setSuccess("Password updated successfully. Please sign in with your new password.");
      // Navigate to Login screen
      navigation.reset({
        index: 0,
        routes: [{ name: "LoginScreen" }],
      });
    } catch (err) {
      console.log("Change password error:", err);
      // Friendly messages for common codes
      switch (err.code) {
        case "auth/wrong-password":
          setError("The current password is incorrect.");
          break;
        case "auth/weak-password":
          setError("The new password is too weak. Choose a longer password.");
          break;
        case "auth/too-many-requests":
          setError("Too many attempts. Try again later.");
          break;
        case "auth/requires-recent-login":
          // Shouldn't happen since we reauthenticated explicitly, but handle anyway
          setError("Please sign in again and try changing your password.");
          break;
        default:
          // Fallback: show the message but also log the code in console for debugging
          setError(err.message || "Something went wrong. Please try again.");
          break;
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Change Password</Text>

      <View style={styles.inputWrapper}>
        <TextInput
          placeholder="Current Password"
          placeholderTextColor="#A9A9A9"
          style={styles.input}
          secureTextEntry={!showCurrent}
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowCurrent((s) => !s)}>
          <Ionicons name={showCurrent ? "eye" : "eye-off"} size={22} color="#00aaff" />
        </TouchableOpacity>
      </View>

      <View style={styles.inputWrapper}>
        <TextInput
          placeholder="New Password"
          placeholderTextColor="#A9A9A9"
          style={styles.input}
          secureTextEntry={!showNew}
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowNew((s) => !s)}>
          <Ionicons name={showNew ? "eye" : "eye-off"} size={22} color="#00aaff" />
        </TouchableOpacity>
      </View>

      <View style={styles.inputWrapper}>
        <TextInput
          placeholder="Confirm Password"
          placeholderTextColor="#A9A9A9"
          style={styles.input}
          secureTextEntry={!showConfirm}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowConfirm((s) => !s)}>
          <Ionicons name={showConfirm ? "eye" : "eye-off"} size={22} color="#00aaff" />
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {success ? <Text style={styles.successText}>{success}</Text> : null}

      <TouchableOpacity
        style={[styles.submitButton, loading ? { opacity: 0.6 } : {}]}
        onPress={handleChangePassword}
        disabled={loading}
      >
        {loading ? <ActivityIndicator /> : <Text style={styles.submitButtonText}>Update Password</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#00aaff",
    marginBottom: 20,
  },
  inputWrapper: {
    width: "100%",
    position: "relative",
    marginBottom: 16,
  },
  input: {
    width: "100%",
    backgroundColor: "#f0f0f0",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 16,
    color: "#333",
  },
  eyeIcon: {
    position: "absolute",
    right: 15,
    top: "35%",
  },
  errorText: {
    color: "red",
    fontSize: 14,
    marginBottom: 10,
    textAlign: "center",
  },
  successText: {
    color: "#00aaff",
    fontSize: 14,
    marginBottom: 10,
    textAlign: "center",
  },
  submitButton: {
    backgroundColor: "#00aaff",
    borderRadius: 10,
    width: "100%",
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 10,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ffffff",
  },
});
