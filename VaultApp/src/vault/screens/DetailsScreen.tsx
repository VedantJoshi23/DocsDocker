import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Choice } from '../../components/Choice';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { useScrollReveal } from '../../components/useScrollReveal';
import files, { type FoundDetails } from '../../native/NativeVaultFiles';
import { firstName, useShown } from '../../family/shown';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { forgetArrival, useArrival } from '../arrival';
import { categories, kinds } from '../categories';
import { asTyped, dayInWords, parseTyped, typedDate, type Day } from '../dates';
import {
  addDocument,
  changeDocument,
  useDocuments,
  type VaultDocument,
} from '../documents';
import { say } from '../message';
import { goBack, openFromHome } from '../navigate';
import { usePeople } from '../people';
import { PageImage } from '../PageImage';
import { askForReminders } from '../reminders';
import type { VaultRoutes } from '../routes';
import { useFormTargets } from '../useFormTargets';

type Props = NativeStackScreenProps<VaultRoutes, 'Details'>;

const nothingFound: FoundDetails = {
  kind: null,
  number: null,
  expiry: null,
  neverExpires: false,
};

/** "scan_licence-2.pdf" becomes "scan licence 2". Names made by cameras say nothing. */
function titleFrom(name: string | null): string {
  const title = (name ?? '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return /[a-z]{4}/i.test(title) &&
    !/^(img|image|photo|scan|screenshot|document|whatsapp|pxl)\b/i.test(title)
    ? title
    : '';
}

/** Reads the new file, if there is one, before the person checks the details. */
export function DetailsScreen({ route }: Props) {
  const { id, file: hasFile } = route.params;
  const old = useDocuments(s => s.documents?.find(d => d.id === id));
  const arrival = useArrival(s => s.current);
  const ready = hasFile && arrival.stage === 'ready' ? arrival : null;
  const file = ready?.file;
  const [found, setFound] = useState<FoundDetails | null>(
    hasFile ? null : nothingFound,
  );

  useEffect(() => {
    let stale = false;
    if (file) {
      files!.details(file.data, file.password).then(
        details => stale || setFound(details),
        () => stale || setFound(nothingFound),
      );
    }
    return () => {
      stale = true;
    };
  }, [file]);

  return found ? (
    <Form old={old ?? null} found={found} arrival={ready} />
  ) : (
    <Reading arrival={ready} />
  );
}

type Ready = Extract<
  ReturnType<typeof useArrival.getState>['current'],
  { stage: 'ready' }
>;

const noTargets: Target[] = [];

function Reading({ arrival }: { arrival: Ready | null }) {
  useScreenTargets(noTargets);
  return (
    <Screen>
      <ScreenHeader
        title="Reading the document"
        meta="ON THIS PHONE, WITHOUT THE INTERNET"
        onBack={goBack}
      />
      <View style={styles.block}>
        <PageImage
          page={arrival?.page ?? null}
          height={240}
          text="Reading…"
          label="The first page of the file"
        />
        <Txt accessibilityLiveRegion="polite" style={body(17)}>
          Looking for the number and the expiry date…
        </Txt>
      </View>
    </Screen>
  );
}

type ExpiryChoice = 'found' | 'typed' | 'none';

interface FormProps {
  old: VaultDocument | null;
  found: FoundDetails;
  arrival: Ready | null;
}

function Form({ old, found, arrival }: FormProps) {
  const known = found.kind ? kinds[found.kind] : undefined;
  const [title, setTitle] = useState(
    old?.title ?? known?.title ?? titleFrom(arrival?.file.name ?? null),
  );
  const [category, setCategory] = useState<string | null>(
    old?.category ?? known?.category ?? null,
  );
  const people = usePeople(s => s.people) ?? [];
  const vault = useShown(s => s.vault);
  const [personId, setPersonId] = useState(old?.personId ?? null);
  const [number, setNumber] = useState(found.number ?? old?.number ?? '');
  // An edit starts from what was confirmed before. A new file has its own date.
  const kept: Day | null = arrival ? null : old?.expiry ?? null;
  const [choice, setChoice] = useState<ExpiryChoice | null>(() => {
    if (kept) {
      return 'typed';
    }
    return found.neverExpires || !arrival ? 'none' : null;
  });
  const [typed, setTyped] = useState(kept ? asTyped(kept) : '');
  const [problem, setProblem] = useState<string | null>(null);
  const saving = useRef(false);
  const titleInput = useRef<TextInputInstance>(null);
  const numberInput = useRef<TextInputInstance>(null);
  const dateInput = useRef<TextInputInstance>(null);
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();

  const typedDay = parseTyped(typed);
  const save = async () => {
    const complain = (section: string, text: string) => {
      setProblem(text);
      reveal(section);
    };
    if (title.trim() === '') {
      return complain('name', 'Please give the document a name.');
    }
    if (category === null) {
      return complain('category', 'Please choose where it belongs.');
    }
    if (choice === null) {
      return complain('expiry', 'Please choose when it expires.');
    }
    if (choice === 'typed' && !typedDay) {
      return complain('expiry', 'Please type the full date, like 04/02/2027.');
    }
    if (saving.current) {
      return;
    }
    saving.current = true;
    const details = {
      title,
      category,
      kind: found.kind ?? old?.kind ?? null,
      number,
      personId,
      expiry: { found: found.expiry, typed: typedDay, none: null }[choice],
    };
    try {
      let id = old?.id;
      if (id) {
        await changeDocument(id, details, arrival?.file);
      } else {
        id = await addDocument(details, arrival!.file);
      }
      if (arrival) {
        forgetArrival();
      }
      say('Saved');
      openFromHome({ name: 'Document', params: { id } });
      if (details.expiry) {
        askForReminders().catch(() => {});
      }
    } catch {
      setProblem('It could not be saved. Nothing was changed. Try again.');
    } finally {
      saving.current = false;
    }
  };

  const expiryChoices: { id: ExpiryChoice; label: string }[] = [
    ...(found.expiry
      ? [
          {
            id: 'found' as const,
            label: `Yes, it expires on ${dayInWords(found.expiry)}`,
          },
        ]
      : []),
    {
      id: 'typed',
      label: found.expiry ? 'Another date' : 'I will type the date',
    },
    { id: 'none', label: 'It has no expiry date' },
  ];
  // Asked only once there is someone without a phone.
  const family = people.filter(p => !p.owner);
  const whose: { id: string | null; label: string }[] =
    family.length > 0
      ? [
          {
            id: null,
            label: vault ? firstName(vault.name) : 'Mine',
          },
          ...family.map(({ id, name }) => ({ id, label: name })),
        ]
      : [];
  const chooseExpiry = (next: ExpiryChoice) => {
    setChoice(next);
    setProblem(null);
    if (next === 'typed') {
      // The box appears with this choice.
      setTimeout(() => dateInput.current?.focus(), 50);
    }
  };

  const targets: Target[] = [
    {
      id: 'name',
      label: 'Name of the document',
      kicker: 'OPENING',
      run: () => titleInput.current?.focus(),
    },
    ...whose.map(
      ({ id, label }): Target => ({
        id: `whose:${id}`,
        label,
        kicker: 'CHOOSING',
        run: () => setPersonId(id),
      }),
    ),
    ...categories.map(
      ({ id, name }): Target => ({
        id: `category:${id}`,
        label: name,
        kicker: 'CHOOSING',
        run: () => setCategory(id),
      }),
    ),
    {
      id: 'number',
      label: 'Number on the document',
      kicker: 'OPENING',
      run: () => numberInput.current?.focus(),
    },
    ...expiryChoices.map(
      ({ id, label }): Target => ({
        id: `expiry:${id}`,
        label,
        kicker: 'CHOOSING',
        run: () => chooseExpiry(id),
      }),
    ),
    { id: 'save', label: 'Save', kicker: 'SAVING', run: save },
  ];
  const numberOf = useFormTargets(targets);

  const intro = !arrival
    ? null
    : found.kind || found.expiry
    ? 'Oritra read these from the document. Please compare them with the picture.'
    : 'Oritra could not read this one by itself. Please fill it in.';

  return (
    <Screen {...scrollProps}>
      <ScreenHeader
        title={arrival ? 'Is this right?' : 'Change the details'}
        meta={
          arrival
            ? vault
              ? `FOR ${firstName(vault.name).toUpperCase()}’S VAULT`
              : 'CHECK, THEN SAVE'
            : 'THE DOCUMENT ITSELF STAYS'
        }
        onBack={goBack}
      />
      {arrival && (
        <View style={styles.block}>
          <PageImage
            page={arrival.page}
            height={240}
            text=""
            label="The first page of the file"
          />
          <Txt style={body(16)}>{intro}</Txt>
        </View>
      )}
      <View style={styles.block} onLayout={onSectionLayout('name')}>
        <TextField
          inputRef={titleInput}
          label="Name"
          n={numberOf('name')}
          placeholder="For example, Passport"
          value={title}
          onChangeText={setTitle}
          maxLength={80}
        />
      </View>
      {whose.length > 0 && (
        <View style={styles.block}>
          <SectionEyebrow>Whose it is</SectionEyebrow>
          <View style={styles.choices}>
            {whose.map(({ id, label }) => (
              <View key={label} style={styles.half}>
                <Choice
                  label={label}
                  n={numberOf(`whose:${id}`)}
                  selected={personId === id}
                  onPress={() => setPersonId(id)}
                />
              </View>
            ))}
          </View>
        </View>
      )}
      <View style={styles.block} onLayout={onSectionLayout('category')}>
        <SectionEyebrow>Where it belongs</SectionEyebrow>
        <View style={styles.choices}>
          {categories.map(({ id, name }) => (
            <View key={id} style={styles.half}>
              <Choice
                label={name}
                n={numberOf(`category:${id}`)}
                selected={category === id}
                onPress={() => setCategory(id)}
              />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.block}>
        <TextField
          inputRef={numberInput}
          label="Number, if it has one"
          n={numberOf('number')}
          autoCapitalize="characters"
          value={number}
          onChangeText={setNumber}
          maxLength={60}
        />
      </View>
      <View style={styles.block} onLayout={onSectionLayout('expiry')}>
        <SectionEyebrow>When it expires</SectionEyebrow>
        {arrival && !found.expiry && !found.neverExpires && (
          <Txt style={body(16, { color: colors.ink60 })}>
            No expiry date was found. Please look for one on the document.
          </Txt>
        )}
        {expiryChoices.map(({ id, label }) => (
          <Choice
            key={id}
            label={label}
            n={numberOf(`expiry:${id}`)}
            selected={choice === id}
            onPress={() => chooseExpiry(id)}
          />
        ))}
        {choice === 'typed' && (
          <TextField
            inputRef={dateInput}
            label="Day, month, year"
            keyboardType="number-pad"
            placeholder="DD/MM/YYYY"
            value={typed}
            onChangeText={text => setTyped(typedDate(text))}
            note={
              typedDay
                ? dayInWords(typedDay)
                : typed.length === 10
                ? 'There is no such date.'
                : null
            }
          />
        )}
      </View>
      <View style={[styles.block, styles.last]}>
        {problem && (
          <Txt accessibilityLiveRegion="assertive" style={styles.problem}>
            {problem}
          </Txt>
        )}
        <PrimaryAction
          label={arrival ? 'YES, SAVE IT' : 'SAVE'}
          n={numberOf('save')}
          size={18}
          onPress={save}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 18, paddingHorizontal: space.screenX, gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tileGap },
  half: { flexBasis: '47%', flexGrow: 1 },
  problem: body(17, { strong: true, color: colors.accent800 }),
  last: { paddingBottom: 24 },
});
