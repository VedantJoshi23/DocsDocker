import { forTheEar } from '../wording';

// Written by the route planner, for real roads around Ahmedabad.
test.each([
  ['Turn left onto Relief Road.', 'Turn left onto Relief Road.'],
  [
    'Turn right. Then, in 100 meters, Turn left onto Jantanagar road.',
    'Turn right, then, in 100 meters, turn left onto Jantanagar road.',
  ],
  [
    'Drive south on Ashram Road, SH41. Then Make a right U-turn to stay on Ashram Road.',
    'Drive south on Ashram Road, then make a right U-turn to stay on Ashram Road.',
  ],
  [
    'Enter Koba Circle and take the 3rd exit onto Gandhinagar-Ahmedabad Highway, SH71.',
    'At Koba Circle, take the 3rd exit onto Gandhinagar-Ahmedabad Highway.',
  ],
  [
    'Enter the roundabout and take the 4th exit.',
    'At the roundabout, take the 4th exit.',
  ],
  ['Bear left onto NH8.', 'Bear left onto National Highway 8.'],
  ['Turn left onto SH 41.', 'Turn left onto State Highway 41.'],
  ['Bear right onto NH48, NH47.', 'Bear right onto National Highway 48.'],
  [
    'Bear right onto NH48/NH47/Sardar Patel Ring Road.',
    'Bear right onto Sardar Patel Ring Road.',
  ],
  [
    'Exit the roundabout onto Raksha Shakti Flyover/SH71. Continue on SH71.',
    'Exit the roundabout onto Raksha Shakti Flyover. Continue on State Highway 71.',
  ],
  [
    'Bear left onto Dr. Ambedkar Road. Then Your destination will be on the left.',
    'Bear left onto Doctor Ambedkar Road, then your destination will be on the left.',
  ],
  ['Turn left onto 132 Ft. Ring Road.', 'Turn left onto 132 feet Ring Road.'],
  ['Enter CH-2 and take the 1st exit.', 'At CH-2, take the 1st exit.'],
])('%s', (written, said) => {
  expect(forTheEar(written)).toBe(said);
});
