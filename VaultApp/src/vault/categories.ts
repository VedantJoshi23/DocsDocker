import type { ImageSourcePropType } from 'react-native';

export interface Category {
  id: string;
  name: string;
  /** Examples of what belongs there. */
  sub: string;
  icon: ImageSourcePropType;
}

export const categories: Category[] = [
  {
    id: 'identity',
    name: 'Identity',
    sub: 'AADHAAR · PAN · PASSPORT',
    icon: require('../../assets/images/category-identity.png'),
  },
  {
    id: 'financial',
    name: 'Financial',
    sub: 'BANK · TAX · PENSION',
    icon: require('../../assets/images/category-financial.png'),
  },
  {
    id: 'health',
    name: 'Health',
    sub: 'REPORTS · INSURANCE',
    icon: require('../../assets/images/category-health.png'),
  },
  {
    id: 'vehicle',
    name: 'Vehicle',
    sub: 'LICENCE · RC · PUC',
    icon: require('../../assets/images/category-vehicle.png'),
  },
  {
    id: 'education',
    name: 'Education',
    sub: 'MARKSHEETS · DEGREES',
    icon: require('../../assets/images/category-education.png'),
  },
  {
    id: 'property',
    name: 'Property',
    sub: 'DEEDS · TAX · BILLS',
    icon: require('../../assets/images/category-property.png'),
  },
];

export const categoryName = (id: string) =>
  categories.find(c => c.id === id)?.name ?? id;

/** What the reader in DetailReader.kt recognises, and where it belongs. */
export const kinds: Record<string, { title: string; category: string }> = {
  PASSPORT: { title: 'Passport', category: 'identity' },
  AADHAAR: { title: 'Aadhaar card', category: 'identity' },
  PAN: { title: 'PAN card', category: 'identity' },
  LICENCE: { title: 'Driving licence', category: 'vehicle' },
  PUC: { title: 'PUC certificate', category: 'vehicle' },
  MOTOR_INSURANCE: { title: 'Motor insurance', category: 'vehicle' },
  RC: { title: 'Vehicle RC', category: 'vehicle' },
};
