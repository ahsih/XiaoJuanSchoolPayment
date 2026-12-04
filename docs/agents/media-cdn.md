# Site videos on Tencent COS and a CDN

User decision 2026-12-04: move the site's videos (685 mp4 files, 8.3 GB in `xiaojuanschoolpayment.client/public/assets`) to Tencent COS behind a CDN, because every deploy copied them several times and the server disk ran out (deploys 227 to 229, see `deployment.md`).

## Status

- 2026-12-04: prepared and **switched off**. The server code, the upload tool and the deploy check are in the repository.
- 2026-12-04: bucket `sida-site-media-1484675548` created (广州, 单 AZ, 私有读写); CAM sub-user `sida-media-upload` holds only the custom policy `sida-site-media-upload` (step 8), and its key is in `~/.sida/media-cdn.env` on the user's Mac. All 685 videos of this branch (8.3 GB) were uploaded and `media-cdn.json` written; a second `upload` run found all 685 in the bucket with matching sizes. After rebasing onto main (same day) `upload --prune` added main's one new video, so the manifest lists main's 684 videos; videos added to main later are served by the site itself until the next `upload`. 全球加速 is on for the bucket (step 10): from the user's Mac in the UK the plain Guangzhou endpoint gave about 0.04 MB/s and `--accelerate` about 12 MB/s, so always upload with `--accelerate` from there. `sida-cos-server` (the server's school-media key) has no access to this bucket and must not get it.
- **CDN not activated** (user decision 2026-12-04: 先别开通). The redirect stays off and the site serves its own videos. When the user wants it: CDN must first be 开通 (按量后付费, the user accepts the terms), then setup steps 2–7, then merge `origin/main`, run `upload` again for videos added since, and follow Switch-on.

## How it works

- Pages keep their `/assets/...mp4` paths. Nothing in `src/` changes.
- `tools/media-cdn/media-cdn.mjs upload` stores each video once in a dedicated bucket under a content-addressed key, `videos/<sha256 prefix>.mp4`. A replaced video gets a new key, so the CDN caches for a year (`Cache-Control: public, max-age=31536000, immutable`) and never needs purging. Then it writes `public/assets/media-cdn.json`, which maps each path to its key and size, one video per line.
- The server (`Services/Storage/MediaCdn.cs`, before `UseStaticFiles`) answers GET/HEAD for a path in the manifest with a 302 to `MediaCdn:BaseUrl` + key (`Cache-Control: public, max-age=600`). An empty or non-https base URL, a missing manifest or an unlisted path → the site serves its own file as before.
- The switch is `MediaCdn:BaseUrl` in `appsettings.Production.json` (empty in the repository until switch-on; not a secret). Only while it is set do `upload` and `dockerignore` write the manifest's videos into a generated block of `.dockerignore`, so those videos stay out of the Docker build. A video not uploaded yet is still built and served by the site: forgetting the upload costs disk, never a broken video.
- The videos stay in git for now, so sessions keep adding videos the same way. Removing them from git (and from the server checkout) is a later, separate decision.
- The deploy step stops before building when the `.dockerignore` block exists and a listed video's size differs from the manifest (a video replaced without uploading would otherwise keep showing its old CDN copy).
- A separate bucket, never `sida-media-1484675548`: that private bucket also holds the school-files library (agency price lists), and a CDN with private-bucket access can read any key of its bucket.
- The COS key is read from `SIDA_COS_SECRET_ID` / `SIDA_COS_SECRET_KEY` or `~/.sida/media-cdn.env` and is never printed, committed or sent anywhere else. The server needs no key.

## Commands

```bash
npm --prefix tools/media-cdn ci                         # once per checkout
npm --prefix tools/media-cdn run plan                   # what an upload would send; no key needed
npm --prefix tools/media-cdn run upload                 # add -- --accelerate to upload through global acceleration
npm --prefix tools/media-cdn run check                  # every manifest video on the CDN, with its size
npm --prefix tools/media-cdn run check -- --site        # every redirect on the live site
node tools/media-cdn/media-cdn.mjs dockerignore         # after changing MediaCdn:BaseUrl
```

## Adding or replacing a video (after switch-on)

Put the file under `public/assets/` as before, run `npm --prefix tools/media-cdn run upload`, and commit the video, `media-cdn.json` and `.dockerignore` together. All other video rules (official sources, mosaics, subtitles) are unchanged.

## Switch-on (agent, after the user's setup)

1. Fill `bucket` and `cdnBaseUrl` in `tools/media-cdn/config.json`.
2. `upload` (from abroad, with `--accelerate` if the user enabled it), then `check`: all 685 must be OK. Also confirm hotlink protection: a HEAD with a foreign `Referer` gets 403, one without a Referer gets 200.
3. Set `MediaCdn.BaseUrl` in `appsettings.Production.json`, run `dockerignore`, and commit settings, `config.json`, manifest and `.dockerignore` together; deploy.
4. After the deploy: `check -- --site` (all 302), play a video on a few school pages on desktop and phone, and confirm in the deploy log that the build context fell from about 9.25 GB to about 1 GB.

Rollback: empty `MediaCdn.BaseUrl`, run `dockerignore`, commit and deploy; the videos are still in git, so the site serves them itself again.

## Tencent Cloud setup (for the user, in the console)

1. **对象存储 COS → 创建存储桶**：名称 `sida-site-media`（系统自动加 `-1484675548`），地域 **广州**，访问权限 **私有读写**，数据冗余选 **单 AZ**（控制台默认多 AZ，存储更贵且开启后无法关闭），其余默认。（2026-12-04 已建）
2. **内容分发网络 CDN → 域名管理 → 添加域名**：加速域名 `media.sidaqihang.com`，加速区域 **中国境内**，源站类型 **COS 源**，选上面的存储桶，打开 **私有存储桶访问**（按提示授权）。如提示验证域名归属，按提示加一条 TXT 记录。
3. **域名解析**（sidaqihang.com 所在的 DNS，如 DNSPod）：添加 CNAME，主机记录 `media`，记录值填 CDN 给出的 CNAME 地址。
4. **CDN → 该域名 → HTTPS 配置**：申请免费证书并开启 HTTPS，开启 HTTP 跳转 HTTPS。
5. **访问控制 → 防盗链（Referer）**：白名单 `sidaqihang.com`、`*.sidaqihang.com`、`servicewechat.com`，勾选 **包含空 Referer**。
6. **缓存配置**：`.mp4` 缓存 365 天。
7. **费用**：设置 CDN 流量告警（例如单日超过 20 GB 提醒）。用量封顶可不开；开的话设宽一些，因为封顶后视频会停播，直到手动恢复。
8. **上传密钥**：访问管理 CAM → 新建子用户（编程访问），只授予下面这条自定义策略，不要给 `QcloudCOSDataFullControl`（它能读写所有存储桶，包括放学校资料的那个）：

```json
{
  "version": "2.0",
  "statement": [{
    "effect": "allow",
    "action": [
      "name/cos:HeadObject", "name/cos:PutObject",
      "name/cos:InitiateMultipartUpload", "name/cos:UploadPart", "name/cos:CompleteMultipartUpload",
      "name/cos:AbortMultipartUpload", "name/cos:ListMultipartUploads", "name/cos:ListParts"
    ],
    "resource": [
      "qcs::cos:ap-guangzhou:uid/1484675548:sida-site-media-1484675548/*",
      "qcs::cos:ap-guangzhou:uid/1484675548:sida-site-media-1484675548/"
    ]
  }]
}
```

9. **密钥只存在这台 Mac 上**，不要发到聊天里，也不要放进代码。运行下面这行会打开一个空文件，填两行后保存：

```bash
mkdir -p ~/.sida && touch ~/.sida/media-cdn.env && chmod 600 ~/.sida/media-cdn.env && open -e ~/.sida/media-cdn.env
```

```text
SIDA_COS_SECRET_ID=这里填 SecretId
SIDA_COS_SECRET_KEY=这里填 SecretKey
```

10. 可选：从国外上传慢的话，在存储桶 → 域名与传输管理 → 打开 **全球加速**（按上传流量另计费，以腾讯云价格为准），上传时用 `--accelerate`。
