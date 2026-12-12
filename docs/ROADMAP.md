# Roadmap

**Feito (este repositório):** site público, wizard de 6 passos, uploads com validação, motor de experiências com 13 blocos, AI Engine multi-provider com modo local, planos/cupões/pagamentos (manual + contrato de webhook), dashboard, publicação com expiração/código/denúncias, painel admin.

**Próximo**
- Migração inicial Prisma versionada e testes de API contra PostgreSQL real.
- Integração com um gateway de pagamento angolano/regional (via `PaymentProvider`).
- Verificação de email, 2FA para admin, CSP.
- Compressão/miniaturas de imagens e transcodificação de vídeo (fila de tarefas).
- Editor visual de blocos (arrastar para reordenar) e edição manual da experiência.
- Mais modelos e idiomas de interface; estatísticas de abertura por presente.
- Subscrições (modelo `Subscription` já preparado).
