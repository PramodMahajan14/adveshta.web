import { Factory, Layers, Ruler, Shapes, Tags, Boxes, type LucideIcon } from 'lucide-react'

/** The product masters that are set up now and then, shown as tabs under Settings. */
export const SETTINGS_SECTIONS: { path: string; label: string; icon: LucideIcon }[] = [
  { path: 'categories', label: 'Item Categories', icon: Layers },
  { path: 'item-types', label: 'Item Types', icon: Shapes },
  { path: 'variants', label: 'Item Variants', icon: Boxes },
  { path: 'units', label: 'Units', icon: Ruler },
  { path: 'attributes', label: 'Attributes', icon: Tags },
  { path: 'manufacturers', label: 'Manufacturers', icon: Factory },
]
