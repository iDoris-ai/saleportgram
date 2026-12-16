# Saleportgram 服务端运行手册

试用地址为 [bots.idoris.ai](https://bots.idoris.ai/)。平台运行在 Cloudflare，日常无需保持开发机、终端或浏览器在线。

| 部分 | 运行位置 | 作用 |
|---|---|---|
| 管理页 | Worker 静态资源 `public/` | 开通、绑定、编辑、预览、下载、暂停 |
| 业务服务 | Worker `saleportgram` | 同源管理 API、商品页、Telegram 和邮件回调 |
| 数据 | D1 `saleportgram`，绑定 `DB` | 店铺、订单、发布版本、会话、消息映射、任务 |
| 定时维护 | Worker Cron，每五分钟 | 处理待投递邮件和待执行事件，清理过期会话与七天前的事件 |
| 邮件 | 可选的 Resend | 验证码、纯文字提醒、回信及投递回执 |

## 本地运行与测试

请用 Node.js 24。先在项目根目录安装依赖、创建仅供本地的托管密钥并应用本地迁移。已有密钥时沿用原值。

```sh
npm ci
umask 077
test -f .dev.vars || printf 'MASTER_KEY=%s\n' "$(openssl rand -hex 32)" > .dev.vars
npm run db:local
npm run dev
```

打开 [本地网页](http://localhost:18941/)。另开终端执行测试。

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run test:languages
npm run test:storefront
npm run check
```

- 单元和流程测试使用内存 SQLite、模拟 Telegram 和邮件接口。不会向真实客户发送消息。
- 浏览器测试检查桌面和手机界面、定价分支、下载包和本地静态图片。加 `DOC_SHOTS=1` 更新 README 截图。
- 店铺测试仅访问本地 Wrangler。它在本地 D1 创建临时店铺，用一次性登录链接运行发布、改价和下架测试，最后移除测试数据。
- 本地 HTTP 适合演示和测试。连接真实 Bot 时使用已部署的 HTTPS 地址。开发环境请另建测试 Bot，避免将线上回调改到开发环境。

## 部署

仓库内 `wrangler.jsonc` 指向当前试用环境。**已有环境不要重复生成 MASTER_KEY。** 丢失旧密钥会让已保存的 Token 和未处理的加密任务无法解密。备份只保存在运营方受控的密钥存储中。

```sh
npx wrangler whoami
npm test
npm run check
npm run db:remote
npm run deploy -- --var "BUILD_SHA:$(git rev-parse HEAD)"
```

全新环境先使用独立的 Worker 名称，将 `routes` 改成自己的域名或移除。多域名部署请在 `src/admin.js` 的 `hosts` 里只保留同一服务的受控 HTTPS 域名。按需修改 `src/index.js` 的目录首页主机名和 `src/page.js` 的安全说明域名。然后运行 `npx wrangler d1 create <新库名>`，替换配置中的库名和 ID，保留绑定名 `DB`。首次部署后用 `npx wrangler secret put MASTER_KEY` 从安全输入设置独立随机密钥，至少 32 字符。保留独立备份。密钥生效前不要开放真实接入。

```sh
curl -fsS https://bots.idoris.ai/healthz
HUB_URL=https://bots.idoris.ai npm run test:languages
BASE_URL=https://bots.idoris.ai/saleportgram npm run test:browser
npx wrangler deployments list
```

健康检查包含 `"ok":true` 和部署时传入的 Git 修订号，表示数据库可查询且已加载密钥。它不检查外部 Bot 和邮件凭证。验收真实链路时，用专用 Bot 和两个 Telegram 账号，先绑定销售，再用另一个账号从商品页下测试单。测试图片标明仅供演示，不要求真实转账。测试订单与正式店铺分开。

## Telegram 托管

销售只在开通页提交自己的 Token。平台确认 Bot 身份和原有回调地址，在数据库按店铺加密保存 Token，单独生成每个 Bot 的 Webhook 密钥。绑定链接十分钟内有效，开通会话三十分钟，管理登录链接五分钟且只能兑换一次。日常管理会话有效期一天。

- 绑定前刷新或关页，可用同一个 Token 恢复未完成的开通。已绑定的销售使用 `/manage`。如果 BotFather 撤销了原 Token，可从管理会话更换同一 Bot 的 Token，或在开通页用新 Token 恢复并由原接单账号发送 `/manage`。解除托管会下架商品并删除在线密钥，保留订单和接单人绑定。恢复后需重新发布和恢复接单。
- 新店不要使用已被其他服务管理的 Bot。系统检测已有 Webhook 时会拒绝覆盖。旧服务如果采用长轮询，需先停止它。
- `暂停接单` 只停止新订单。下架商品后，下载到外站的文件仍可见，客户进入 Bot 时会看到暂停提示。已有订单通过 `/orders` 处理。
- 当前 Webhook 使用首次开通的域名。变更域名前应保留旧地址，并安排逐店重新登记回调。不要提前关闭旧地址。

## 邮件服务

默认可只跑 Telegram。平台运营者按 [Resend 域名验证](https://resend.com/docs/dashboard/domains/introduction) 完成发信域名验证后，配置以下 Worker 密钥。不要在命令参数、前端、截图或仓库里放实际值。

```sh
npx wrangler secret put MAIL_FROM
npx wrangler secret put RESEND_API_KEY
```

`MAIL_FROM` 使用已验证域名的发件地址。客户在 **待客服确认**、**待客户确认** 或 **待发付款通知** 阶段点击 **也发到邮箱**，验证成功后可收到纯文字订单提醒。邮件不带收款码、支付链接、账户或商家自填内容。若固定价商品启用了自动提醒，首单会直接发往 Telegram，后续订单可使用此前已验证的邮箱。销售需要等待首次邮箱验证时，先关闭自动提醒。

如需回信，按 [Resend 收信说明](https://resend.com/docs/dashboard/receiving/introduction) 设置专用收信子域和 MX。配置回调到 `https://bots.idoris.ai/mailhook`，订阅 `email.received`、`email.delivered`、`email.bounced`、`email.complained`、`email.failed`。API 密钥还需能读取收信正文。

```sh
npx wrangler secret put REPLY_DOMAIN
npx wrangler secret put RESEND_WEBHOOK_SECRET
```

`REPLY_DOMAIN` 是收信域名，不含 @。Webhook 密钥用于校验回调签名。销售通过 Telegram 回复。邮件来源不作为身份凭证。收信附件只提示运营人员到 Resend 后台检查。回信和付款截图都不能确认到账。

## 旧版升级检查

检查在途订单的 `snapshot.payee` 和已发布商品的 `live.payee`。旧数据缺少收款方时禁用查码，在 `/orders` 内让商家点“缺少收款方，暂停核查”。买家也可在已收到付款通知的订单点暂停。重新发布商品仅影响新单。切勿直接篡改历史订单或要求买家再次付款。买家在待核款时发现误报可暂停本单，双方核实到账后商家可重新点“已到账”，核实流水、二次确认并交付。确认不再履约且解决款项问题后才可关闭，原确认按钮不可复用。

## 值班与恢复

| 现象 | 处理方式 |
|---|---|
| 某笔消息无回复 | 用 `/orders` 找回最新卡片。查 `events` 中的 `inspect` 数量，先核对实际发送结果，不批量重放 |
| 邮件为 `queued` 或 `submitted` | 分别代表待处理和已提交服务商。确认投递要看 `delivered` 或邮件后台 |
| 邮件结果为 `unknown` | 服务端使用固定请求键尝试最多三次。结果不明时先查服务商后台，再决定是否补发 |
| 客户称已付 | 核查收款方实际流水、币种、金额和订单备注。点 **已到账** 后五分钟内再次确认 |
| 改价后商品页仍显示旧价 | 托管页先核对是否点过发布。自有网站需替换下载文件并刷新站点缓存 |
| 新版本异常 | 先查看 `npx wrangler deployments list`，核对旧版本兼容当前数据库后执行 `npx wrangler rollback <版本号>`。Worker 回滚不回退数据库 |

只查聚合状态，避免在终端导出客户信息或加密凭证。

```sh
npx wrangler d1 execute DB --remote --command "SELECT state,COUNT(*) FROM events GROUP BY state"
npx wrangler d1 execute DB --remote --command "SELECT state,COUNT(*) FROM mailjobs GROUP BY state"
```

当前试用版没有外部账号服务入账、银行自动对账、退款接口、批量删除客户数据或自动迁移接单人。订单和消息关联会持续保存，运营方需按业务留存政策处理数据请求。数据库和密钥均应限制访问。
