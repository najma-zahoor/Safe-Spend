import { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  backgroundColor,
  Image,
  SafeAreaView,
  StatusBar,
  Platform,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { auth, db } from "../firebaseConfig";
import {
  signOut,
  deleteUser,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { doc, getDoc, deleteDoc, setDoc } from "firebase/firestore";
import { useNavigation } from "@react-navigation/native";

export default function ProfileScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("No Username");
  const [email, setEmail] = useState("No Email");

  const [usernameModalVisible, setUsernameModalVisible] = useState(false);
  const [tempUsername, setTempUsername] = useState("");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordModalPurpose, setPasswordModalPurpose] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            const safeEmail = data.email || currentUser.email || null;
            const safePhone = data.phoneNumber || currentUser.phoneNumber || null;

            setUsername(
              data.username || (safeEmail ? safeEmail.split("@")[0] : safePhone || "No Username")
            );
            setEmail(safeEmail || safePhone || "No Contact Info");
          } else {
            const safeEmail = currentUser.email || null;
            const safePhone = currentUser.phoneNumber || null;
            setUsername(safeEmail ? safeEmail.split("@")[0] : safePhone || "No Username");
            setEmail(safeEmail || safePhone || "No Contact Info");
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const handlePasswordConfirm = async () => {
    if (!user) return;

    try {
      const credential = EmailAuthProvider.credential(user.email, confirmPassword);
      await reauthenticateWithCredential(user, credential);

      if (passwordModalPurpose === "delete") {
        await deleteDoc(doc(db, "users", user.uid));
        await deleteUser(user);
        setShowPasswordModal(false);
        navigation.reset({ index: 0, routes: [{ name: "CreateNewAccountScreen" }] });
      }

      setConfirmPassword("");
      setPasswordModalPurpose(null);
    } catch (error) {
      Alert.alert("Error", error.message);
      setConfirmPassword("");
    }
  };

  const handleNavigation = (screen) => navigation.navigate(screen);

  const confirmAction = (title, message, action) => {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Yes", onPress: action },
    ]);
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.safeContainer}>
        <Text style={styles.screenTitle}>Profile</Text>
        <Text style={styles.infoText}>Please log in to view your profile.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar
        backgroundColor="#00aaff"
        barStyle={Platform.OS === "android" ? "light-content" : "default"}
      />
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Profile</Text>
      </View>

      <View style={styles.avatarWrapper}>
        <Image
          source={require("./../../assets/images/safespend.png")}
          style={styles.avatar}
        />
      </View>

      <View style={styles.profile}>
        <Text style={styles.username}>{username}</Text>
        <Text style={styles.email}>{email}</Text>
      </View>

      <View style={styles.menu}>
        {/* Password menu shown only for email users */}
        {user?.email && (
          <MenuItem
            icon="lock"
            text="Password"
            onPress={() => handleNavigation("ChangePasswordScreen")}
          />
        )}

        <MenuItem
          icon="edit"
          text="Update Username"
          onPress={() => {
            setTempUsername(username);
            setUsernameModalVisible(true);
          }}
        />

        <MenuItem
          icon="attach-money"
          text="Amount"
          onPress={() => handleNavigation("AmountScreen")}
        />
        <MenuItem
          icon="info-outline"
          text="About"
          onPress={() => handleNavigation("AboutScreen")}
        />
        <MenuItem
          icon="help-outline"
          text="Help"
          onPress={() => handleNavigation("HelpScreen")}
        />

        <MenuItem
          icon="logout"
          text="Logout"
          onPress={() =>
            confirmAction("Logout", "Are you sure you want to logout?", async () => {
              try {
                await signOut(auth);
                navigation.navigate("LoginScreen");
              } catch {
                console.error("Error during logout.");
              }
            })
          }
        />

        {/* Delete Account */}
        <MenuItem
          icon="delete"
          text="Delete Account"
          onPress={() => {
            if (user.email) {
              // Email users → require password
              setPasswordModalPurpose("delete");
              setShowPasswordModal(true);
            } else if (user.phoneNumber) {
              // Phone users → delete directly
              confirmAction(
                "Delete Account",
                "Are you sure you want to delete your account?",
                async () => {
                  try {
                    await deleteDoc(doc(db, "users", user.uid));
                    await deleteUser(user);
                    navigation.reset({ index: 0, routes: [{ name: "CreateNewAccountScreen" }] });
                  } catch (error) {
                    Alert.alert("Error", error.message);
                  }
                }
              );
            }
          }}
        />
      </View>

      {/* Username Modal */}
      <Modal
        visible={usernameModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setUsernameModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter new username"
              value={tempUsername}
              onChangeText={setTempUsername}
            />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#00aaff" }]}
                onPress={async () => {
                  if (!tempUsername.trim()) {
                    Alert.alert("Error", "Username cannot be empty.");
                    return;
                  }
                  try {
                    await setDoc(
                      doc(db, "users", user.uid),
                      { username: tempUsername },
                      { merge: true }
                    );
                    setUsername(tempUsername);
                    setUsernameModalVisible(false);
                    Alert.alert("Success", "Username updated successfully.");
                  } catch (error) {
                    Alert.alert("Error", error.message);
                  }
                }}
              >
                <Text style={{ color: "white" }}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#ccc" }]}
                onPress={() => setUsernameModalVisible(false)}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Password Confirm Modal */}
      <Modal
        visible={showPasswordModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {passwordModalPurpose === "delete" ? "Confirm Deletion" : "Confirm Password"}
            </Text>
            <TextInput
              placeholder="Enter Password"
              secureTextEntry
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#ccc" }]}
                onPress={() => setShowPasswordModal(false)}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  { backgroundColor: passwordModalPurpose === "delete" ? "red" : "#00aaff" },
                ]}
                onPress={handlePasswordConfirm}
              >
                <Text style={{ color: "#fff" }}>
                  {passwordModalPurpose === "delete" ? "Delete" : "Confirm"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const MenuItem = ({ icon, text, onPress }) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress}>
    <MaterialIcons name={icon} size={24} color="#00aaff" />
    <Text style={styles.menuText}>{text}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#00aaff",
  },
  topBarTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginLeft: 16,
  },
  avatarWrapper: {
    alignSelf: "center",
    marginVertical: 20,
  },
  avatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor
  },
  profile: {
    alignItems: "center",
    marginBottom: 20,
  },
  username: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
  },
  email: {
    fontSize: 16,
    color: "#555",
    marginTop: 4,
  },
  menu: {
    marginTop: 20,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    marginBottom: 5,
  },
  menuText: {
    marginLeft: 16,
    fontSize: 16,
    color: "#333",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 24,
    width: "85%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 20,
    padding: 12,
    marginBottom: 15,
    fontSize: 15,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
    marginHorizontal: 6,
    marginTop: 10,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  infoText: {
    fontSize: 16,
    color: "#555",
    marginTop: 20,
    textAlign: "center",
  },
});
