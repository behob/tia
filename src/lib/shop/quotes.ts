import { site } from '../../data/site';
import { productRef, type ShopCard } from './catalogue';
export const chatLink = (text: string) =>
  'https://wa.me/' + site.phoneRaw.replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
export function selectionText(cards: ShopCard[]) {
  return [
    'Hello TIA Interior, please quote these designs together.',
    ...cards.map((p) => productRef(p.id) + (cards.length <= 4 ? ' · ' + Array.from(p.name).slice(0, 55).join('') : '')),
    location.origin + '/shop/#board=' + cards.map((p) => p.id).join(','),
    'Please confirm the scope and installation timeline.',
  ].join('\n');
}
