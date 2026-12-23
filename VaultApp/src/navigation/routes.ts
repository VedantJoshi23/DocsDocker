export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  Category: { catId: string };
  /** fromCat is absent when opened from Recents, so back goes home. */
  Document: { docId: string; fromCat?: string };
  Emergency: undefined;
  Info: undefined;
  Nearby: undefined;
  Route: { placeId: string };
};

export type Destination = {
  [Name in keyof RootStackParamList]: RootStackParamList[Name] extends undefined
    ? { name: Name; params?: undefined }
    : { name: Name; params: RootStackParamList[Name] };
}[keyof RootStackParamList];

/**
 * The whole back rule. Every jump installs this stack, so the header button,
 * "0", Android back and the iOS swipe all pop to the same place.
 */
export function stackFor(destination: Destination): Destination[] {
  const home: Destination = { name: 'Home' };
  switch (destination.name) {
    // Setup is never beneath another screen, so nothing can go back to it.
    case 'Onboarding':
    case 'Home':
      return [destination];
    case 'Document': {
      const { fromCat } = destination.params;
      return fromCat
        ? [home, { name: 'Category', params: { catId: fromCat } }, destination]
        : [home, destination];
    }
    case 'Route':
      return [home, { name: 'Nearby' }, destination];
    default:
      return [home, destination];
  }
}
