import type { Session } from '../app/session';
import { CUP, POINTS, YOU, type Standing } from './cup';
import { texts } from '../texts';
import { DRIVERS } from './drivers';
import { emblem, METALS } from './emblem';
import { PAINTS } from './minimap';

/** So viele Zeilen hat der Zwischenstand. Liegt der Spieler dahinter, kommt seine dazu. */
const ROWS = 8;

export const nameOf = (who: number): string => (who === YOU ? texts.you : DRIVERS[who % DRIVERS.length]!.name);

function line({ who, place, points: sum, gained, climbed }: Standing): string {
  const move = climbed > 0 ? `<i class="rose">▲${climbed}</i>` : climbed < 0 ? `<i class="fell">▼${-climbed}</i>` : '<i></i>';
  const paint = who === YOU ? 'var(--me)' : PAINTS[who % PAINTS.length]!;
  return `<p${who === YOU ? ' class="me"' : ''}><b>${place}</b>${move}<u style="background:${paint}"></u><span>${nameOf(who)}</span><em>+${gained}</em><strong>${sum}</strong></p>`;
}

/** Wie weit es nach vorn ist. Bei gleichen Punkten steht dabei, warum trotzdem einer vorn liegt. */
export function gapLine(table: readonly Standing[]): string {
  const { cup, points } = texts;
  const at = table.findIndex((s) => s.who === YOU);
  const me = table[at]!;
  const even = [table[at - 1], table[at + 1]].find((s) => s?.points === me.points);
  if (even) return (even.best === me.best ? cup.levelLast : cup.levelSingle)(nameOf(even.who));
  if (at === 0) return table[1] ? cup.ahead(me.points - table[1].points, nameOf(table[1].who)) : points(me.points);
  const [goal, name] = at < 3 ? [table[0]!, nameOf(table[0]!.who)] : [table[2]!, cup.third];
  return goal.points === me.points ? cup.level(name) : cup.behind(goal.points - me.points, name);
}

/** Die vier Strecken: Ergebnis, was als Nächstes kommt, was noch fehlt. */
function plan({ cup, raced }: Session): string {
  return CUP.tracks.map(({ layout, tint }, i) => {
    const place = (cup?.races[i]?.indexOf(YOU) ?? 0) + 1;
    const [state, below] = i < raced ? ['past', texts.cup.passed(place, POINTS[place - 1] ?? 0)] : i === raced ? ['now', texts.cup.next] : ['', i === CUP.tracks.length - 1 ? texts.cup.last : texts.cup.later];
    return `<li class="${state}" style="--c:${tint}"><b>${layout.name}</b><span>${below}</span></li>`;
  }).join('');
}

/** Zwischenstand nach einem Rennen, nach dem letzten der Endstand mit allen. */
export function standingsPage(session: Session): string {
  const { table, mine, raced, complete } = session;
  const shown = complete ? table : table.slice(0, ROWS);
  const own = complete || mine.place <= ROWS ? '' : `<hr />${line(mine)}`;
  return `<header><p>${complete ? CUP.name : texts.cup.after(raced, CUP.tracks.length)}</p><h2>${complete ? texts.cup.final : texts.cup.standings}</h2></header>
    <div class="rows${complete ? ' all' : ''}">${shown.map(line).join('')}${own}${complete ? '' : `<small class="note">${gapLine(table)}</small>`}</div>
    <aside>${emblem(complete ? { place: mine.place, text: String(mine.place) } : { raced, next: raced, text: String(raced), small: '/4' })}<ol>${plan(session)}</ol></aside>`;
}

/** Siegerehrung: der Platz des Spielers, darunter schwebt über jedem Gleiter, wer darin sitzt. */
export function honorPage({ cup, table, mine: { place, points: sum } }: Session): string {
  const top = place <= METALS.length;
  const best = Math.min(...(cup?.races ?? []).map((r) => r.indexOf(YOU) + 1));
  const facts = place === 1 ? texts.cup.of(sum, CUP.tracks.length * POINTS[0]!) : top ? gapLine(table) : texts.cup.best(sum, best);
  const plates = top ? table.slice(0, METALS.length).map((s, i) => `<div class="tag${s.who === YOU ? ' me' : ''}" style="--metal:${METALS[i]}"><div><b>${i + 1}</b><span>${nameOf(s.who)}<small>${texts.points(s.points)}</small></span></div></div>`).join('') : '';
  return `<div class="honor">${emblem(top ? { place, text: String(place) } : { text: String(place) })}<p>${CUP.name}</p><h2${top ? ` style="color:${METALS[place - 1]}"` : ''}>${place === 1 ? texts.cup.champion : texts.place(place)}</h2><p class="facts">${cup ? `${texts.levels[cup.level]}, ${facts[0]!.toLowerCase()}${facts.slice(1)}` : facts}</p></div>${plates}`;
}
