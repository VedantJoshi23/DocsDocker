import type { Source } from '../data/types';
import { setLinked, showToast, useAppStore } from '../store/appStore';
import { rememberLinkedSources } from '../store/linkedSources';
import { documentSources } from './sources';

/** Links or unlinks. Says which, so that a repeated request cannot undo itself. */
export async function linkSource({ key, name }: Source, link: boolean) {
  if (useAppStore.getState().linked[key] === link) {
    return;
  }
  const service = documentSources[key];
  try {
    await (link ? service.link() : service.unlink());
  } catch {
    showToast(`Could not ${link ? 'link' : 'unlink'} ${name}`);
    return;
  }
  setLinked(key, link);
  await rememberLinkedSources();
}
