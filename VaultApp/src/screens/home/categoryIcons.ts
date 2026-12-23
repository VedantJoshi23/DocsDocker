import type { ImageSourcePropType } from 'react-native';

/** Lucide icons by category id, drawn in one colour and tinted by the tile. */
export const categoryIcons: Record<string, ImageSourcePropType> = {
  identity: require('../../../assets/images/category-identity.png'),
  financial: require('../../../assets/images/category-financial.png'),
  health: require('../../../assets/images/category-health.png'),
  vehicle: require('../../../assets/images/category-vehicle.png'),
  education: require('../../../assets/images/category-education.png'),
  property: require('../../../assets/images/category-property.png'),
};
