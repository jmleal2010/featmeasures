import type { Nutrient } from 'src/types/plan';


/** Como `plain` de food.ts, sin importarlo para poder probar este archivo con `node --test` */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Tabla CIQUAL 2025 de la Anses (CC BY 4.0). Se prepara con `scripts/ciqual.py`. */
export const CIQUAL = 'CIQUAL 2025';
export const CIQUAL_URL = 'https://ciqual.anses.fr';

export type CiqualFood = { code: number; name: string; extra: Partial<Record<Nutrient, number>> };

let cache: Promise<CiqualFood[]> | undefined;
/** Son 370 kB: solo se descargan al usar el buscador. */
export const loadCiqual = () =>
  (cache ??= import('src/data/ciqual.json')
    .then(({ default: data }) => {
      const { keys, foods } = data as unknown as { keys: Nutrient[]; foods: [number, string, (number | null)[]][] };
      return foods.map(([code, name, values]) => ({
        code,
        name,
        extra: Object.fromEntries(keys.flatMap((key, i) => (values[i] === null ? [] : [[key, values[i]]]))),
      }));
    })
    .catch((error) => {
      cache = undefined; // para poder reintentar
      throw error;
    }));

// Los nombres vienen en inglés. ponytail: glosario de lo habitual; si se queda corto, traducir la tabla entera
const GLOSSARY = `aceite=oil aceituna=olive oliva=olive acelga=chard aguacate=avocado ajo=garlic albahaca=basil albaricoque=apricot alcachofa=artichoke
almeja=clam almendra=almond alubia=bean judia=bean anacardo=cashew anchoa=anchovy boqueron=anchovy apio=celery arandano=blueberry arroz=rice atun=tuna
avellana=hazelnut avena=oat azucar=sugar bacalao=cod batata=sweet+potato boniato=sweet+potato berenjena=eggplant berro=watercress bonito=tuna brocoli=broccoli
buey=beef caballa=mackerel cacahuete=peanut cacao=cocoa cafe=coffee calabacin=courgette|zucchini calabaza=pumpkin|squash calamar=squid canela=cinnamon
cangrejo=crab cebada=barley cebolla=onion centeno=rye cerdo=pork cereal=cereal cereza=cherry champinon=mushroom seta=mushroom chia=chia chocolate=chocolate
chorizo=chorizo ciruela=plum coco=coconut codorniz=quail col=cabbage coles=brussels coliflor=cauliflower conejo=rabbit cordero=lamb crema=cream nata=cream
curcuma=turmeric datil=date dorada=bream endibia=chicory|endive escarola=endive esparrago=asparagus espinaca=spinach frambuesa=raspberry fresa=strawberry
galleta=biscuit gamba=shrimp|prawn langostino=shrimp|prawn garbanzo=chick girasol=sunflower granada=pomegranate guisante=pea haba=broad+bean harina=flour higado=liver higo=fig
hinojo=fennel huevo=egg clara=egg+white yema=yolk integral=wholemeal|wholegrain|wholewheat jamon=ham jengibre=ginger kiwi=kiwi leche=milk lechuga=lettuce lenteja=lentil levadura=yeast
limon=lemon lino=flax|linseed lomo=loin lubina=bass maiz=corn|maize mandarina=clementine|mandarin mango=mango mantequilla=butter manzana=apple mejillon=mussel melocoton=peach melon=melon
merluza=hake miel=honey mora=blackberry mostaza=mustard mozzarella=mozzarella nabo=turnip naranja=orange nuez=walnut nueces=walnut ostra=oyster pan=bread papaya=papaya
pasa=raisin pasta=pasta patata=potato pato=duck pavo=turkey pechuga=breast pepino=cucumber pera=pear perejil=parsley pimenton=paprika pimiento=pepper pina=pineapple pinon=pine+nut
pipa=seed pistacho=pistachio platano=banana pollo=chicken pomelo=grapefruit puerro=leek pulpo=octopus queso=cheese quinoa=quinoa rabano=radish rape=monkfish remolacha=beetroot
repollo=cabbage requeson=ricotta rucula=rocket sal=salt salchicha=sausage salmon=salmon sandia=watermelon sardina=sardine semilla=seed sepia=cuttlefish sesamo=sesame soja=soy
solomillo=tenderloin ternera=beef|veal tofu=tofu tomate=tomato trigo=wheat trigueros=asparagus trucha=trout uva=grape vaca=beef vinagre=vinegar yogur=yogurt|yoghurt zanahoria=carrot zumo=juice
crudo=raw cocido=cooked|boiled hervido=boiled cooked asado=roasted plancha=grilled seco=dried congelado=frozen lata=canned conserva=canned escurrido=drained entero=whole
desnatado=skimmed semidesnatado=semi-skimmed ahumado=smoked verde=green|french fresco=fresh blanco=white rojo=red negro=dark|black hoja=leaf hueso=bone piel=skin verdura=vegetable fruta=fruit`;
const WORDS = new Map(
  GLOSSARY.split(/\s+/).filter((pair) => pair.includes('=')).map((pair) => {
    const [spanish, english] = pair.split('=');
    // Cada opción es una lista de palabras que tienen que estar todas
    return [spanish, english.split('|').map((option) => option.split('+'))] as const;
  })
);

const EMPTY = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'en', 'al', 'a', 'y', 'o']);
/** «lentejas» y «cocidas» también encuentran «lenteja» y «cocido» */
function translate(word: string) {
  const forms = [word, word.replace(/s$/, ''), word.replace(/es$/, ''), word.replace(/ces$/, 'z')].flatMap((w) => [w, w.replace(/a$/, 'o')]);
  const found = forms.find((form) => WORDS.has(form));
  if (!found) return [[new RegExp(`(^|[^\\p{L}])${word}`, 'u')]]; // tal cual, aunque esté a medias
  // La palabra entera, con su plural: «egg» no es «eggplant»
  return WORDS.get(found)!.map((all) => all.map((w) => new RegExp(`(^|[^\\p{L}])${w.replace(/y$/, '(y|ie)')}(s|es)?([^\\p{L}]|$)`, 'u')));
}

const MAX_RESULTS = 30;

/** Busca en español o en inglés. Primero lo crudo y lo más simple. */
export function searchCiqual(foods: CiqualFood[], text: string): CiqualFood[] {
  const words = plain(text).split(/[^\p{L}\p{N}%]+/u).filter((w) => w && !EMPTY.has(w)).map(translate);
  if (!words.length) return [];
  const rank = (name: string) => name.length - (/\b(raw|average)\b/.test(name) ? 30 : 0);
  return foods
    .map((food) => ({ food, name: plain(food.name) }))
    .filter(({ name }) => words.every((options) => options.some((all) => all.every((w) => w.test(name)))))
    .map(({ food, name }) => {
      const start = name.split(/[ ,]/, 1)[0];
      const first = words[0].some((all) => all.some((w) => w.test(start)));
      return { food, score: rank(name) - (first ? 100 : 0) };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, MAX_RESULTS)
    .map(({ food }) => food);
}
