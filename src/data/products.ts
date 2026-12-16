import { getCollection } from 'astro:content';
export const products = (await getCollection('products')).sort((a, b) => a.id.localeCompare(b.id));
export const productHref = (id: string) => (id === '2' ? '/shop-details/' : '/shop/' + id + '/');
