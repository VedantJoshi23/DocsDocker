import type { VaultDocument } from './types';
import { categoryById, documents } from './vault';

/** Every typed word must appear in the title, issuer, number or category. */
export function searchDocuments(query: string): VaultDocument[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  return documents.filter(doc => {
    const text = [doc.title, doc.issuer, doc.number, categoryById(doc.cat).name]
      .join(' ')
      .toLowerCase();
    return words.every(word => text.includes(word));
  });
}
