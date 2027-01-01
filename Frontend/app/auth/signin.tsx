import React, { useState, useEffect } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Formik } from "formik";
import * as Yup from "yup";
import { BookOpen, Mail, Lock, Eye, EyeOff } from "lucide-react-native";
import { IS_FDROID } from "../../constants/build";
import { AuthsignIn, AuthGoogleSignIn } from "../../api/apiCall";
import { useDispatch } from "react-redux";
import { setUser } from "../../store/reducer";
import * as SecureStore from "../../utils/secureStore";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { Toast } from "../../components/Toast";
import { DataManager } from "../../utils/DataManager";

WebBrowser.maybeCompleteAuthSession();

// Validation schema
const SignInSchema = Yup.object().shape({
  email: Yup.string()
    .email("Invalid email address")
    .required("Email is required"),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

export default function SignIn() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false); // For email/pass login
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" as "success" | "error" | "info" });

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, visible: false }));
  };

  // Web Google Auth - FIX redirect_uri_mismatch
  const redirectUri = makeRedirectUri({
    scheme: "async",
  });
  const webClientIdReal = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const [webRequest, webResponse, webPromptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientIdReal || "dummy.apps.googleusercontent.com",
    iosClientId: process.env.EXPO_PUBLIC_IOS_CLIENT_ID || undefined,
    androidClientId: process.env.EXPO_PUBLIC_ANDROID_CLIENT_ID || undefined,
    webClientId: webClientIdReal || "dummy.apps.googleusercontent.com",
    redirectUri,
  });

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
      showToast(e.message || "Something went wrong", "error");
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
      showToast("Web authentication failed", "error");
    }
    setIsGoogleLoading(false); // error, or the popup was closed
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per response
  }, [webResponse]);

  useEffect(() => {
    // Configuration moved to _layout.tsx
  }, []);

  // --- Email/Password Sign-In Handler ---
  const handleSignIn = async (
    values: { email: string; password: string },
    setErrors: (errors: { [key: string]: string }) => void
  ) => {
    setIsLoading(true);

    try {
      const result = await AuthsignIn(values);
      await SecureStore.setItemAsync("authToken", result.token);
      await SecureStore.setItemAsync("userProfile", JSON.stringify(result.user));
      // 🔥 MODIFICATION: Pass the token to the setUser action
      dispatch(setUser({ user: result.user, token: result.token }));
      
      // Pre-fetch data for instant load on next screens
      await DataManager.prefetchUserData(result.user);

      // await showLoginNotification(result.user.name);
      // Redirect based on user role
      if (result.user.role === "TEACHER") {
        router.replace("/admin");
      } else {
        router.replace("/user/home");
      }
    } catch (e: any) {
      const errorMsg =
        e.response?.data?.message || e.message || "Something went wrong";

      // Show error as toast for better UX
      showToast(errorMsg, "error");
      setErrors({ general: errorMsg });
      console.log("SignIn Error:", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Google Sign-In Handler ---
  // --- Google Sign-In Handler ---
  // --- Google Sign-In Handler ---
  const onGoogleButtonPress = async () => {
    if (Platform.OS === 'web') {
      if (!webClientIdReal) {
        showToast("Google Sign-In not configured on web", "info");
        return;
      }
      if (!webRequest) {
        showToast("Google auth not ready, please try again", "info");
        return;
      }
      console.log("Web redirectUri:", redirectUri);
      setIsGoogleLoading(true);
      try { await webPromptAsync(); } catch (e: any) { showToast(e.message || "Failed to start web sign-in", "error"); setIsGoogleLoading(false); }
      return;
    }
    setIsGoogleLoading(true);
    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices();
      }
      const userInfo = await GoogleSignin.signIn();
      if (userInfo.type === "cancelled") return;

      if (userInfo.data?.idToken) {
        const result = await AuthGoogleSignIn(userInfo.data.idToken);
        await SecureStore.setItemAsync("authToken", result.token);
        await SecureStore.setItemAsync("userProfile", JSON.stringify(result.user));
        dispatch(setUser({ user: result.user, token: result.token }));

        // Pre-fetch data for instant load on next screens
        await DataManager.prefetchUserData(result.user);

        if (result.user.role === "TEACHER") {
          router.replace("/admin");
        } else {
          router.replace("/user/home");
        }
      } else {
        throw new Error("No ID token present!");
      }
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled the login flow
        console.log("Google Sign-In cancelled");
      } else if (error.code === statusCodes.IN_PROGRESS) {
        // operation (e.g. sign in) is in progress already
        console.log("Google Sign-In in progress");
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        // play services not available or outdated
        showToast("Google Play Services not available", "error");
      } else {
        // some other error happened
        console.error("Google Sign-In Error:", error);
        console.log(error.message)
        showToast(error.message || "Something went wrong", "error");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]">
      <StatusBar style="light" />
      <LinearGradient
        colors={["#08090B", "#101216", "#08090B"]}
        locations={[0, 0.55, 1]}
        style={{ flex: 1 }}
      >
        <View className="flex-1 items-center justify-center px-4 md:px-8 w-full max-w-6xl mx-auto">
          {/* Header */}
          <View className="justify-center items-center mb-8 md:mb-12">
            <View className="mb-4 p-3 md:p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
              <View className="w-12 h-12 rounded-xl bg-blue-500 items-center justify-center">
                <BookOpen size={24} color="#F5F7FA" strokeWidth={2} />
              </View>
            </View>
            <Text className="text-3xl md:text-4xl font-bold text-white mb-2 text-center">
              Welcome Back
            </Text>
            <Text className="text-sm md:text-base text-white/80 text-center px-4">
              Sign in to your focused academic workspace
            </Text>
          </View>

          <Formik
            initialValues={{ email: "", password: "" }}
            validationSchema={SignInSchema}
            onSubmit={(values, { setErrors }) =>
              handleSignIn(values, setErrors)
            }
          >
            {({
              handleChange,
              handleBlur,
              handleSubmit,
              values,
              errors,
              touched,
            }) => (
              <View className="w-full max-w-sm md:max-w-md lg:max-w-lg">
                {/* Email Input */}
                <View className="mb-4">
                  <Text className="text-white mb-2 text-base font-medium">
                    Email
                  </Text>
                  <View className="relative">
                    <View className="absolute left-3 top-3 z-10">
                      <Mail
                        size={20}
                        color="#9CA3AF"
                        strokeWidth={2}
                      />
                    </View>
                    <TextInput
                      onChangeText={handleChange("email")}
                      onBlur={handleBlur("email")}
                      value={values.email}
                      placeholder="Enter your email"
                      placeholderTextColor="#7C8493"
                      className="bg-[#101216] border border-[#242832] rounded-xl px-12 py-4 text-[#F5F7FA] text-base"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                    />
                  </View>
                  {errors.email && touched.email && (
                    <Text className="text-red-300 text-sm mt-1 ml-1">
                      {errors.email}
                    </Text>
                  )}
                </View>

                {/* Password Input */}
                <View className="mb-6">
                  <Text className="text-white mb-2 text-base font-medium">
                    Password
                  </Text>
                  <View className="relative">
                    <View className="absolute left-3 top-3 z-10">
                      <Lock
                        size={20}
                        color="#9CA3AF"
                        strokeWidth={2}
                      />
                    </View>
                    <TextInput
                      secureTextEntry={!showPassword}
                      onChangeText={handleChange("password")}
                      onBlur={handleBlur("password")}
                      value={values.password}
                      placeholder="Enter your password"
                      placeholderTextColor="#7C8493"
                      className="bg-[#101216] border border-[#242832] rounded-xl px-12 py-4 text-[#F5F7FA] text-base pr-12"
                      autoComplete="password"
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3"
                      activeOpacity={0.7}
                    >
                      {showPassword ? (
                        <EyeOff
                          size={20}
                          color="#9CA3AF"
                          strokeWidth={2}
                        />
                      ) : (
                        <Eye
                          size={20}
                          color="#9CA3AF"
                          strokeWidth={2}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                  {errors.password && touched.password && (
                    <Text className="text-red-300 text-sm mt-1 ml-1">
                      {errors.password}
                    </Text>
                  )}
                </View>

                {/* Forgot Password Link */}
                <TouchableOpacity
                  className="mb-6"
                  onPress={() => {
                    // TODO: Navigate to forgot password screen
                    router.push("/auth/forgot-password");
                  }}
                  activeOpacity={0.7}
                >
                  <Text className="text-white/80 text-sm text-right underline">
                    Forgot Password?
                  </Text>
                </TouchableOpacity>

                {/* Sign In Button */}
                <TouchableOpacity
                  onPress={() => handleSubmit()}
                  disabled={isLoading || isGoogleLoading}
                  className={`py-4 rounded-xl mb-4 ${isLoading ? "bg-blue-500/50" : "bg-blue-500"
                    }`}
                  style={Platform.select({ web: { boxShadow: "0 4px 12px rgba(0,0,0,0.3)" } as any, default: { shadowColor:"#000", shadowOffset:{width:0,height:4}, shadowOpacity:0.3, shadowRadius:8, elevation:8 } })}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <View className="flex-row items-center justify-center">
                      <ActivityIndicator size="small" color="#F5F7FA" />
                      <Text className="text-white ml-2 font-bold text-lg">
                        Signing In...
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-white text-center font-bold text-lg">
                      Sign In
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Google Sign In Button */}
                {!IS_FDROID && (
                <View className="mb-6">
                  <TouchableOpacity
                    onPress={onGoogleButtonPress}
                    disabled={isGoogleLoading || isLoading}
                    activeOpacity={0.8}
                    style={Platform.select({ web: { boxShadow: "0 2px 8px rgba(0,0,0,0.2)" } as any, default: { shadowColor:"#000", shadowOffset:{width:0,height:2}, shadowOpacity:0.2, shadowRadius:4, elevation:4 } })}
                  >
                    <LinearGradient
                      colors={["#151820", "#101216"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className="flex-row items-center justify-center rounded-xl py-4 px-6 border border-[#242832]"
                    >
                      {isGoogleLoading ? (
                        <View className="flex-row items-center justify-center">
                          <ActivityIndicator size="small" color="#fff" />
                          <Text className="text-white font-bold text-lg ml-3">
                            Signing in...
                          </Text>
                        </View>
                      ) : (
                        <>
                          <View className="bg-white p-1 rounded-full mr-3">
                            <Image
                              source={require("../../assets/images/google-logo.png")}
                              style={{ width: 18, height: 18 }}
                              resizeMode="contain"
                            />
                          </View>
                          <Text className="text-white font-bold text-lg">
                            Sign in with Google
                          </Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
                )}

                {/* Sign Up Link */}
                <TouchableOpacity
                  onPress={() => router.push("/auth/signup")}
                  activeOpacity={0.7}
                  className="items-center"
                >
                  <Text className="text-base font-medium text-white/90 text-center">
                    Don't have an account?{" "}
                    <Text className="font-bold underline">Sign Up</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Formik>
        </View>

        {/* Decorative Elements */}
        <View className="absolute top-20 right-10 w-16 h-16 rounded-full bg-white/5" />
        <View className="absolute top-40 left-8 w-10 h-10 rounded-full bg-white/5" />
        <View className="absolute bottom-32 right-6 w-12 h-12 rounded-full bg-white/5" />
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />
      </LinearGradient>
    </SafeAreaView>
  );
}
