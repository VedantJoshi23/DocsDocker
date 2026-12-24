import type { VaultDocument } from './documents';
import { dayInWords } from './dates';
import type { Note, Person } from './people';

export interface Section {
  id: string;
  name: string;
  /** Example for the first line a person adds. */
  example: string;
  /** Which documents show a line here, and what it says. */
  from: (doc: VaultDocument) => string | null;
}

const insures = (doc: VaultDocument) => doc.kind === 'MOTOR_INSURANCE';

/** The groups of the design, in its order. */
export const sections: Section[] = [
  {
    id: 'dates',
    name: 'Important dates',
    example: 'Wedding anniversary',
    from: doc => doc.expiry && `Expires ${dayInWords(doc.expiry)}`,
  },
  {
    id: 'identity',
    name: 'Identification',
    example: 'Ration card',
    from: doc => (doc.category === 'identity' ? doc.number : null),
  },
  {
    id: 'insurance',
    name: 'Insurance',
    example: 'Life insurance policy',
    from: doc => (insures(doc) ? doc.number : null),
  },
  {
    id: 'vehicle',
    name: 'Vehicle',
    example: 'Registration',
    from: doc =>
      doc.category === 'vehicle' && !insures(doc) ? doc.number : null,
  },
  {
    id: 'financial',
    name: 'Financial references',
    example: 'Savings account',
    from: doc => (doc.category === 'financial' ? doc.number : null),
  },
];

export interface Line {
  id: string;
  label: string;
  value: string;
  /** Typed in here, so it can be changed here. */
  note: boolean;
}

/** Numbers and dates come from the documents, so nobody types them twice. */
export function linesOf(
  section: Section,
  documents: VaultDocument[],
  notes: Note[],
  person: Person | undefined,
): Line[] {
  const lines: Line[] = [];
  for (const doc of documents) {
    const value = section.from(doc);
    if (value) {
      lines.push({ id: doc.id, label: doc.title, value, note: false });
    }
  }
  if (section.id === 'identity' && person?.abha) {
    lines.push({ id: 'abha', label: 'ABHA', value: person.abha, note: false });
  }
  for (const note of notes) {
    if (note.section === section.id && note.personId === person?.id) {
      lines.push({ ...note, note: true });
    }
  }
  return lines;
}
