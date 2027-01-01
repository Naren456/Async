import React, { useState, useCallback } from "react";
import { Text, View, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity, TextInput } from "react-native";
import { useSelector } from "react-redux";
import { BookOpen, Calendar, ClipboardList, GraduationCap, Search, Filter, CheckCircle2, Circle } from "lucide-react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { DataManager } from "../../utils/DataManager";
import { Alert } from "../../utils/alert";
import { Assignment, flattenAssignments, formatDateTime, isUpcoming } from "../../utils/assignments";
import { toggleAssignmentCompletion } from "../../api/services/assignmentService";
import useFeedback from "../../hooks/useFeedback";
import { WebLayout } from "../../components/web/WebLayout";

export default function UserDashboardWeb() {
  const router = useRouter();
  const user = useSelector((s:any)=>s.user);
  const [assignments,setAssignments]=useState<Assignment[]>([]);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState<"all"|"upcoming"|"completed">("all");
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const { playSuccessSound }=useFeedback();

  const load=useCallback(async ()=>{
    if(!user?.cohortNo){ setError("Your account has no cohort yet."); setLoading(false); return; }
    const cached=await DataManager.getAssignments(user.cohortNo);
    if(cached){ setAssignments(flattenAssignments(cached)); setLoading(false); }
    try{
      const fresh=await DataManager.syncAssignments(user.cohortNo);
      if(fresh) setAssignments(flattenAssignments(fresh));
      setError("");
    }catch{ setError("Could not refresh assignments. Check your connection."); }
    finally{ setLoading(false); }
  },[user?.cohortNo]);

  useFocusEffect(useCallback(()=>{ load(); },[load]));

  const onRefresh=async()=>{ setRefreshing(true); await load(); setRefreshing(false); };
  const toggle=async(id:string)=>{
    const completed=!assignments.find(a=>a.id===id)?.Completed;
    const apply=(value:boolean)=>{
      setAssignments(p=>p.map(a=>a.id===id?{...a,Completed:value}:a));
      return DataManager.updateAssignmentCompletion(user.cohortNo,id,value);
    };
    await apply(completed);
    try{
      await toggleAssignmentCompletion(id,completed);
      if(completed) playSuccessSound();
    }catch{
      await apply(!completed);
      Alert.alert("Error","Failed to update status");
    }
  };

  const upcoming=assignments.filter(isUpcoming);
  const filteredUpcoming=upcoming.filter(a=>{
    if(search && !`${a.title} ${a.subject}`.toLowerCase().includes(search.toLowerCase())) return false;
    if(filter==="completed") return a.Completed;
    if(filter==="upcoming") return !a.Completed;
    return true;
  });
  const stats=[
    { label:"Subjects", value:new Set(assignments.map(a=>a.subject)).size, icon:BookOpen, color:"#10B981", bg:"#10B98115" },
    { label:"Assignments", value:assignments.length, icon:ClipboardList, color:"#F59E0B", bg:"#F59E0B15" },
    { label:"Upcoming", value:upcoming.length, icon:Calendar, color:"#3B82F6", bg:"#3B82F615" },
    { label:"CGR", value:user?.cgr??"—", icon:GraduationCap, color:"#EC4899", bg:"#EC489915" },
  ];

  if(loading) return <View className="flex-1 bg-[#08090B] items-center justify-center py-20"><ActivityIndicator size="large" color="#3B82F6"/><Text className="text-gray-400 mt-4">Loading dashboard...</Text></View>;

  return (
    <WebLayout title={`Hello, ${user?.name} 👋`} subtitle={`Cohort ${user?.cohortNo} • Sem ${user?.semester} • Term ${user?.term}`}>
      <View className="flex-row gap-3 mb-6 max-w-md">
        <View className="flex-1 flex-row items-center bg-[#101216] border border-white/10 rounded-xl px-4 py-2.5">
          <Search size={16} color="#6B7280"/><TextInput value={search} onChangeText={setSearch} placeholder="Search assignments..." placeholderTextColor="#6B7280" className="flex-1 ml-2 text-white text-sm outline-none" style={{outlineStyle:"none"} as any}/>
        </View>
      </View>
      <ScrollView className="flex-1" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3B82F6"/>}>
        {!!error && <Text className="text-red-400 mb-4">{error}</Text>}
        {/* Stats Grid */}
        <View>
          <View className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map(s=>(
              <View key={s.label} className="bg-[#101216] border border-white/10 rounded-2xl p-5">
                <View className="flex-row justify-between items-start">
                  <View>
                    <Text className="text-gray-400 text-xs font-medium tracking-widest uppercase">{s.label}</Text>
                    <Text className="text-white text-3xl font-bold mt-2">{s.value}</Text>
                  </View>
                  <View className="w-12 h-12 rounded-xl items-center justify-center" style={{backgroundColor:s.bg}}><s.icon size={20} color={s.color}/></View>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Main Grid: Table + Sidebar */}
        <View className="mt-8 flex-col lg:flex-row gap-6 pb-10">
          {/* Left - Assignments Table */}
          <View className="flex-1 bg-[#101216] border border-white/10 rounded-2xl overflow-hidden">
            <View className="px-6 py-4 border-b border-white/10 flex-row items-center justify-between">
              <Text className="text-white font-bold text-lg">Upcoming Assignments</Text>
              <View className="flex-row gap-2">
                {(["all","upcoming","completed"] as const).map(f=>(
                  <TouchableOpacity key={f} onPress={()=>setFilter(f)} className={`px-3 py-1.5 rounded-full border ${filter===f?"bg-blue-600 border-blue-600":"bg-white/5 border-white/10"}`}><Text className={`text-xs font-semibold capitalize ${filter===f?"text-white":"text-gray-400"}`}>{f}</Text></TouchableOpacity>
                ))}
              </View>
            </View>
            {/* Mobile search */}
            <View className="md:hidden px-6 py-3 border-b border-white/10 flex-row items-center bg-[#0B0C0F] gap-2">
              <Search size={14} color="#6B7280"/><TextInput value={search} onChangeText={setSearch} placeholder="Search..." placeholderTextColor="#6B7280" className="flex-1 text-white text-sm"/>
              <TouchableOpacity><Filter size={16} color="#6B7280"/></TouchableOpacity>
            </View>
            {/* Table Header - hidden on mobile */}
            <View className="hidden md:flex px-6 py-3 bg-[#0B0C0F] flex-row border-b border-white/5">
              <Text className="flex-1 text-gray-500 text-xs font-bold tracking-widest uppercase">Subject</Text>
              <Text className="flex-[2] text-gray-500 text-xs font-bold tracking-widest uppercase">Title</Text>
              <Text className="flex-1 text-gray-500 text-xs font-bold tracking-widest uppercase">Due Date</Text>
              <Text className="w-24 text-gray-500 text-xs font-bold tracking-widest uppercase text-center">Status</Text>
            </View>
            {filteredUpcoming.length===0? <View className="p-12 items-center"><Text className="text-gray-500">No assignments found</Text></View> : filteredUpcoming.map(a=>(
              <View key={a.id} className="px-6 py-4 flex-row items-center border-b border-white/5 hover:bg-white/[0.02]">
                <View className="flex-1 flex-row items-center gap-3">
                  <View className="hidden md:flex w-2 h-2 rounded-full bg-blue-500"/>
                  <Text className="text-blue-300 text-sm font-medium flex-1" numberOfLines={1}>{a.subject}</Text>
                </View>
                <Text className="flex-[2] text-white text-sm font-medium px-2" numberOfLines={1}>{a.title}</Text>
                <Text className="flex-1 text-gray-400 text-xs hidden md:flex">{formatDateTime(a.isoDate)}</Text>
                <View className="w-24 items-center">
                  <TouchableOpacity onPress={()=>toggle(a.id)} className={`px-3 py-1 rounded-full flex-row items-center gap-1 border ${a.Completed?"bg-emerald-500/10 border-emerald-500/20":"bg-amber-500/10 border-amber-500/20"}`}>
                    {a.Completed? <CheckCircle2 size={12} color="#10B981"/> : <Circle size={12} color="#F59E0B"/>}
                    <Text className={`text-xs font-bold ${a.Completed?"text-emerald-400":"text-amber-400"}`}>{a.Completed?"Done":"Pending"}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>

          {/* Right Sidebar */}
          <View className="w-full lg:w-80 gap-6">
            <View className="bg-[#101216] border border-white/10 rounded-2xl p-5">
              <Text className="text-white font-bold mb-4">Quick Actions</Text>
              <TouchableOpacity onPress={()=>router.push("/user/notes")} className="bg-blue-600 rounded-xl py-3 items-center mb-3"><Text className="text-white font-bold">View Notes</Text></TouchableOpacity>
              <TouchableOpacity onPress={()=>router.push("/user/assignment")} className="bg-white/5 border border-white/10 rounded-xl py-3 items-center"><Text className="text-white font-semibold">All Assignments</Text></TouchableOpacity>
            </View>
            <View className="bg-[#101216] border border-white/10 rounded-2xl p-5">
              <Text className="text-white font-bold mb-3">Cohort Info</Text>
              <View className="gap-3">
                <View className="flex-row justify-between"><Text className="text-gray-400 text-sm">Cohort</Text><Text className="text-white font-bold">{user?.cohortNo}</Text></View>
                <View className="flex-row justify-between"><Text className="text-gray-400 text-sm">Semester</Text><Text className="text-white font-bold">{user?.semester}</Text></View>
                <View className="flex-row justify-between"><Text className="text-gray-400 text-sm">Total Due</Text><Text className="text-amber-400 font-bold">{upcoming.filter(a=>!a.Completed).length}</Text></View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </WebLayout>
  );
}
