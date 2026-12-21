import { categoryUrl } from './taxonomy';
import { site } from '../../data/site';
import {
  thumbnail,
  priceLabel,
  productUrl,
  productRef,
  enquiryHref,
  whatsappHref,
  specs,
  type Product,
  type ShopCard,
} from './catalogue';

function replaceImage(img: HTMLImageElement, p: ShopCard) {
  img.alt = p.alt || p.name;
  if (img.getAttribute('src') === p.images[0]) return;
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
  img.src = p.images[0];
}
function link(el: HTMLAnchorElement, p: ShopCard) {
  el.textContent = p.name;
  el.href = productUrl(p.id);
}
export function updateCard(card: HTMLElement, p: ShopCard) {
  card.dataset.shopId = p.id;
  replaceImage(card.querySelector('img')!, { ...p, images: [thumbnail(p.images[0])] });
  const anchor = card.querySelector<HTMLAnchorElement>('.product-photo')!;
  anchor.href = productUrl(p.id);
  anchor.setAttribute('aria-label', p.name);
  card.querySelector('.design-label')!.textContent = p.group || p.category;
  link(card.querySelector('.title a')!, p);
  card.querySelector('.price')!.textContent = priceLabel(p.price, p.estimate);
  const enquiry = card.querySelector<HTMLAnchorElement>('.enquire-link')!;
  enquiry.href = enquiryHref(p);
  enquiry.setAttribute('aria-label', 'Get quote for ' + p.name);
  const chat = card.querySelector<HTMLAnchorElement>('.card-chat')!;
  chat.href = whatsappHref(site.phoneRaw, p, new URL(productUrl(p.id), location.origin).href);
  chat.setAttribute('aria-label', 'WhatsApp about ' + p.name);
  const zoom = card.querySelector<HTMLAnchorElement>('.preview-photo')!;
  zoom.href = p.images[0];
  zoom.setAttribute('aria-label', 'Enlarge ' + p.name);
}

export function details(products: Product[]) {
  const section = document.querySelector<HTMLElement>('[data-product]')!;
  const p = products.find((item) => item.id === section.dataset.product);
  if (!p) return;
  document.title = p.name + (p.estimate ? ' Dubai | TIA Interior' : ' - TIA Interior');
  const category = document.querySelector<HTMLAnchorElement>('.design-nav .category')!;
  category.textContent = p.category;
  category.href = categoryUrl(p.category);
  section.querySelector('.design-summary h1')!.textContent = p.name;
  section.querySelector('.product-list li')!.textContent = 'Category: ' + p.category;
  section.querySelector('.price')!.textContent = priceLabel(p.price, p.estimate);
  section.querySelector('.pricing-desc')!.textContent = p.description;
  section.querySelector<HTMLInputElement>('[name=topic]')!.value = p.name;
  const setField = (name: string, value: string) => {
    const field = section.querySelector<HTMLInputElement>('[name=' + name + ']');
    if (field) field.value = value;
  };
  setField('ref', productRef(p.id));
  setField('price', priceLabel(p.price, p.estimate));
  setField('url', productUrl(p.id));
  document.querySelectorAll<HTMLAnchorElement>('.whatsapp-cta').forEach((whatsapp) => {
    if (whatsapp.dataset.phone)
      whatsapp.href = whatsappHref(
        whatsapp.dataset.phone,
        p,
        new URL(productUrl(p.id), location.origin).href,
        Number(quantity?.value) || 1,
      );
  });
  section.querySelector<HTMLAnchorElement>('.quick-link')!.href = enquiryHref(p);
  section.querySelector<HTMLAnchorElement>('.open-photo')!.href = p.images[0];
  section.querySelector('.specs p')!.textContent =
    specs(p) || 'Contact the studio for measurements and finish options.';
  document.querySelector('#description p')!.textContent = p.description;
  if (specs(p)) document.querySelector('#information p')!.textContent = specs(p);
  const enquiry = enquiryHref(p);
  document.querySelectorAll<HTMLAnchorElement>('.sticky-enquire').forEach((el) => (el.href = enquiry));
  section.querySelector<HTMLAnchorElement>('.product-meta a')!.href = enquiry;
  const contact = document.querySelector<HTMLAnchorElement>('#enquiries a')!;
  contact.href = enquiry;
  contact.textContent = 'Enquire about ' + p.name;
  updateEnquiryLinks();
  replaceImage(section.querySelector('.product-details-img img')!, p);
  document.querySelector('#shop-gallery')!.replaceChildren(
    ...p.images.slice(1).map((src, i) => {
      const anchor = document.createElement('a'),
        img = new Image(76, 76);
      anchor.href = img.src = src;
      img.alt = p.name + ' view ' + (i + 2);
      anchor.appendChild(img);
      return anchor;
    }),
  );
  const related = products.filter((item) => item.id !== p.id);
  const template = document.querySelector<HTMLTemplateElement>('#related-card')!;
  const container = document.querySelector<HTMLElement>('.shop-inner')!;
  container.querySelector('.row')!.replaceChildren(
    ...related.map((item) => {
      const card = template.content.cloneNode(true) as DocumentFragment;
      updateCard(card.querySelector('.shop-item')!, item);
      return card;
    }),
  );
  container.hidden = !related.length;
}

const quantity = document.querySelector<HTMLInputElement>('#item-enquiry [name=quantity]');
const enquiryLinks = document.querySelectorAll<HTMLAnchorElement>(
  '.product-meta a[href^="/contact/"], #enquiries a, .quick-link, .sticky-enquire',
);
function updateEnquiryLinks() {
  if (!quantity) return;
  for (const link of enquiryLinks) {
    const url = new URL(link.href);
    if (quantity.validity.valid) url.searchParams.set('quantity', quantity.value);
    else url.searchParams.delete('quantity');
    link.href = url.href;
  }
}
if (quantity) {
  const updateQuantity = () => {
    updateEnquiryLinks();
    document.querySelectorAll<HTMLAnchorElement>('.whatsapp-cta').forEach((link) => {
      const url = new URL(link.href);
      const text = url.searchParams.get('text');
      if (text)
        url.searchParams.set(
          'text',
          text.replace(
            /Quantity: \d+/,
            'Quantity: ' + (quantity.validity.valid && quantity.value ? quantity.value : '1'),
          ),
        );
      link.href = url.href;
    });
  };
  if (quantity.value !== '1') updateQuantity();
  quantity.addEventListener('input', updateQuantity);
  [...enquiryLinks, ...document.querySelectorAll('.whatsapp-cta')].forEach((link) =>
    link.addEventListener('click', (e) => {
      if (!quantity.reportValidity()) e.preventDefault();
      else updateQuantity();
    }),
  );
}
