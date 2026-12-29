import { site } from '../../data/site';
import { estimateLabel, productRef, unitFils, type QuoteCard } from './catalogue';
export const chatLink = (text: string) =>
  'https://wa.me/' + site.phoneRaw.replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
export function quantity(value?: string) {
  return value && /^(?:[1-9]\d?|100)$/.test(value) ? Number(value) : 1;
}
export function boardLink(ids: string[], counts: Map<string, number>, compare = false) {
  const amounts = ids.map((id) => counts.get(id) || 1);
  return (
    location.origin +
    '/shop/#' +
    (compare ? 'compare' : 'board') +
    '=' +
    ids.join(',') +
    (amounts.some((n) => n !== 1) ? '&qty=' + amounts.join(',') : '')
  );
}
export function lineFils(card: QuoteCard, counts: Map<string, number>) {
  const unit = unitFils(card.price);
  return unit === null ? null : unit * (counts.get(card.id) || 1);
}
export function budget(cards: QuoteCard[], counts: Map<string, number>) {
  return estimateLabel(cards.map((card) => lineFils(card, counts)));
}
export function selectionText(cards: QuoteCard[], counts: Map<string, number>) {
  return [
    'Hello TIA Interior, please quote the following selection.',
    ...cards.map(
      (p) =>
        productRef(p.id) +
        (cards.length <= 4 ? ' · ' + Array.from(p.name).slice(0, 55).join('') : '') +
        ' × ' +
        (counts.get(p.id) || 1),
    ),
    budget(cards, counts),
    boardLink(
      cards.map((p) => p.id),
      counts,
    ),
    'Please confirm the scope and installation timeline.',
  ].join('\n');
}
