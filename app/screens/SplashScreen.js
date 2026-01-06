import { useEffect } from "react";
import { View, Image, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Asset } from "expo-asset";

export default function SplashScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    let timer;

    async function loadResourcesAndNavigate() {
      await Asset.loadAsync(require("./../../assets/images/safespend.png")); 
      timer = setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: "LoginScreen" }],
        });
      }, 500);
    }

    loadResourcesAndNavigate();
    return () => clearTimeout(timer);
  }, [navigation]); 

  return (
    <View style={styles.splashContainer}>
      <Image 
        source={require("./../../assets/images/safespend.png")} 
        style={styles.logo} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
  },
  logo: {
    width: 300,
    height: 300,
    resizeMode: "contain",
  },
});
