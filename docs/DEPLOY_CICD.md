# CI/CD: GitHub Actions → GHCR → VM Azure (9.3k)

## Luồng

```text
push main → CI (.github/workflows/ci.yml: build, lint, test)
  → pass → Deploy (.github/workflows/deploy.yml)
      job build : build 10 image (matrix) → ghcr.io/anhtuanps123/ecommerce-<tên>:<sha> + :latest
      job deploy: SSH VM → git pull → IMAGE_TAG=<sha> scripts/deploy-vm.sh
                  (pull image → 4 migrate → up -d --no-build → dọn image cũ → ps)
```

- Image: `auth-service`, `product-service`, `order-service`, `realtime-service`, `api-gateway`, `web`, `<4 service Prisma>-migrate` (tiền tố `ghcr.io/anhtuanps123/ecommerce-`).
- Build tất cả mỗi lần, cache layer theo từng image (`type=gha`): image không đổi thì hầu hết là cache hit. Không lọc theo thư mục vì `packages/shared`, lockfile, Dockerfile dùng chung làm việc dò thay đổi dễ sai.
- `infrastructure/docker-compose.ghcr.yml` chỉ gán `image:` cho service app/migrate; compose local không đổi (`docker compose --profile app build ...` vẫn như cũ).
- Web nhúng `NEXT_PUBLIC_API_URL` lúc build → lấy từ Repository variable `PUBLIC_API_URL` (phải trùng `PUBLIC_API_URL` trong `.env` VM — product/order service vẫn đọc biến đó lúc chạy). Đổi domain API = sửa cả hai rồi chạy lại Deploy.
- Chạy tay: tab **Actions → Deploy → Run workflow** (nhánh `main`).

## Việc người dùng tự làm (1 lần)

### 1. SSH key deploy riêng

Trên máy cá nhân:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/markethub_deploy -N ""
ssh-copy-id -i ~/.ssh/markethub_deploy.pub azureuser@52.175.126.50
# hoặc: cat ~/.ssh/markethub_deploy.pub | ssh azureuser@52.175.126.50 'cat >> ~/.ssh/authorized_keys'
ssh -i ~/.ssh/markethub_deploy azureuser@52.175.126.50 'echo ok'
```

### 2. Secrets + Variables trên GitHub

Repo → **Settings → Secrets and variables → Actions**:

| Loại | Tên | Giá trị |
|---|---|---|
| Secret | `VM_HOST` | `52.175.126.50` |
| Secret | `VM_USER` | `azureuser` |
| Secret | `VM_SSH_KEY` | toàn bộ nội dung `~/.ssh/markethub_deploy` (private key, kể cả dòng BEGIN/END) |
| Variable | `PUBLIC_API_URL` | `https://api.markethub.tuandev.me` (URL Gateway trình duyệt gọi) |

`GITHUB_TOKEN` có sẵn, không cần tạo. Workflow đã khai `permissions: packages: write`.

### 3. VM đăng nhập GHCR (repo private → image private)

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic)** → tạo token chỉ tick `read:packages`.
2. Trên VM (một lần, token lưu trong `~/.docker/config.json`):

```bash
echo '<PAT>' | docker login ghcr.io -u anhtuanps123 --password-stdin
```

### 4. Chuẩn bị VM

Hiện container chạy từ worktree `~/markethub-build-08cf1ac` với 2 file `.env`. Chuyển về checkout chính `~/EcommerceMicroservices`:

```bash
cd ~/EcommerceMicroservices
git status                      # phải sạch, nếu không git pull --ff-only sẽ lỗi
git checkout main && git pull --ff-only
# Gộp key VNPay/MoMo… từ ~/markethub-build-08cf1ac/infrastructure/.env vào infrastructure/.env
# (hoặc chạy với EXTRA_ENV_FILE=<đường dẫn file đó>)
```

Tên project compose vẫn là `infrastructure` nên container/volume cũ được thay thế, dữ liệu giữ nguyên.

### 5. Lần đầu

- Push commit chứa các file này lên `main` → CI pass → Deploy tự chạy, hoặc **Actions → Deploy → Run workflow**.
- Hoặc chạy tay trên VM sau khi đã có image trên GHCR: `bash scripts/deploy-vm.sh` (tag `latest`) hoặc `IMAGE_TAG=<sha> bash scripts/deploy-vm.sh`.
- Xem kết quả: tab **Actions** → run **Deploy** → job `build` (10 image) / `deploy` (log SSH, cuối có `docker compose ps`).
- VM đang Stop (deallocated) → job `deploy` lỗi timeout SSH: Start VM trên Azure Portal, chờ SSH được, mở run lỗi → **Re-run failed jobs** (image đã có, chỉ chạy lại deploy).

## Rollback

```bash
IMAGE_TAG=<sha cũ> SKIP_PULL=1 bash scripts/deploy-vm.sh
```

Lưu ý: migration Prisma không tự lùi; `scripts/deploy-vm.sh` xoá image GHCR cũ không còn container dùng, tag cũ vẫn kéo lại được từ GHCR.
