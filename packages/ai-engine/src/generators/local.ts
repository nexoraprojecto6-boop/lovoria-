import type { AITask, Language } from '@lovoria/shared';
import type { AIContext } from '../context';
import type { AISuggestion } from '../validators/schemas';
import type { Experience } from '@lovoria/shared';

/**
 * Geradores LOCAIS (sem IA externa). Determinísticos e honestos: não inventam memórias;
 * onde faltam dados deixam convites entre parênteses retos para o cliente preencher.
 */

const PHRASES: Record<Language, Record<string, string[]>> = {
  pt: {
    romantic: ['Contigo, até os dias simples ficam especiais.', 'Gosto de ti mais do que as palavras conseguem dizer.', 'Escolho-te hoje e todos os dias.', 'Tu és a minha parte favorita de qualquer dia.', 'Obrigado por fazeres da vida um lugar mais bonito.', 'Ao teu lado, tudo faz sentido.'],
    tender: ['Cuidar de ti é um dos meus maiores gostos.', 'Com a tua companhia, o mundo fica mais leve.', 'Obrigado por estares sempre aqui.', 'Guardo cada momento contigo com carinho.', 'Tu fazes-me sentir em casa.', 'Que bom ter-te na minha vida.'],
    funny: ['Prometo continuar a rir das mesmas piadas contigo.', 'Aguentaste-me até aqui — és oficialmente um herói.', 'Contigo, até esperar na fila é divertido.', 'Obrigado por não desistires de mim (nem das minhas piadas).', 'Parabéns por me teres como parte da tua vida!', 'Somos um bom par: eu falo, tu ris.'],
    formal: ['Expresso a minha sincera gratidão por tudo o que representa para mim.', 'É uma honra partilhar esta ocasião consigo.', 'Agradeço o apoio e a confiança de sempre.', 'Votos de felicidade e de muitas conquistas.', 'O meu profundo reconhecimento.', 'Com estima e consideração.'],
    nostalgic: ['Há memórias que nunca perdem a cor.', 'Cada recordação é um pedaço de nós.', 'O tempo passa, mas o que vivemos fica.', 'Voltaria a viver cada dia contigo.', 'Foi uma boa viagem até aqui.', 'Há lugares e momentos que nos pertencem para sempre.'],
  },
  en: {
    romantic: ['With you, even ordinary days feel special.', 'I like you more than words can say.', 'I choose you today and every day.', 'You are my favourite part of any day.', 'Thank you for making life more beautiful.', 'Beside you, everything makes sense.'],
    tender: ['Caring for you is one of my greatest joys.', 'With you around, the world feels lighter.', 'Thank you for always being here.', 'I treasure every moment with you.', 'You make me feel at home.', 'I am so glad you are in my life.'],
    funny: ['I promise to keep laughing at the same jokes with you.', 'You put up with me this far — officially a hero.', 'With you, even waiting in line is fun.', 'Thanks for never giving up on me (or my jokes).', 'Congratulations on having me in your life!', 'We make a good pair: I talk, you laugh.'],
    formal: ['I wish to express my sincere gratitude for all you mean to me.', 'It is an honour to share this occasion with you.', 'Thank you for your constant support and trust.', 'Wishing you happiness and many achievements.', 'With deep appreciation.', 'With esteem and regard.'],
    nostalgic: ['Some memories never lose their colour.', 'Every memory is a piece of us.', 'Time passes, but what we lived stays.', 'I would live every day with you again.', 'It has been a good journey so far.', 'Some places and moments belong to us forever.'],
  },
  es: {
    romantic: ['Contigo, hasta los días simples son especiales.', 'Te quiero más de lo que las palabras pueden decir.', 'Te elijo hoy y todos los días.', 'Eres mi parte favorita de cualquier día.'],
    tender: ['Cuidarte es una de mis mayores alegrías.', 'Gracias por estar siempre aquí.', 'Guardo cada momento contigo con cariño.', 'Qué bueno tenerte en mi vida.'],
    funny: ['Prometo seguir riéndome de los mismos chistes contigo.', 'Me aguantaste hasta aquí: eres un héroe.', 'Contigo, hasta esperar en la fila es divertido.', 'Gracias por no rendirte conmigo.'],
    formal: ['Expreso mi sincero agradecimiento por todo lo que significas.', 'Es un honor compartir esta ocasión contigo.', 'Gracias por tu apoyo constante.', 'Con aprecio y consideración.'],
    nostalgic: ['Hay recuerdos que nunca pierden el color.', 'Cada recuerdo es un pedazo de nosotros.', 'El tiempo pasa, pero lo vivido se queda.', 'Volvería a vivir cada día contigo.'],
  },
  fr: {
    romantic: ['Avec toi, même les jours simples sont spéciaux.', 'Je t’aime plus que les mots ne peuvent le dire.', 'Je te choisis aujourd’hui et chaque jour.', 'Tu es ma partie préférée de chaque journée.'],
    tender: ['Prendre soin de toi est l’une de mes plus grandes joies.', 'Merci d’être toujours là.', 'Je garde chaque moment avec toi précieusement.', 'Je suis si heureux de t’avoir dans ma vie.'],
    funny: ['Je promets de rire encore des mêmes blagues avec toi.', 'Tu m’as supporté jusqu’ici : tu es un héros.', 'Avec toi, même faire la queue est amusant.', 'Merci de ne pas avoir abandonné.'],
    formal: ['Je tiens à exprimer ma sincère gratitude.', 'C’est un honneur de partager cette occasion avec vous.', 'Merci pour votre soutien constant.', 'Avec estime et considération.'],
    nostalgic: ['Certains souvenirs ne perdent jamais leurs couleurs.', 'Chaque souvenir est un morceau de nous.', 'Le temps passe, mais ce que nous avons vécu reste.', 'Je revivrais chaque jour avec toi.'],
  },
};

