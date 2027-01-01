import {
  Binary, BookOpen, Box, Brain, Cloud, Code, Cpu, Database, Globe, Network, Share2, Shield, Sigma,
} from "lucide-react-native";

const COLORS = ["#3B82F6", "#F472B6", "#F59E0B", "#10B981", "#8B5CF6"];

const ICONS: [RegExp, typeof BookOpen][] = [
  [/database|sql/i, Database],
  [/social media/i, Share2],
  [/security|crypto/i, Shield],
  [/data structure|object/i, Box],
  [/machine learning|intelligence|deep learning/i, Brain],
  [/probability|statistic|math|calculus|algebra|discrete/i, Sigma],
  [/network/i, Network],
  [/cloud|devops/i, Cloud],
  [/web|internet/i, Globe],
  [/software|programming|code|coding|development/i, Code],
  [/algorithm|logic/i, Binary],
  [/comput|system|architecture|hardware/i, Cpu],
];

// Chosen so that subjects taken in the same term get different colours
const HASH_SEED = 237;

/** Same subject name -> same colour and icon on every screen */
export const getSubjectStyle = (name: string) => {
  let hash = HASH_SEED;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return {
    color: COLORS[hash % COLORS.length],
    Icon: ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? BookOpen,
  };
};
