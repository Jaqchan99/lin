# Fly.io 部署

## 一次性准备

先在本机登录 Fly CLI：

```powershell
flyctl auth login
```

确认 Supabase 最新 migration 已应用，尤其是 `site_profile`：

```powershell
supabase db push --linked
```

在项目目录创建 Fly app：

```powershell
flyctl apps create lin-cocktail-archive
```

配置 Supabase 环境变量，不要提交到 Git：

```powershell
flyctl secrets set `
  NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" `
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="YOUR_SUPABASE_PUBLISHABLE_KEY"
```

没有生图模型时不需要配置模型变量，公开网站和 Studio CRUD 仍然可以运行。

## 部署

```powershell
flyctl deploy
flyctl open
```

默认公开地址：

```text
https://lin-cocktail-archive.fly.dev
```

## 验收

1. 访问 `/`、`/collection`。
2. 访问 `/login`，使用 LIN 的 Supabase Auth 账号登录。
3. 确认 `/studio` 能看到六杯 seed 作品。
4. 在 `/studio/profile` 编辑主页资料。
5. 新建 draft、上传原图、编辑配方、发布，并打开公开详情页。