const TITLES: Record<Language, ((c: AIContext) => string)[]> = {
  pt: [(c) => `Para ${c.receiverName}, com carinho`, (c) => `${c.occasion}: ${c.giverName} & ${c.receiverName}`, (c) => `Uma surpresa para ${c.receiverName}`, (c) => `${c.receiverName}, isto é para ti`, (c) => `O nosso presente de ${c.occasion.toLowerCase()}`],
  en: [(c) => `For ${c.receiverName}, with love`, (c) => `${c.occasion}: ${c.giverName} & ${c.receiverName}`, (c) => `A surprise for ${c.receiverName}`, (c) => `${c.receiverName}, this is for you`, (c) => `Our ${c.occasion.toLowerCase()} gift`],
  es: [(c) => `Para ${c.receiverName}, con cariño`, (c) => `${c.occasion}: ${c.giverName} y ${c.receiverName}`, (c) => `Una sorpresa para ${c.receiverName}`, (c) => `${c.receiverName}, esto es para ti`],
  fr: [(c) => `Pour ${c.receiverName}, avec tendresse`, (c) => `${c.occasion} : ${c.giverName} et ${c.receiverName}`, (c) => `Une surprise pour ${c.receiverName}`, (c) => `${c.receiverName}, c’est pour toi`],
};

const CAPTIONS: Record<Language, string[]> = {
  pt: ['Um momento que guardo com carinho', 'Dias que fazem sorrir', 'Só nós sabemos esta história', 'Um dos meus favoritos', 'Memórias que ficam'],
  en: ['A moment I treasure', 'Days that make us smile', 'Only we know this story', 'One of my favourites', 'Memories that stay'],
  es: ['Un momento que guardo con cariño', 'Días que hacen sonreír', 'Solo nosotros sabemos esta historia', 'Uno de mis favoritos'],
  fr: ['Un moment que je garde précieusement', 'Des jours qui font sourire', 'Seuls nous connaissons cette histoire', 'L’un de mes préférés'],
};

const LETTER: Record<Language, (c: AIContext, long: boolean) => string> = {
  pt: (c, long) => `${c.receiverName},\n\nHoje é ${c.occasion.toLowerCase()} e quis parar um momento para te dizer o que sinto.\n\n[Escreva aqui uma memória que só vocês conhecem]\n${long ? '\n[Diga o que mais admira nesta pessoa]\n\n[Partilhe um desejo para o futuro]\n' : ''}\nObrigado por fazeres parte da minha vida.\n\n${c.giverName}`,
  en: (c, long) => `${c.receiverName},\n\nToday is ${c.occasion.toLowerCase()} and I wanted to pause and tell you how I feel.\n\n[Write a memory only the two of you know]\n${long ? '\n[Say what you admire most about them]\n\n[Share a wish for the future]\n' : ''}\nThank you for being part of my life.\n\n${c.giverName}`,
  es: (c, long) => `${c.receiverName},\n\nHoy es ${c.occasion.toLowerCase()} y quise detenerme para decirte lo que siento.\n\n[Escribe aquí un recuerdo que solo ustedes conocen]\n${long ? '\n[Di qué es lo que más admiras]\n\n[Comparte un deseo para el futuro]\n' : ''}\nGracias por ser parte de mi vida.\n\n${c.giverName}`,
  fr: (c, long) => `${c.receiverName},\n\nAujourd’hui, c’est ${c.occasion.toLowerCase()} et je voulais m’arrêter un instant pour te dire ce que je ressens.\n\n[Écrivez ici un souvenir que vous seuls connaissez]\n${long ? '\n[Dites ce que vous admirez le plus]\n\n[Partagez un souhait pour l’avenir]\n' : ''}\nMerci de faire partie de ma vie.\n\n${c.giverName}`,
};

export function normalizeMessage(text: string): string {
  let t = text.replace(/[ \t]+/g, ' ').replace(/ ?([,.;!?])/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
  if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t && !/[.!?…”"]$/.test(t)) t += '.';
  return t;
}

export function localTextSuggestions(task: Exclude<AITask, 'suggest_experience'>, ctx: AIContext, tone: string, text?: string): string[] {
  const lang = ctx.language;
  switch (task) {
    case 'suggest_romantic_phrases': {
      const set = PHRASES[lang] ?? PHRASES.pt;
      return (set[tone] ?? set.romantic ?? []).slice(0, 6);
    }
    case 'suggest_titles': return (TITLES[lang] ?? TITLES.pt).map((f) => f(ctx));
    case 'suggest_captions': return CAPTIONS[lang] ?? CAPTIONS.pt;
    case 'write_letter': return [LETTER[lang](ctx, false), LETTER[lang](ctx, true)];
    case 'improve_message':
    case 'rewrite_message':
    case 'expand_message':
    case 'shorten_message': return text ? [normalizeMessage(text)] : [];
  }
}

/** Constrói um resumo AISuggestion a partir da experiência composta localmente. */
export function localSuggestionFrom(exp: Experience): AISuggestion {
  return {
    title: exp.title, theme: exp.theme, palette: exp.palette,
    sections: exp.blocks.map((b) => ({ kind: b.type })),
    decorations: exp.decorations, frames: [exp.frameStyle], messages: [], animations: [exp.animation],
    interactiveElements: [], revelations: [],
  };
}
