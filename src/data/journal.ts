import type { ProductVisual } from './products';

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
  list?: string[];
}

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  cover: ProductVisual;
  sections: ArticleSection[];
}

export const ARTICLES: Article[] = [
  {
    slug: 'cuidado-de-velas-artesanales',
    title: 'Cómo cuidar tus velas artesanales para que duren más',
    excerpt:
      'Pequeños gestos hacen una gran diferencia: desde el primer encendido hasta la forma de guardar tu arreglo cuando no está encendido.',
    category: 'Guías de cuidado',
    date: '2026-11-18',
    readTime: '5 min de lectura',
    cover: {
      container: 'redondo',
      figures: [{ type: 'rosa', color: 'latte', x: 50, y: 51, rot: -8 }],
    },
    sections: [
      {
        paragraphs: [
          'Una vela artesanal de cera vegetal está hecha para acompañarte, no para apurarse. A diferencia de las velas industriales de parafina, nuestra cera de soya tiene un punto de fusión más bajo y un aroma más limpio, por lo que agradece los encendidos lentos y constantes. Con unos pocos cuidados básicos puedes disfrutar tu arreglo por mucho más tiempo y conservar sus figuras intactas.',
          'Antes de encender cualquier pieza, revisa que la mecha esté derecha y corta. Si sobresale demasiado, el fuego será más grande de lo necesario y consumirá la cera más rápido.',
        ],
      },
      {
        heading: 'El primer encendido: paciencia y mecha corta',
        paragraphs: [
          'El primer encendido es el más importante. Retira el lazo, el papel de seda y cualquier elemento decorativo que no sea cera. Recorta la mecha a unos 5 milímetros y enciende la vela en un lugar ventilado, lejos de cortinas y corrientes de aire.',
          'Cuando las figuras decorativas empiezan a fundirse, la cera se nivela poco a poco. Si notas que la llama se inclina demasiado o produce humo negro, apágala, deja enfriar y vuelve a recortar la mecha. Nunca uses agua para apagar una vela: tapa la llama con un apagavelas o sopla con suavidad.',
        ],
      },
      {
        heading: 'Sesiones de una a dos horas',
        paragraphs: [
          'Las velas de soya rinden mejor en sesiones de una a dos horas. Encenderlas durante muchas horas seguidas puede sobrecalentar el vidrio y deformar las figuras que aún no se han fundido. Si quieres varias horas de aroma, enciende tu vela, apágala al llegar a las dos horas y vuelve a encenderla cuando el recipiente esté tibio, no caliente.',
          'Deja siempre al menos un centímetro de cera en el fondo antes de dar por terminada la vela. Así evitas que el vidrio se sobrecaliente y puedes reutilizar el recipiente como florero, porta pinceles o portajoyas.',
        ],
      },
      {
        heading: 'Cómo guardar tu arreglo cuando no está encendido',
        paragraphs: [
          'El polvo es el enemigo silencioso de las velas decorativas. Cuando no la estés usando, cubre el arreglo con su caja de regalo o con una campana de vidrio. Evita dejarlo cerca de la ventana: el sol directo puede decolorar los tonos más delicados, como el coral y el rosa.',
          'Si tu vela tiene figuras que sobresalen, como nuestro Nacimiento o los copos de nieve, manipúlala siempre desde el recipiente y no desde las figuras. La cera es resistente, pero el calor de las manos puede marcar los relieves más finos.',
        ],
        list: [
          'Recorta la mecha a 5 mm antes de cada encendido.',
          'No dejes la vela encendida más de dos horas seguidas ni sin supervisión.',
          'Mantén alejada de niños, mascotas y corrientes de aire.',
          'Guárdala tapada, en un lugar fresco y sin sol directo.',
          'Reutiliza el vidrio cuando la cera se termine.',
        ],
      },
      {
        heading: 'Un ritual, no una prisa',
        paragraphs: [
          'Cuidar una vela artesanal también es una forma de cuidar el momento en que la enciendes. Elige un espacio tranquilo, respira y disfruta cómo la luz cálida transforma tu mesa. Si tienes dudas sobre cómo encender tu arreglo o quieres un diseño especial, escríbenos por WhatsApp: con gusto te acompañamos.',
        ],
      },
    ],
  },
  {
    slug: 'ideas-de-regalo-con-velas',
    title: '5 ideas de regalo con velas artesanales que sí sorprenden',
    excerpt:
      'Desde un ramo que nunca se marchita hasta un nacimiento para estrenar en diciembre: cómo elegir el arreglo perfecto según la persona.',
    category: 'Ideas para regalar',
    date: '2026-11-26',
    readTime: '6 min de lectura',
    cover: {
      container: 'redondo',
      figures: [
        { type: 'rosa', color: 'mandarina', x: 50, y: 42, rot: -12 },
        { type: 'mini', color: 'mandarina', x: 36, y: 59, rot: 18 },
        { type: 'osito', color: 'mandarina', x: 62, y: 58, rot: 8 },
      ],
    },
    sections: [
      {
        paragraphs: [
          'Regalar una vela artesanal es regalar un rato de calma. Pero no todas las velas son iguales: la forma de las figuras, el color de la cera y el recipiente que las contiene convierten cada pieza en un mensaje distinto. Estas son cinco ideas para ayudarte a elegir según la ocasión y la personalidad de quien la recibe.',
        ],
      },
      {
        heading: '1. Para quien ama las flores: un ramo que no se marchita',
        paragraphs: [
          'Si buscas un regalo romántico o un detalle para una amiga que llena su casa de flores, un ramo de peonías y rosas en cera es una apuesta segura. El Dúo de Rosas combina peonía durazno, rosa marfil y un toque mandarina: florece todos los días y no necesita agua.',
          'Puedes personalizar los colores desde nuestro diseñador y convertir el ramo en una pieza única. Si quieres ir más allá, agrega una tarjeta escrita a mano con el mensaje que quieras dejar.',
        ],
      },
      {
        heading: '2. Para una mesa dulce: ositos y copos de nieve',
        paragraphs: [
          'Los ositos y los copos de nieve tienen algo que enternece a todo el mundo. El Trío de Copos, con su osito de carita dulce y tres copos de nieve, es ideal para dar la bienvenida a un bebé, agradecer a una profesora o alegrar una repisa.',
          'Si la persona que lo recibe vive lejos, pídelo con despacho a domicilio: cada pieza viaja protegida en su caja de regalo.',
        ],
      },
      {
        heading: '3. Para estrenar diciembre: un nacimiento artesanal',
        paragraphs: [
          'El Nacimiento Belén es una de nuestras piezas más especiales. La gruta, la Sagrada Familia y las flores de la cima están esculpidas en cera marfil, con pequeñas hojas verdes que aportan color. Es un regalo con significado para abuelas, madrinas o familias que disfrutan armar su pesebre cada año.',
          'Al encenderlo, la escena se ilumina desde dentro y se convierte en el centro de la mesa navideña. Te recomendamos encenderlo por primera vez en una superficie plana y resistente al calor.',
        ],
      },
      {
        heading: '4. Para un espacio de trabajo: calma en tonos neutros',
        paragraphs: [
          'La Rosa Latte es discreta, elegante y combina con cualquier decoración. Su tono entre café suave y arena es perfecto para escritorios, bibliotecas o mesas de noche. Si la persona pasa muchas horas frente al computador, este regalo le recordará la importancia de hacer una pausa.',
        ],
      },
      {
        heading: '5. Para quien lo tiene todo: diseña su arreglo',
        paragraphs: [
          'Cuando no sabes qué elegir, la mejor opción es crear una composición desde cero. En nuestro diseñador puedes arrastrar las figuras que quieras a un vaso o fuente, cambiar sus colores y ver el precio en tiempo real. Nosotros recibimos tu patrón exacto y lo vertemos a mano.',
          '¿Quieres agregar una dedicatoria? Escríbenos por WhatsApp con el nombre de quien recibe y la fecha en que lo necesita. Te ayudamos a coordinar el envío y te confirmamos la disponibilidad de cada tono.',
        ],
        list: [
          'Elige un color protagonista y uno o dos tonos que lo acompañen.',
          'Si es para una fecha especial, agenda tu pedido con al menos cinco días de anticipación.',
          'Cuéntanos la ocasión: podemos sugerirte el formato y la tarjeta adecuados.',
        ],
      },
    ],
  },
  {
    slug: 'nacimiento-de-cera-navidad',
    title: 'Nacimiento de cera: una tradición navideña hecha a mano',
    excerpt:
      'Te contamos cómo nace nuestra pieza más especial de diciembre y cómo incorporarla a tu mesa sin perder la tradición.',
    category: 'Navidad',
    date: '2026-12-03',
    readTime: '4 min de lectura',
    cover: {
      container: 'cuadrado',
      figures: [{ type: 'nacimiento', color: 'marfil', x: 50, y: 52, rot: 0 }],
    },
    sections: [
      {
        paragraphs: [
          'En Maison Dao crecimos viendo cómo se armaba el pesebre apenas empezaban a sonar los villancicos. El Nacimiento Belén nació de ese recuerdo: quisimos llevar la escena navideña a una pieza de cera que se pudiera mirar, tocar y, sobre todo, encender.',
          'Cada nacimiento se vierte a mano en cera de soya color marfil. La gruta tiene un relieve tejido que imita la piedra y la paja; en su interior, las figuras de la Sagrada Familia descansan alrededor del pesebre. Un ramito de flores blancas corona la cima y las hojas verdes se colocan una a una antes de que la cera termine de enfriarse.',
        ],
      },
      {
        heading: 'Una pieza para mirar antes de encender',
        paragraphs: [
          'Las velas decorativas tienen dos vidas. La primera es la de la contemplación: el Nacimiento Belén luce como una escultura en la repisa, la mesa del comedor o la entrada de la casa. La segunda comienza cuando decides encenderlo y la luz se filtra entre los relieves de la gruta.',
          'Recomendamos disfrutarlo primero como objeto decorativo durante diciembre y encenderlo en momentos especiales: la cena de Nochebuena, la mañana de Navidad o la reunión familiar de Año Nuevo. Así conservarás sus detalles por más temporadas.',
        ],
      },
      {
        heading: 'Cómo integrarlo a tu decoración',
        paragraphs: [
          'El marfil combina con casi cualquier paleta navideña. Si tu mesa es de tonos cálidos, acompáñalo con madera, lino y luces bajas. Si prefieres un estilo más fresco, agrégalo junto a ramas de pino y servilletas verde salvia.',
          'También puedes combinarlo con otros tonos de nuestra colección. En el diseñador puedes cambiar el color de la cera del nacimiento y acompañarlo con copos de nieve o un osito. Hay quienes prefieren una escena completa en marfil y quienes se atreven con un nacimiento durazno o moka.',
        ],
        list: [
          'Colócalo sobre una superficie plana y resistente al calor.',
          'Recorta la mecha a 5 mm antes del primer encendido.',
          'No lo enciendas cerca de adornos de papel, ramas secas o cortinas.',
          'Guárdalo en su caja, en un lugar fresco y seco, cuando termine la temporada.',
        ],
      },
      {
        heading: 'Hecho a mano, como la tradición',
        paragraphs: [
          'Ningún nacimiento queda idéntico a otro: pequeñas variaciones en el relieve, en las hojas o en el brillo de la cera son parte de su carácter artesanal. Si buscas un regalo con historia para esta Navidad, el Nacimiento Belén está disponible en edición limitada. Puedes pedirlo directo desde la tienda o escribirnos por WhatsApp para coordinar entregas especiales.',
        ],
      },
    ],
  },
  {
    slug: 'combinar-colores-de-velas',
    title: 'Cómo combinar colores de velas para decorar tu casa',
    excerpt:
      'Mandarina, coral, marfil y latte: una guía sencilla para crear arreglos armónicos con la paleta de Maison Dao.',
    category: 'Decoración',
    date: '2026-12-10',
    readTime: '5 min de lectura',
    cover: {
      container: 'ovalado',
      figures: [
        { type: 'peonia', color: 'coral', x: 50, y: 43, rot: 0 },
        { type: 'mini', color: 'rosa', x: 34, y: 62, rot: -18 },
        { type: 'mini', color: 'coral', x: 65, y: 62, rot: 16 },
      ],
    },
    sections: [
      {
        paragraphs: [
          'Elegir el color de una vela es casi como elegir el color de un cojín o de un ramo: cambia por completo la sensación de un espacio. En Maison Dao trabajamos con ocho tonos inspirados en flores, frutas y maderas suaves. Estas son algunas combinaciones que puedes usar como punto de partida en el diseñador.',
        ],
      },
      {
        heading: 'La regla 60-30-10 también sirve en velas',
        paragraphs: [
          'En decoración se habla de 60 % color dominante, 30 % color secundario y 10 % acento. En un arreglo de velas funciona igual: deja que el tono principal ocupe la mayor parte de la composición, acompáñalo con un tono medio y reserva el color más intenso para una figura pequeña.',
          'Por ejemplo, una peonía durazno puede ser el protagonista, una rosa marfil el acompañamiento y una rosa mini mandarina el acento que da vida. Si dudas, empieza por esta fórmula y ajusta hasta que te guste lo que ves en pantalla.',
        ],
      },
      {
        heading: 'Paletas que puedes probar',
        paragraphs: [
          'Cada una de estas combinaciones ya está disponible como punto de partida en el diseñador; solo tienes que elegirla y arrastrar tus figuras.',
        ],
        list: [
          'Cítrica y luminosa: mandarina + durazno + marfil. Ideal para cocinas, desayunadores y espacios con luz natural.',
          'Romántica y suave: coral + rosa + marfil. Perfecta para dormitorios y mesas de noche.',
          'Invernal y serena: marfil + durazno + rosa + malva. Los copos de nieve lucen especialmente bien con esta mezcla.',
          'Cálida y terrosa: latte + moka + marfil. Para livings de madera, libros y fibras naturales.',
        ],
      },
      {
        heading: 'Texturas y alturas: el secreto del volumen',
        paragraphs: [
          'El color no lo es todo. Alternar figuras de distintos tamaños crea profundidad: una peonía grande al centro, dos rosas medianas a los costados y una mini rosa en primer plano. Si usas ositos o copos de nieve, colócalos ligeramente girados para que no se vean rígidos.',
          'Los recipientes también suman. El vaso redondo es versátil y clásico; la fuente ovalada permite composiciones más horizontales, y el vaso cuadrado aporta un marco moderno. Recuerda que la cera ocupa casi todo el recipiente, así que las figuras deben quedar dentro de la superficie de cera.',
        ],
      },
      {
        heading: 'Prueba sin miedo',
        paragraphs: [
          'La ventaja de diseñar en línea es que puedes experimentar: cambia un color, mueve una figura o prueba otro recipiente y mira el resultado al instante. Cuando estés conforme, envía tu diseño por WhatsApp o Mercado Pago. Nosotros seguimos tu patrón al pie de la letra y lo hacemos realidad en nuestro taller.',
        ],
      },
    ],
  },
];

export const articleBySlug = (slug: string): Article | undefined => ARTICLES.find((a) => a.slug === slug);
