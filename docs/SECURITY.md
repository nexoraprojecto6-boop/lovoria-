# Segurança

| Área | Implementação |
|---|---|
| Palavras-passe | bcrypt (custo 12); comparação com hash falso quando o utilizador não existe |
| Sessões | access token JWT curto (HS256, `iss`/`aud`) + refresh token aleatório guardado como SHA-256, **rotativo**, em cookie httpOnly/SameSite=Lax; pedidos de refresh/logout exigem `X-Requested-With` |
| Autorização | papel e estado lidos da BD em cada pedido; tokens de contas bloqueadas deixam de funcionar; `requireAdmin` em todo o `/admin` |
| Isolamento | todas as queries de projeto filtram por `userId`; recurso alheio → 404 |
| Validação | Zod em todas as entradas; erros sem stack trace |
| Rate limiting | global, auth, upload, desbloqueio de código, denúncias; IA por utilizador/hora |
| Cabeçalhos | Helmet; CORS por lista de origens; `x-powered-by` desativado |
| Uploads | magic bytes, limites, nome de ficheiro sanitizado, chave aleatória, temporários apagados |
| Presentes | slug com ~60 bits aleatórios; `noindex`, `no-store`; expiração; código opcional (bcrypt, token de 6 h); despublicar/eliminar |
| Pagamentos | confirmação só por webhook assinado (HMAC, comparação em tempo constante, valor conferido) ou administrador (fornecedor `manual`, registado em `AdminLog`); transições validadas; confirmação idempotente |
| IA | consentimento explícito; só texto; saída validada e sanitizada; nada executado |
| Logs | JSON estruturado; chaves sensíveis descartadas; sem conteúdo de clientes |
| Segredos | só em variáveis de ambiente; `.env` ignorado pelo git; `validate-env` falha com segredos curtos |

Não prometemos que um link seja impossível de descobrir: quem tiver o link pode abri-lo. O plano Exclusivo permite um código adicional.

## Pontos a reforçar antes de produção
Política de CSP no frontend; verificação de email no registo; 2FA para administradores; antivírus/transcodificação de media; backups e rotação de segredos; revisão jurídica dos textos de Termos e Privacidade; testes de carga e de penetração.
