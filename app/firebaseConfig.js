import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  initializeAuth, 
  getAuth, 
  getReactNativePersistence 
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyBhsIh7YkAgDa8NIDD1Jo5lj5Ic-a61qvQ",
  authDomain: "safe-spend-205cd.firebaseapp.com",
  projectId: "safe-spend-205cd",
  storageBucket: "safe-spend-205cd.appspot.com",
  messagingSenderId: "725889375172",
  appId: "1:725889375172:web:171c05d9252881fba76291",
  measurementId: "G-8J3EZX0H6T",
};

// Ensure Firebase App is initialized once
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Ensure Auth is initialized once
let auth;
if (getApps().length === 0) {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} else {
  auth = getAuth(app);
}

const db = getFirestore(app);

export { app, auth, db, firebaseConfig };
