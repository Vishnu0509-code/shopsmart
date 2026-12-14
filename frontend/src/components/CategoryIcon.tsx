import React from 'react';
import {
  ShoppingCart,
  Laptop,
  Shirt,
  HeartPulse,
  GraduationCap,
  Car,
  Home,
  Film,
  Sparkles,
  Package,
  Tag,
  Coffee,
  BookOpen,
  Utensils,
  Gift,
  DollarSign,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  ShoppingCart,
  Laptop,
  Shirt,
  HeartPulse,
  GraduationCap,
  Car,
  Home,
  Film,
  Sparkles,
  Package,
  Tag,
  Coffee,
  BookOpen,
  Utensils,
  Gift,
  DollarSign,
};

interface CategoryIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, className = 'w-5 h-5', size = 20 }) => {
  const IconComponent = ICON_MAP[name] || Tag;
  return <IconComponent className={className} size={size} />;
};
