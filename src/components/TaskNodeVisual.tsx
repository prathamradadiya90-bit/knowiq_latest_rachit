import React from 'react';
import {
  Atom,
  Bell,
  BookMarked,
  BookOpen,
  Box,
  Brain,
  Building2,
  Calculator,
  Compass,
  Cpu,
  Crown,
  Dna,
  FlaskConical,
  Footprints,
  Gauge,
  Gem,
  Gift,
  GitBranch,
  Globe,
  Grid3x3,
  Handshake,
  HeartPulse,
  KeyRound,
  Landmark,
  Layers,
  Leaf,
  Lightbulb,
  MapPin,
  Orbit,
  Palette,
  PenTool,
  Radio,
  RefreshCw,
  Rocket,
  Scale,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import { BlueprintTask, CognitiveAreaId } from '../types/knowiq';

type IconComponent = React.ComponentType<{ className?: string; strokeWidth?: number }>;

const SKIN_KEYWORD_ICONS: Array<{ keywords: string[]; icon: IconComponent }> = [
  { keywords: ['crosswalk', 'hop', 'trail', 'rover'], icon: Footprints },
  { keywords: ['chalkboard', 'glyph', 'word', 'analogy', 'term'], icon: PenTool },
  { keywords: ['story', 'library', 'scroll', 'book', 'notebook'], icon: BookOpen },
  { keywords: ['lunchbox', 'math', 'sum', 'ratio', 'dosage'], icon: Calculator },
  { keywords: ['art', 'sketch', 'palette', 'eco'], icon: Palette },
  { keywords: ['idea', 'twist', 'spark', 'eureka', 'salvage'], icon: Lightbulb },
  { keywords: ['bell', 'quiz'], icon: Bell },
  { keywords: ['countdown'], icon: Timer },
  { keywords: ['spin', 'turn', 'cube', 'x-ray', 'optic', 'hull', 'plan', 'ring', 'lens'], icon: Box },
  { keywords: ['crown', 'honor', 'seal', 'apex', 'boss', 'chief', 'compiler'], icon: Crown },
  { keywords: ['trophy', 'dean'], icon: Trophy },
  { keywords: ['chest', 'locker', 'mystery', 'patch'], icon: Gift },
  { keywords: ['vault', 'artifact'], icon: Gem },
  { keywords: ['leaf', 'flora', 'vine', 'canopy'], icon: Leaf },
  { keywords: ['stone', 'map'], icon: MapPin },
  { keywords: ['sonar', 'ping', 'echo', 'parrot'], icon: Radio },
  { keywords: ['tide', 'river', 'ocean', 'sea', 'current', 'wave'], icon: Waves },
  { keywords: ['pulse', 'rhythm', 'healing', 'care', 'vital', 'triage'], icon: HeartPulse },
  { keywords: ['scan', 'sprint', 'pulsar', 'transit', 'flash', 'glow', 'zap', 'synapse'], icon: Zap },
  { keywords: ['reverse', 'order', 'stack', 'loop', 'pearl', 'step'], icon: Layers },
  { keywords: ['kinship', 'dynasty', 'tree', 'lineage', 'pod', 'plot', 'trait', 'cluster', 'version'], icon: GitBranch },
  { keywords: ['accord', 'team', 'sync', 'civic', 'crew', 'classmate', 'empathy', 'bazaar'], icon: Handshake },
  { keywords: ['helix', 'genome', 'bio'], icon: Dna },
  { keywords: ['anatomy', 'neuron', 'memory'], icon: Brain },
  { keywords: ['beaker', 'lab'], icon: FlaskConical },
  { keywords: ['atom', 'element', 'quantum', 'prism', 'force'], icon: Atom },
  { keywords: ['bit', 'gate', 'pixel'], icon: Cpu },
  { keywords: ['matrix', 'grid', 'packet', 'puzzle', 'recess'], icon: Grid3x3 },
  { keywords: ['logic', 'rule', 'proof', 'deduction', 'riddle', 'oracle', 'access', 'kuiper', 'nebula'], icon: Scale },
  { keywords: ['phish', 'threat', 'privacy', 'bastion'], icon: ShieldCheck },
  { keywords: ['key', 'prime', 'hash', 'wormhole'], icon: KeyRound },
  { keywords: ['tower', 'spire', 'arch', 'citadel'], icon: Landmark },
  { keywords: ['metro', 'cable'], icon: Building2 },
  { keywords: ['planet', 'orbit', 'moon', 'solar', 'sun', 'cosmo', 'star', 'nova', 'light'], icon: Orbit },
  { keywords: ['fact', 'trivia', 'atlas', 'web'], icon: BookMarked },
];

const AREA_FALLBACK_ICONS: Record<CognitiveAreaId, IconComponent> = {
  fluid: Grid3x3,
  crystallized: Globe,
  quantitative: Calculator,
  verbal: BookOpen,
  visual_spatial: Compass,
  short_term: Zap,
  working_memory: Layers,
  long_term: BookMarked,
  processing_speed: Gauge,
  logic: Scale,
  family_relations: Users,
  social_iq: Handshake,
  creativity: Sparkles,
};

export function resolveTaskIcon(task: BlueprintTask): IconComponent {
  const lowerSkin = task.skin.toLowerCase();

  for (const entry of SKIN_KEYWORD_ICONS) {
    if (entry.keywords.some((kw) => lowerSkin.includes(kw))) {
      return entry.icon;
    }
  }

  if (task.type === 'MYSTERY') return Gift;
  if (task.type === 'BOSS' || task.type === 'GUARDIAN') return Crown;
  if (task.type === 'SECRET') return Rocket;

  return AREA_FALLBACK_ICONS[task.focusArea] ?? RefreshCw;
}

export const TaskNodeVisual: React.FC<{
  task: BlueprintTask;
  className?: string;
}> = ({ task, className = 'w-6 h-6' }) => {
  const Icon = resolveTaskIcon(task);
  return <Icon className={className} strokeWidth={2.2} aria-hidden="true" />;
};
