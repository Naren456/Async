import {
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  RefreshControl,
} from 'react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { GetUserSubjectsWithNotes } from '../../api/apiCall';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SearchInput from '../../components/SearchInput';
import { TAB_BAR_HEIGHT } from '../../constants/layout';
import { DataManager } from '../../utils/DataManager';
import { getSubjectStyle } from '../../utils/subjectStyle';

type Note = { id: string; title: string; pdfUrl: string };
type SubjectWithNotes = {
  code: string;
  name: string;
  semester?: number;
  term?: number;
  notes: Note[];
};

const FilterChip = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    className="flex-row items-center px-4 h-10 mr-3 rounded-full bg-[#101216] border border-white/15"
  >
    <Text className="text-white text-sm font-semibold mr-1.5">{label}</Text>
    <ChevronDown size={16} color="#9CA3AF" />
  </TouchableOpacity>
);

const UserNotes = () => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const router = useRouter();
  const user = useSelector((state: any) => state.user);
  const [subjects, setSubjects] = useState<SubjectWithNotes[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(user?.semester ?? undefined);
  const [selectedTerm, setSelectedTerm] = useState<number | undefined>(user?.term ?? undefined);
  const [semModalVisible, setSemModalVisible] = useState(false);
  const [termModalVisible, setTermModalVisible] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  // Filters can change while a request is running, so only the newest one may update the screen
  const requestId = useRef(0);

  // Only send the filters that are set, so "Semester 3" + "All terms" works
  const load = useCallback(async () => {
    if (!user?.id) return;
    const id = ++requestId.current;
    const filters = {
      ...(selectedSemester !== undefined && { semester: selectedSemester }),
      ...(selectedTerm !== undefined && { term: selectedTerm }),
    };
    try {
      const data = await GetUserSubjectsWithNotes(user.id, filters);
      if (id !== requestId.current) return;
      setSubjects(data.subjects || []);
      setError(null);
    } catch (e: any) {
      const cached = await DataManager.getSubjects(user.id); // offline
      if (id !== requestId.current) return;
      if (cached?.subjects) setSubjects(cached.subjects);
      setError(cached?.subjects ? null : e?.message || 'Failed to load notes');
    }
    setLoading(false);
  }, [user?.id, selectedSemester, selectedTerm]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const sortedSubjects = useMemo(() => {
    return [...(subjects || [])].sort((a, b) => {
      const semDiff = (a.semester ?? 0) - (b.semester ?? 0);
      if (semDiff !== 0) return semDiff;
      const termDiff = (a.term ?? 0) - (b.term ?? 0);
      if (termDiff !== 0) return termDiff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [subjects]);

  const filteredSubjects = useMemo(
    () =>
      sortedSubjects.filter(
        (s) =>
          (selectedSemester === undefined || s.semester === selectedSemester) &&
          (selectedTerm === undefined || s.term === selectedTerm)
      ),
    [sortedSubjects, selectedSemester, selectedTerm]
  );

  // Matches subject name, code, or the title of any note inside it
  const visibleSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return filteredSubjects;
    return filteredSubjects.filter((s) =>
      [s.name, s.code, ...(s.notes || []).map((n) => n.title)].some((text) => text?.toLowerCase().includes(query))
    );
  }, [filteredSubjects, search]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#08090B] items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-400 mt-3">Loading notes...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-[#08090B] items-center justify-center p-4">
        <Text className="text-red-400 text-center">{error}</Text>
        <TouchableOpacity onPress={onRefresh} disabled={refreshing} className="mt-5 px-6 py-2.5 rounded-xl bg-blue-600">
          <Text className="text-white font-semibold">{refreshing ? 'Retrying...' : 'Try again'}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]" edges={["top"]}>
      <View className="flex-1 px-4">
        <Text className="text-3xl font-bold text-white mt-5 mb-5">Notes</Text>
        <SearchInput value={search} onChangeText={setSearch} placeholder="Search notes..." />

        <View className="flex-row mt-4 mb-4">
          <FilterChip
            label={selectedSemester ? `Semester ${selectedSemester}` : "All semesters"}
            onPress={() => setSemModalVisible(true)}
          />
          <FilterChip
            label={selectedTerm ? `Term ${selectedTerm}` : "All terms"}
            onPress={() => setTermModalVisible(true)}
          />
        </View>

        <FlatList
          data={visibleSubjects}
          keyExtractor={(item) => item.code}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ gap: 12, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#3B82F6']} tintColor="#3B82F6" />
          }
          renderItem={({ item }) => {
            const { color, Icon } = getSubjectStyle(item.name);
            const count = item.notes?.length || 0;
            return (
              <TouchableOpacity
                className="p-4 bg-[#101216] rounded-2xl border border-white/10"
                style={{ flex: 1, maxWidth: '48.5%' }}
                activeOpacity={0.8}
                onPress={() => router.push({ pathname: '/note/[id]', params: { id: item.code } })}
              >
                <Icon size={32} color={color} />
                <Text className="text-white text-base font-bold mt-3" numberOfLines={3}>{item.name}</Text>
                <Text className="text-gray-400 text-sm mt-1">{item.code}</Text>
                <View className="flex-1" />
                <View className="flex-row items-center border-t border-white/10 pt-3 mt-3">
                  <FileText size={16} color="#E5E7EB" />
                  <Text className="flex-1 text-gray-200 text-xs ml-2">{count} {count === 1 ? 'PDF' : 'PDFs'}</Text>
                  <ChevronRight size={16} color="#E5E7EB" />
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <Text className="text-gray-400 text-center mt-6">
              {search.trim() ? `Nothing matches "${search.trim()}"` : 'No subjects found'}
            </Text>
          }
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Semester Modal */}
      <Modal
        visible={semModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSemModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-[#08090B] p-5 rounded-t-3xl border-t border-white/10 max-h-[60%]">
            <Text className="text-white text-lg font-semibold mb-4">
              Select Semester
            </Text>
            <ScrollView>
              <TouchableOpacity
                className="py-3 border-b border-white/5"
                onPress={() => {
                  setSelectedSemester(undefined);
                  setSemModalVisible(false);
                }}
              >
                <Text className="text-gray-200">All</Text>
              </TouchableOpacity>
              {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
                <TouchableOpacity
                  key={n}
                  className="py-3 border-b border-white/5"
                  onPress={() => {
                    setSelectedSemester(n);
                    setSemModalVisible(false);
                  }}
                >
                  <Text className="text-gray-200">Semester {n}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Term Modal */}
      <Modal
        visible={termModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTermModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-[#08090B] p-5 rounded-t-3xl border-t border-white/10 max-h-[40%]">
            <Text className="text-white text-lg font-semibold mb-4">
              Select Term
            </Text>
            <ScrollView>
              <TouchableOpacity
                className="py-3 border-b border-white/5"
                onPress={() => {
                  setSelectedTerm(undefined);
                  setTermModalVisible(false);
                }}
              >
                <Text className="text-gray-200">All</Text>
              </TouchableOpacity>
              {[1, 2].map((n) => (
                <TouchableOpacity
                  key={n}
                  className="py-3 border-b border-white/5"
                  onPress={() => {
                    setSelectedTerm(n);
                    setTermModalVisible(false);
                  }}
                >
                  <Text className="text-gray-200">Term {n}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default UserNotes;
