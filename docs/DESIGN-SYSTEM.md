# Design system

**Ideia:** romântico e premium sem ser infantil — papel marfim, rosa suave, um rosa profundo para ação, rubi só em pequenos detalhes, dourado discreto.

## Cores (`tailwind.config.ts`)
| Token | Hex | Uso |
|---|---|---|
| ivory | #FFFBF8 | fundo |
| cream | #FBF4EA | secções alternadas |
| blush / blush-deep | #F8E8ED / #F1D3DD | superfícies suaves |
| rose / rose-soft | #D88AA5 / #EBB9CA | acentos, bordas |
| rose-deep | #B9486E | ação primária, títulos de marca |
| ruby | #C2263F | detalhes, erros |
| gold | #B8935A | detalhes discretos |
| ink / ink-soft | #3A2830 / #6F5660 | texto |

## Tipografia
Títulos **Fraunces** (serifa suave), texto **Figtree**; ambas via `@fontsource-variable` (sem pedidos a serviços externos).

## Componentes
`btn-primary | btn-soft | btn-ghost | btn-danger`, `input`, `card`, `badge`; React: `Logo`, `Toast`, `ConfirmDialog`, `Skeleton`, `EmptyState`, `Field`, `StatusBadge`, `TemplateCard`, `PlanCards`, `ExperienceRenderer`.

## Marca
Logotipo tipográfico «LOVORIA» (Fraunces, espaçamento largo) + símbolo: coração com a aba de um envelope (`apps/web/public/favicon.svg`, componente `LogoMark`). Slogan: *Every Memory Deserves a Story.*

## Movimento e acessibilidade
Microanimações CSS (flutuar, pétalas, revelar ao rolar); `prefers-reduced-motion` desativa-as. Foco visível, alvos ≥ 44 px, `aria-*` em diálogos/progresso, ligação «Saltar para o conteúdo».
