# Armazenamento

A API usa uma abstração (`StorageAdapter`). Escolha com `STORAGE_DRIVER`:

- `local` (desenvolvimento): ficheiros em `STORAGE_LOCAL_DIR` (por omissão `./storage-data`). Não usar em produção com várias instâncias.
- `s3` (produção): Cloudflare R2 ou qualquer armazenamento compatível com S3. Configure `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.

O bucket deve ser **privado**. Os ficheiros são entregues pela API por URLs assinadas e de curta duração. Ver `docs/STORAGE.md`.
