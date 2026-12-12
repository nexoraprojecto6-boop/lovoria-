# Armazenamento

Interface `StorageAdapter` (`putFile`, `putBuffer`, `size`, `read` com intervalo, `delete`, `exists`).

- **Local** (`STORAGE_DRIVER=local`): `STORAGE_LOCAL_DIR`. Chaves validadas (sem `..`, sem caminhos absolutos).
- **S3/R2** (`STORAGE_DRIVER=s3`): `@aws-sdk/client-s3`; para R2 defina `S3_ENDPOINT=https://<conta>.r2.cloudflarestorage.com`, `S3_REGION=auto`. **Bucket privado.** Esta implementação não foi testada contra um bucket real neste repositório.

Chave: `projects/<projectId>/<uuid>.<ext>` (a extensão vem do tipo detetado, nunca do nome enviado).

## Uploads
1. `multer` grava em disco temporário (limite por ficheiro e máx. 10 por pedido).
2. Lê-se o cabeçalho e deteta-se o tipo real por *magic bytes* (JPEG, PNG, WebP, GIF, MP4/MOV, WebM, MP3, M4A, OGG, WAV). SVG, HTML e executáveis são rejeitados.
3. Limites por tipo (`UPLOAD_MAX_*_MB`, editáveis no admin) e por plano (fotos/vídeos/áudios).
4. Copia-se para o storage, grava-se a linha em `ProjectMedia` e apaga-se o temporário.

Entrega: `GET /media/:id?e&sc&s` com assinatura HMAC (`o` = dono, 1 h; `g` = visitante de presente ativo, 6 h), `Content-Type` do tipo detetado, `nosniff`, suporte a `Range` (vídeo/áudio).

Limitação conhecida: a cópia ao duplicar um projeto passa pela memória do servidor (adequado ao MVP; para ficheiros muito grandes use `copyObject` do S3).
