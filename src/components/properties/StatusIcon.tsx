import { 
  CircleDashed, 
  Circle, 
  CircleDot, 
  CheckCircle2, 
  XCircle,
  LucideIcon 
} from 'lucide-react';

interface StatusIconProps {
  iconName?: string;
  className?: string;
  size?: number;
}

const iconMap: Record<string, LucideIcon> = {
  CircleDashed,
  Circle,
  CircleDot,
  CheckCircle2,
  XCircle,
};

export function StatusIcon({ iconName, className = "", size = 14 }: StatusIconProps) {
  const Icon = iconMap[iconName || "Circle"];
  
  if (!Icon) {
    // Fallback para Circle se o ícone não for encontrado
    return <Circle size={size} className={className} />;
  }
  
  return <Icon size={size} className={className} />;
}
