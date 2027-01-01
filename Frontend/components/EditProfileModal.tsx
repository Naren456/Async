import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dropdown } from './Dropdown';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  isLoading: boolean;
  initialValues: {
    name: string;
    email: string;
    cohortNo: string;
    semester: string;
    term: string;
    cgr: string;
    notificationTone: string;
  };
}

const TONE_OPTIONS = [
  { value: 'friendly', label: 'Friendly (Default)' },
  { value: 'strict', label: 'Strict' },
  { value: 'funny', label: 'Funny' },
  { value: 'friendly_romantic', label: 'Romantic' },
  { value: 'bro', label: 'Bro (Hinglish)' }
];

const EditProfileModal: React.FC<EditProfileModalProps> = ({ visible, onClose, onSave, isLoading, initialValues }) => {
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCohortNo, setEditCohortNo] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editTerm, setEditTerm] = useState('');
  const [editCgr, setEditCgr] = useState('');
  const [editTone, setEditTone] = useState('friendly');

  useEffect(() => {
    if (visible) {
      setEditName(initialValues.name);
      setEditEmail(initialValues.email);
      setEditCohortNo(initialValues.cohortNo);
      setEditSemester(initialValues.semester);
      setEditTerm(initialValues.term);
      setEditCgr(initialValues.cgr);
      setEditTone(initialValues.notificationTone || 'friendly');
    }
    // Only when it opens: refilling on every parent render would wipe what the user has typed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleSave = () => {
    onSave({
      name: editName,
      email: editEmail,
      cohortNo: editCohortNo,
      semester: editSemester,
      term: editTerm,
      cgr: editCgr,
      notificationTone: editTone,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-[#08090B]">
        <View className="flex-row items-center justify-between p-4 border-b border-white/10">
          <TouchableOpacity onPress={onClose}>
            <Text className="text-blue-400 text-base">Cancel</Text>
          </TouchableOpacity>
          <Text className="text-white text-lg font-semibold">Edit Profile</Text>
          <TouchableOpacity onPress={handleSave} disabled={isLoading}>
            <Text className="text-blue-400 text-base font-semibold">
              {isLoading ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 p-4">
          <View className="mb-6">
            <Text className="text-white text-base font-medium mb-2">Name</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              className="bg-[#101216] text-white rounded-lg px-4 py-3 border border-white/10"
              placeholder="Enter your name"
              placeholderTextColor="#6B7280"
            />
          </View>

          <View className="mb-6">
            <Text className="text-white text-base font-medium mb-2">Email</Text>
            <TextInput
              value={editEmail}
              onChangeText={setEditEmail}
              className="bg-[#101216] text-white rounded-lg px-4 py-3 border border-white/10"
              placeholder="Enter your email"
              placeholderTextColor="#6B7280"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View className="mb-6">
            <Dropdown
              label="Cohort Number"
              value={editCohortNo}
              onValueChange={setEditCohortNo}
              placeholder="Select cohort"
              options={[
                { label: "Cohort 1", value: "1" },
                { label: "Cohort 2", value: "2" },
                { label: "Cohort 4", value: "4" },
                { label: "Cohort 5", value: "5" },
                { label: "Cohort 6", value: "6" },
              ]}
            />
          </View>

          <View className="mb-6">
            <Dropdown
              label="Semester"
              value={editSemester}
              onValueChange={setEditSemester}
              placeholder="Select semester"
              options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ label: `Semester ${n}`, value: String(n) }))}
            />
          </View>

          <View className="mb-6">
            <Dropdown
              label="Term"
              value={editTerm}
              onValueChange={setEditTerm}
              placeholder="Select term"
              options={[1, 2, 3].map((n) => ({ label: `Term ${n}`, value: String(n) }))}
            />
          </View>

          <View className="mb-6">
            <Text className="text-white text-base font-medium mb-2">CGR</Text>
            <TextInput
              value={editCgr}
              onChangeText={setEditCgr}
              className="bg-[#101216] text-white rounded-lg px-4 py-3 border border-white/10"
              placeholder="Enter your CGR"
              placeholderTextColor="#6B7280"
              keyboardType="decimal-pad"
            />
          </View>

          <View className="mb-10">
            <Text className="text-white text-base font-medium mb-2">Notification Tone</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
              {TONE_OPTIONS.map((tone) => {
                const isSelected = editTone === tone.value;
                return (
                  <TouchableOpacity
                    key={tone.value}
                    onPress={() => setEditTone(tone.value)}
                    activeOpacity={0.7}
                    className={`px-4 py-2 rounded-full border mr-3 ${
                      isSelected 
                        ? 'bg-blue-600 border-blue-600' 
                        : 'bg-[#101216] border-white/10'
                    }`}
                  >
                    <Text className={`font-medium ${isSelected ? 'text-white' : 'text-gray-400'}`}>
                      {tone.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

export default EditProfileModal;
