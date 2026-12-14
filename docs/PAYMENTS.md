# Pagamentos por referência, entidade e KWiK

## Fluxo
1. O cliente escolhe o plano → `POST /projects/:id/checkout` cria o pedido (estado **PENDING**, referência interna `LOV-XXXXXXXX`).
2. Paga por **Multicaixa Express** (Entidade `10116`, Referência `950 716 316`) ou por transferência para o **IBAN KWiK** (`AO06 0420 0000 0000 0606 2727 7`). Os valores vêm de `PAYMENT_ENTITY`, `PAYMENT_REFERENCE` e `PAYMENT_IBAN` (`.env`).
3. Envia a fotografia do comprovativo e o **ID da transação** → `POST /payments/:id/proof` (estado **SUBMITTED**). A interface mostra o laser vermelho a varrer a imagem e continua até o administrador decidir.
4. O administrador abre **Admin → Comércio → Comprovativos por verificar**, confere o extrato, escreve o valor recebido e marca que o ID existe. **Confirmar** (estado **CONFIRMED**) gera o link do presente automaticamente e envia-o por email. **Rejeitar** devolve o pedido ao cliente com o motivo (máx. 3 tentativas).

## Porque é difícil de burlar
- **O link não existe antes da confirmação.** `publishProject` exige pagamento CONFIRMED do mesmo plano; o cliente não tem nenhuma rota que confirme pagamentos.
- **Só o administrador confirma** (`ADMIN`), com limite de ritmo, registo de auditoria (`AdminLog`) e dupla verificação: valor digitado igual ao do pedido e confirmação do ID no extrato. Sem comprovativo e ID enviados, o servidor recusa.
- **ID de transação único** (`txId` UNIQUE na base de dados): o mesmo ID nunca confirma dois pedidos, mesmo com pedidos em simultâneo.
- **Comprovativo único**: SHA-256 da imagem UNIQUE; a mesma imagem não é aceite duas vezes. A imagem é validada pelos bytes (JPG/PNG/WebP), não pela extensão.
- **Tentativas limitadas** (3 por pedido) e **limite de envios por hora**; sem novo pedido enquanto há um comprovativo em verificação; o plano não muda com comprovativo pendente.
- **Comprovativos privados**: URL assinada (HMAC) de 10 minutos, sem cache, só para o dono e o administrador.
- **Webhook** (se ativar `PAYMENT_PROVIDER=webhook`): assinatura HMAC-SHA256 sobre o corpo bruto e valor igual ao do pedido.
- Link do presente com identificador aleatório não adivinhável, `noindex`, expiração e código de acesso opcional.

## Configuração
`.env`: `PAYMENT_PROVIDER=manual`, `PAYMENT_ENTITY`, `PAYMENT_REFERENCE`, `PAYMENT_IBAN`, `PAYMENT_BENEFICIARY`, `PAYMENT_PROOF_MAX_MB`, `SMTP_URL` (para enviar o link por email).
Boas práticas: confirme sempre no extrato do banco/Multicaixa antes de carregar em Confirmar, e nunca pelo comprovativo apenas.
