import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapButton } from '../../components/MapButton';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Txt } from '../../components/Txt';
import { usePosition } from '../../emergency/position';
import { distance } from '../../emergency/words';
import { CityMap } from '../../map/CityMap';
import { createFollower, type Follower, type Progress } from '../../map/follow';
import { bearing, metresBetween, type Point } from '../../map/geo';
import type { Place } from '../../map/places';
import { planRoute, type Plan } from '../../map/plan';
import type { Route } from '../../map/route';
import type { Fix } from '../../native/NativeVaultHelp';
import routes from '../../native/NativeVaultRoutes';
import {
  useScreenTargets,
  type Command,
  type Target,
} from '../../number-access';
import { body, colors, cond, mono, space } from '../../theme';
import { goBack } from '../navigate';
import { findPlace, usePlaces } from '../places';
import type { VaultRoutes } from '../routes';
import { useWhereIAm } from '../usePosition';
import { sayAloud } from '../voice';
import { minutes, problems } from './RouteScreen';

type Props = NativeStackScreenProps<VaultRoutes, 'Go'>;

export function GoScreen({ route }: Props) {
  const place = usePlaces(s => findPlace(s.places, route.params.place));
  return place ? <Going to={place} /> : null;
}

const stopCommands = ['stop', 'stop navigation'].map(
  (phrase): Command => ({
    phrase,
    label: 'Go back',
    kicker: 'GOING BACK',
    run: goBack,
  }),
);

/** Moves shorter than this say nothing about the direction. */
const MOVE_M = 12;
/** A new route is not asked for more often than this. */
const AGAIN_MS = 6000;

interface Drive {
  route: Route | null;
  progress: Progress | null;
  problem: Plan['problem'] | null;
  heading: number;
}

/** Plans, follows, and plans again after a wrong turn. */
function useDrive(to: Point): Drive {
  const [drive, setDrive] = useState<Drive>({
    route: null,
    progress: null,
    problem: null,
    heading: 0,
  });
  const { latitude, longitude } = to;

  useEffect(() => {
    let stopped = false;
    let follower: Follower | null = null;
    let planning = false;
    let plannedAt = -Infinity;
    let mark: Fix | null = null;
    let heading = -1;

    const plan = async (from: Fix) => {
      if (planning || Date.now() - plannedAt < AGAIN_MS) {
        return;
      }
      planning = true;
      plannedAt = Date.now();
      const next = await planRoute(from, { latitude, longitude }, heading);
      planning = false;
      if (stopped) {
        return;
      }
      if (next.route) {
        follower = createFollower(next.route, {
          say: sayAloud,
          onOff: () => {
            follower = null;
            sayAloud('Finding a new way.');
          },
        });
        const { route } = next;
        const progress = follower.at(from);
        setDrive(old => ({ ...old, route, progress, problem: null }));
      } else {
        // An earlier route is better than none.
        setDrive(old => ({ ...old, problem: next.problem }));
      }
    };

    const moved = (fix: Fix) => {
      if (!mark) {
        mark = fix;
      } else if (metresBetween(mark, fix) > MOVE_M + fix.accuracy / 4) {
        heading = bearing(mark, fix);
        mark = fix;
      }
      if (follower) {
        const progress = follower.at(fix);
        setDrive(old => ({
          ...old,
          progress,
          heading: heading < 0 ? 0 : heading,
        }));
      }
      if (!follower) {
        plan(fix);
      }
    };

    const { fix } = usePosition.getState();
    if (fix) {
      moved(fix);
    }
    const stop = usePosition.subscribe((now, before) => {
      if (now.fix && now.fix !== before.fix) {
        moved(now.fix);
      }
    });
    routes?.keepAwake(true);
    return () => {
      stopped = true;
      stop();
      routes?.keepAwake(false);
    };
  }, [latitude, longitude]);

  return drive;
}

function Going({ to }: { to: Place }) {
  const { top } = useSafeAreaInsets();
  const { fix, state } = useWhereIAm();
  const { route, progress, problem, heading } = useDrive(to);
  /** The person looks around, so the map stays where they moved it. */
  const [loose, setLoose] = useState(false);
  const targets = useMemo(
    (): Target[] => [
      { id: 'stop', label: 'Go back', kicker: 'GOING BACK', run: goBack },
      ...(loose
        ? [
            {
              id: 'follow',
              label: 'Follow me again',
              kicker: 'SHOWING' as const,
              run: () => setLoose(false),
            },
          ]
        : []),
    ],
    [loose],
  );
  const numberOf = useScreenTargets(targets, stopCommands);
  const follow = useMemo(() => ({ bearing: heading }), [heading]);

  const arrived = progress?.arrived ?? false;
  const next = route && progress ? route.steps[progress.next] : null;
  const waiting =
    state !== 'allowed'
      ? 'Vault cannot see where you are.'
      : problem
      ? problems[problem]
      : 'Finding where you are…';

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: top + 16 }]}>
        <Txt style={styles.to}>{`TO ${to.name.toUpperCase()}`}</Txt>
        {next && progress ? (
          <>
            {!arrived && (
              <Txt style={styles.away}>{distance(progress.toNext)}</Txt>
            )}
            <Txt accessibilityRole="header" style={styles.next}>
              {arrived ? 'You have arrived' : next.text}
            </Txt>
          </>
        ) : (
          <Txt accessibilityLiveRegion="polite" style={styles.next}>
            {waiting}
          </Txt>
        )}
      </View>
      <View style={styles.map}>
        <CityMap
          free
          you={fix}
          line={route?.points}
          follow={loose ? undefined : follow}
          onTouched={() => setLoose(true)}
        >
          {loose && (
            <MapButton
              icon={require('../../../assets/images/map-here.png')}
              label="Follow me again"
              n={numberOf('follow')}
              onPress={() => setLoose(false)}
            />
          )}
        </CityMap>
      </View>
      <View style={styles.footer}>
        {progress && !arrived && (
          <Txt style={styles.left}>
            {`${distance(progress.left)} · ${minutes(
              progress.secondsLeft,
            )} left`}
          </Txt>
        )}
        <Txt style={styles.note}>
          Follow the road signs, not the phone, where they differ.
        </Txt>
        <PrimaryAction
          label="STOP"
          n={numberOf('stop')}
          size={18}
          onPress={goBack}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    minHeight: 150,
    paddingHorizontal: space.screenX,
    paddingBottom: 16,
    backgroundColor: colors.accent900,
  },
  to: {
    ...mono(10, { color: colors.onDark, tracking: 0.1, height: 1.5 }),
    opacity: 0.7,
  },
  away: { ...cond(40, { color: colors.onDark, height: 1.1 }), marginTop: 4 },
  next: { ...cond(26, { color: colors.onDark, height: 1.15 }), marginTop: 4 },
  map: { flex: 1, padding: 10 },
  footer: { paddingHorizontal: space.screenX, paddingBottom: 14, gap: 8 },
  left: cond(22, { color: colors.accent800 }),
  note: body(14, { color: colors.ink60 }),
});
