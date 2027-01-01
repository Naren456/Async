import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  AppState,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
} from 'react-native';
import { Alert } from '../../utils/alert';
import * as Notifications from 'expo-notifications';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import * as SecureStore from '../../utils/secureStore';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell, ChartNoAxesColumnIncreasing, Check, ChevronRight, LogOut, MessageCircle, Pencil, User,
} from "lucide-react-native";
import { UpdateProfile } from "../../api/apiCall";
import { setUser } from "../../store/reducer";
import { signOut } from "../../utils/session";
import EditProfileModal from "../../components/EditProfileModal";
import { TAB_BAR_HEIGHT } from "../../constants/layout";

const TONES = [
  { value: "friendly", label: "Friendly" },
  { value: "strict", label: "Strict" },
  { value: "funny", label: "Funny" },
  { value: "friendly_romantic", label: "Romantic" },
  { value: "bro", label: "Bro (Hinglish)" },
];

const styles = StyleSheet.create({
  cgrCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    padding: 22,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#2563EB",
    boxShadow: "0 0 20px rgba(37,99,235,0.35)",
  },
});

type SettingsRowProps = {
  icon: React.ReactNode;
  label: string;
  value?: string;
  labelColor?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
};

const SettingsRow = ({
  icon, label, value, labelColor = "#fff", right = <ChevronRight size={20} color="#D1D5DB" />, onPress, last,
}: SettingsRowProps) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={0.7}
    className={`flex-row items-center px-4 py-4 min-h-[60px] ${last ? "" : "border-b border-white/10"}`}
  >
    {icon}
    <View className="flex-1 ml-4">
      <Text className="text-base font-semibold" style={{ color: labelColor }}>{label}</Text>
      {value && <Text className="text-gray-400 text-sm mt-0.5">{value}</Text>}
    </View>
    {right}
  </TouchableOpacity>
);

