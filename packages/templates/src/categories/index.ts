import type { CategoryDefinition } from '../schemas/template';

export const CATEGORIES: CategoryDefinition[] = [
  { slug: 'love-romance', name: 'Love & Romance', description: 'Para quem ama: aniversários de namoro, pedidos e cartas de amor.', sortOrder: 1,
    items: ['Aniversário de namoro', 'Dia dos Namorados', 'Pedido de namoro', 'Pedido de casamento', 'Carta de amor', 'Surpresa romântica'] },
  { slug: 'birthday-memories', name: 'Birthday Memories', description: 'Aniversários com mensagens, histórias e surpresas.', sortOrder: 2,
    items: ['Aniversário', 'Surpresa de aniversário', 'Mensagem especial', 'História de vida'] },
  { slug: 'our-memories', name: 'Our Memories', description: 'A vossa história em momentos, viagens e linhas do tempo.', sortOrder: 3,
    items: ['Nossa história', 'Momentos especiais', 'Viagens', 'Recordações', 'Linha do tempo'] },
  { slug: 'secret-surprises', name: 'Secret Surprises', description: 'Mensagens escondidas e revelações passo a passo.', sortOrder: 4,
    items: ['Carta secreta', 'Mensagem escondida', 'Surpresa progressiva', 'Revelação final'] },
  { slug: 'special-moments', name: 'Special Moments', description: 'Pedidos, reconciliações, agradecimentos e declarações.', sortOrder: 5,
    items: ['Pedido especial', 'Reconciliação', 'Agradecimento', 'Declaração'] },
  { slug: 'family-friendship', name: 'Family & Friendship', description: 'Homenagens à família e aos amigos.', sortOrder: 6,
    items: ['Homenagens', 'Amizade', 'Família', 'Mensagens de gratidão'] },
  { slug: 'apology', name: 'Pedido de Desculpa', description: 'Palavras sinceras para pedir perdão e recomeçar.', sortOrder: 7,
    items: ['Desculpa sincera', 'Perdoa-me', 'Recomeçar juntos', 'Reconciliação'] },
];
