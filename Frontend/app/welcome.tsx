import React, { useEffect, useState } from "react";
import { Text, View, TouchableOpacity, Image, ActivityIndicator, Platform } from "react-native";
import { Alert } from "../utils/alert";
// Fix: Use 'react-native-safe-area-context' to resolve the deprecation warning
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "../utils/secureStore";
import { useDispatch } from "react-redux";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";

// global.css is imported in _layout.tsx, do not import it here
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import { IS_FDROID } from "../constants/build";
import { AuthGoogleSignIn } from "../api/apiCall";
import { DataManager } from "../utils/DataManager";
import { setUser } from "../store/reducer";

WebBrowser.maybeCompleteAuthSession();

// Night sky: [left %, top %, size, opacity]
const STARS = [
  [8, 6, 2, 0.5], [24, 11, 1.5, 0.4], [41, 4, 2, 0.6], [63, 9, 1.5, 0.4], [79, 5, 2.5, 0.8], [92, 13, 2, 0.5],
  [14, 20, 2.5, 0.7], [5, 31, 1.5, 0.5], [22, 28, 2, 0.4], [76, 22, 1.5, 0.5], [88, 27, 2.5, 0.8], [95, 38, 1.5, 0.5],
  [10, 44, 2, 0.4], [84, 47, 1.5, 0.4], [4, 57, 2, 0.4], [93, 60, 2, 0.4],
] as const;

