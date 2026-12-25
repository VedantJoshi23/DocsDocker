/** A number that a road has besides its name, such as SH41 or NH 147. */
const REF = '[NS]H ?\\d+[A-Z]?';

const after = new RegExp(`(?:/|, )${REF}(?=$|[/,. ])`, 'g');
const before = new RegExp(`\\b${REF}(?:/|, )(?=[A-Z])`, 'g');
const alone = new RegExp(`\\b([NS])H ?(\\d+[A-Z]?)\\b`, 'g');

/**
 * A direction as a person beside the driver would say it. The route planner writes "Turn right.
 * Then, in 100 meters, Turn left onto Ashram Road, SH41."
 */
export const forTheEar = (text: string) =>
  text
    // One name for a road is enough, and it is the one people know.
    .replace(after, '')
    .replace(before, '')
    .replace(
      alone,
      (_, kind, number) =>
        `${kind === 'N' ? 'National' : 'State'} Highway ${number}`,
    )
    .replace(/\//g, ', ')
    .replace(/\bDr\. /g, 'Doctor ')
    .replace(/\bFt\. /g, 'feet ')
    .replace(/\bEnter (?!the )(.+?) and take /g, 'At $1, take ')
    .replace(/\bEnter the roundabout and take /g, 'At the roundabout, take ')
    // One sentence, so that the voice does not drop in between.
    .replace(
      /\. Then(,? (?:in [^,]+, )?)([A-Z])/g,
      (_, link, first) => `, then${link}${first.toLowerCase()}`,
    );
