// Fotografias do Pexels (licença Pexels: uso gratuito). Substitua pelas suas quando quiser.
const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`;
const PHOTOS: Record<string, string> = {
  'love-romance': px(2906813), 'birthday-memories': px(1449670), 'our-memories': px(984900), 'secret-surprises': px(984945),
  'special-moments': px(4015012), 'family-friendship': px(7351000), apology: px(984958),
};
export const categoryPhoto = (slug: string) => PHOTOS[slug] ?? px(7351011);