const UserProfile = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state: any) => state.user);

  const insets = useSafeAreaInsets();
  const currentTone = user?.notificationTone || "friendly";
  const [toneModalVisible, setToneModalVisible] = useState(false);
  const [notificationsOn, setNotificationsOn] = useState(false);

  // Re-check when returning from the system settings page
  useEffect(() => {
    const check = () =>
      Notifications.getPermissionsAsync().then((p) => setNotificationsOn(p.granted)).catch(() => {});
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => sub.remove();
  }, []);

  const [isLoading, setIsLoading] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            setIsLoading(true);
            try {
              await signOut();
              router.replace('/welcome');
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert("Error", "Failed to logout. Please try again.");
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleEditProfile = () => setEditModalVisible(true);

  const saveUser = async (updated: any) => {
    dispatch(setUser({ user: updated, token: user.token }));
    // Used when the app starts offline
    await SecureStore.setItemAsync("userProfile", JSON.stringify(updated));
  };

  const handleSaveProfile = async (data: any) => {
    const cgrText = data.cgr.trim().replace(",", ".");
    if (cgrText && !(Number(cgrText) >= 0 && Number(cgrText) <= 10)) {
      Alert.alert("Invalid CGR", "CGR must be a number between 0 and 10.");
      return;
    }
    setIsLoading(true);
    try {
      const updatedData = {
        name: data.name,
        email: data.email,
        cohortNo: data.cohortNo ? Number(data.cohortNo) : null,
        semester: data.semester ? Number(data.semester) : null,
        term: data.term ? Number(data.term) : null,
        cgr: cgrText ? Number(cgrText) : null,
        notificationTone: data.notificationTone,
      };
      const response = await UpdateProfile(updatedData);
      await saveUser(response.user);
      setEditModalVisible(false);
      Alert.alert("Success", "Profile updated successfully");
    } catch (e: any) {
      console.error("Error updating profile:", e);
      Alert.alert("Error", e.message || "Failed to update profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveTone = async (tone: string) => {
    setToneModalVisible(false);
    if (tone === currentTone) return;
    try {
      const response = await UpdateProfile({ notificationTone: tone });
      await saveUser(response.user);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update reminder tone. Please try again.");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-3xl font-bold text-white mt-5">Profile</Text>

        <View className="items-center mt-6">
          <View>
            <View className="w-28 h-28 rounded-full bg-[#1B2130] border-2 border-white/80 items-center justify-center overflow-hidden">
              {user?.profilePic ? (
                <Image source={{ uri: user.profilePic }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
              ) : (
                <User size={48} color="#E5E7EB" />
              )}
            </View>
            <TouchableOpacity
              onPress={handleEditProfile}
              hitSlop={8}
              accessibilityLabel="Edit profile"
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-blue-600 items-center justify-center"
            >
              <Pencil size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text className="text-white text-2xl font-bold mt-4 text-center">{user?.name || "Guest User"}</Text>
          <Text className="text-gray-300 text-sm mt-1">{user?.email || "N/A"}</Text>
          <View className="flex-row mt-3">
            {[
              user?.cohortNo && `Cohort ${user.cohortNo}`,
              user?.semester && `Semester ${user.semester}`,
              user?.term && `Term ${user.term}`,
            ].filter(Boolean).map((label) => (
              <View key={label} className="px-3 py-1.5 mx-1 rounded-full bg-[#101216] border border-white/15">
                <Text className="text-white text-xs font-semibold">{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <LinearGradient colors={["#0C1A33", "#0A1020"]} style={styles.cgrCard}>
          <View>
            <Text className="text-white text-sm font-semibold">CGR</Text>
            <Text className="text-white text-5xl font-bold mt-1">{user?.cgr ?? "N/A"}</Text>
          </View>
          <ChartNoAxesColumnIncreasing size={52} color="#10B981" />
        </LinearGradient>

        <View className="mt-6 rounded-2xl bg-[#101216] border border-white/10">
          <SettingsRow
            icon={<MessageCircle size={22} color="#E5E7EB" />}
            label="Reminder tone"
            value={TONES.find((t) => t.value === currentTone)?.label}
            onPress={() => setToneModalVisible(true)}
          />
          <SettingsRow
            icon={<Bell size={22} color="#E5E7EB" />}
            label="Notifications"
            // The permission belongs to the OS, so the switch opens its settings page
            right={
              <Switch
                value={notificationsOn}
                onValueChange={() => Linking.openSettings()}
                trackColor={{ false: "#374151", true: "#2563EB" }}
                thumbColor="#fff"
              />
            }
            onPress={() => Linking.openSettings()}
          />
          <SettingsRow
            icon={<Pencil size={22} color="#E5E7EB" />}
            label="Edit profile"
            onPress={handleEditProfile}
          />
          <SettingsRow
            icon={<LogOut size={22} color="#FB7185" />}
            label={isLoading ? "Please wait..." : "Sign out"}
            labelColor="#FB7185"
            right={null}
            onPress={isLoading ? undefined : handleLogout}
            last
          />
        </View>
      </ScrollView>

      <Modal
        visible={toneModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setToneModalVisible(false)}
      >
        <Pressable className="flex-1 bg-black/60 justify-end" onPress={() => setToneModalVisible(false)}>
          <Pressable
            className="bg-[#101216] rounded-t-3xl border-t border-white/10 px-5 pt-5"
            style={{ paddingBottom: insets.bottom + 16 }}
          >
            <Text className="text-white text-lg font-bold mb-2">Reminder tone</Text>
            {TONES.map((tone) => (
              <TouchableOpacity
                key={tone.value}
                onPress={() => handleSaveTone(tone.value)}
                className="flex-row items-center justify-between py-4 border-b border-white/5"
              >
                <Text className="text-white text-base">{tone.label}</Text>
                {tone.value === currentTone && <Check size={20} color="#3B82F6" />}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Profile Modal */}
      <EditProfileModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveProfile}
        isLoading={isLoading}
        initialValues={{
          name: user?.name ?? "",
          email: user?.email ?? "",
          cohortNo: String(user?.cohortNo ?? ""),
          semester: String(user?.semester ?? ""),
          term: String(user?.term ?? ""),
          cgr: String(user?.cgr ?? ""),
          notificationTone: currentTone,
        }}
      />
    </SafeAreaView>
  );
};

export default UserProfile;