export default function Welcome() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Web Google Auth (expo-auth-session) - FIX redirect_uri_mismatch
  // On web we must use window.location.origin (no proxy), on native we use expo proxy
  const redirectUri = makeRedirectUri({
    scheme: "async",
    // Web: http://localhost:8081, Production web: https://your-vercel-domain.vercel.app
    // Native proxy: https://auth.expo.io/@narendra78/async
  });
  const webClientIdReal = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const [webRequest, webResponse, webPromptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientIdReal || "dummy.apps.googleusercontent.com",
    iosClientId: process.env.EXPO_PUBLIC_IOS_CLIENT_ID || undefined,
    androidClientId: process.env.EXPO_PUBLIC_ANDROID_CLIENT_ID || undefined,
    webClientId: webClientIdReal || "dummy.apps.googleusercontent.com",
    redirectUri,
  });

  // Handle web auth response
  const handleWebGoogleSuccess = async (idToken: string) => {
    try {
      const result = await AuthGoogleSignIn(idToken);
      await SecureStore.setItemAsync("authToken", result.token);
      await SecureStore.setItemAsync("userProfile", JSON.stringify(result.user));
      dispatch(setUser({ user: result.user, token: result.token }));
      await DataManager.prefetchUserData(result.user);
      if (result.user.role === "TEACHER") router.replace("/admin");
      else router.replace("/user/home");
    } catch (e: any) {
      Alert.alert("Google Sign-In Failed", e.message || "Something went wrong");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (!webResponse) return;
    if (webResponse.type === "success") {
      const idToken = (webResponse as any).params?.id_token || (webResponse as any).authentication?.idToken;
      if (idToken) {
        handleWebGoogleSuccess(idToken);
        return;
      }
    }
    if (webResponse.type === "error") {
      Alert.alert("Google Sign-In Failed", "Web authentication failed");
    }
    setIsGoogleLoading(false); // error, or the popup was closed
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per response
  }, [webResponse]);

  // Google Sign-In Configuration is managed securely and centrally in _layout.tsx

  const onGoogleButtonPress = async () => {
    if (Platform.OS === 'web') {
      if (!webClientIdReal) {
        Alert.alert("Not configured", "Google Sign-In not configured on web (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID missing). Use email login or contact admin.");
        return;
      }
      if (!webRequest) {
        Alert.alert("Loading", "Google auth not ready, please try again");
        return;
      }
      console.log("Web redirectUri:", redirectUri);
      setIsGoogleLoading(true);
      try {
        await webPromptAsync();
      } catch (e: any) {
        Alert.alert("Error", e.message || "Failed to start web sign-in");
        setIsGoogleLoading(false);
      }
      return;
    }
    setIsGoogleLoading(true);
    try {
      // 1. Ensure Google Play Services are available (Android specific)
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices();
      }
      
      // 2. Wipe existing local authentications to force account picker
      try { await GoogleSignin.signOut(); } catch {}
      
      // 3. Trigger authentications overlay
      const userInfo = await GoogleSignin.signIn();
      if (userInfo.type === "cancelled") return;

      // Fix: Robust fallback extraction supporting both flattened and nested response schemas
      const responseData = userInfo as any;
      const idToken = responseData?.idToken || responseData?.data?.idToken;

      if (idToken) {
        // 4. Validate token string on Render Node.js backend 
        const result = await AuthGoogleSignIn(idToken);

        // 5. Commit backend details into encrypted device storage and state
        await SecureStore.setItemAsync("authToken", result.token);
        await SecureStore.setItemAsync("userProfile", JSON.stringify(result.user));
        dispatch(setUser({ user: result.user, token: result.token }));

        // 6. Pre-fetch user notes/assignments data local cache storage layers
        await DataManager.prefetchUserData(result.user);

        // 7. Route based on role configuration mappings
        if (result.user.role === "TEACHER") {
          router.replace("/admin");
        } else {
          router.replace("/user/home");
        }
      } else {
        // Safe alert fallback to catch structural anomalies without breaking native side
        Alert.alert(
          "Authentication Error", 
          "Failed to retrieve secure tokens from Google payload structure."
        );
      }
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }
      if (error.code === statusCodes.IN_PROGRESS) {
        return;
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert("Error", "Google Play Services are unavailable or outdated.");
        return;
      }
      
      Alert.alert(
        "Google Sign-In Failed", 
        error.message || "Something went wrong during authentication."
      );
      console.log("Error code:", error.code);
      console.log("Error message:", error.message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#020B2E" }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#020B2E", "#051A55", "#0A2F8A"]}
        locations={[0, 0.55, 1]}
        style={{ flex: 1 }}
      >
        {STARS.map(([left, top, size, opacity]) => (
          <View
            key={`${left}-${top}`}
            style={{
              position: "absolute", left: `${left}%`, top: `${top}%`,
              width: size, height: size, borderRadius: size, backgroundColor: "#FFFFFF", opacity,
            }}
          />
        ))}
        <SafeAreaView style={{ flex: 1 }}>
          <View className="flex-1 items-center justify-center px-6 w-full max-w-xl mx-auto">
            <Image source={require("../assets/images/splash-logo.png")} style={{ width: 104, height: 104 }} />
            <Text className="text-4xl font-bold text-white mt-4">ASync</Text>

            <Text className="text-3xl font-bold text-white text-center leading-10 mt-8">
              {"Never miss an\nassignment again"}
            </Text>
            <Text className="text-base text-blue-100/70 text-center leading-6 mt-5 max-w-xs">
              Track deadlines, organize notes and stay on top of your grades.
            </Text>

            <View className="w-full max-w-sm mt-14">
              {IS_FDROID ? (
                <TouchableOpacity
                  onPress={() => router.push("/auth/signin")}
                  activeOpacity={0.9}
                  className="bg-white items-center rounded-2xl py-4"
                >
                  <Text className="text-gray-900 font-bold text-lg">Sign in with email</Text>
                </TouchableOpacity>
              ) : (
              <TouchableOpacity
                onPress={onGoogleButtonPress}
                disabled={isGoogleLoading}
                activeOpacity={0.9}
                className="bg-white flex-row items-center justify-center rounded-2xl py-4 shadow-lg"
                style={Platform.select({ web: { boxShadow: "0 8px 20px rgba(0,0,0,0.3)" } as any, default: { elevation: 8 } })}
              >
                {isGoogleLoading ? (
                  <View className="flex-row items-center justify-center">
                    <ActivityIndicator size="small" color="#2563eb" />
                    <Text className="text-gray-900 font-bold text-lg ml-3">
                      Signing in...
                    </Text>
                  </View>
                ) : (
                  <>
                    <View className="mr-3">
                      <Image
                        source={require("../assets/images/google-logo.png")}
                        style={{ width: 20, height: 20 }}
                        resizeMode="contain"
                      />
                    </View>

                    <Text className="text-gray-900 font-bold text-lg">
                      Sign in with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              )}
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
