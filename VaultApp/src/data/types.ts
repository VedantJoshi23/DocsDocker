export type DocSource = 'DIGILOCKER' | 'DRIVE' | 'UPLOADED';

export interface Category {
  id: string;
  name: string;
  sub: string;
}

export interface VaultDocument {
  id: string;
  cat: string;
  title: string;
  issuer: string;
  number: string;
  valid: string;
  source: DocSource;
  offline: string;
}

export interface Place {
  id: string;
  name: string;
  type: string;
  hours: string;
  dist: string;
  mins: string;
  via: string;
  phone: string;
  /** Position on the schematic map, in percent. */
  x: number;
  y: number;
  steps: { text: string; d: string }[];
}

export type SourceKey = 'digilocker' | 'drive' | 'parivahan';

export interface Source {
  key: SourceKey;
  name: string;
  note: string;
}
