# Saleportgram

在网页上开店，在 Telegram 里接单。销售提供自己的 Bot 和商品资料，Saleportgram 负责托管运行、生成商品页和传递订单消息。钱由商家直接收取，销售查到账后确认。

**[免 Token 试用](https://bots.idoris.ai/saleportgram#demo)**　·　[连接自己的 Bot](https://bots.idoris.ai/saleportgram)　·　[服务端部署与维护](docs/OPERATIONS.md)　·　[产品设计](docs/TELEGRAM-SALES-BOT.md)

[iDoris Bots 目录](https://bots.idoris.ai/)目前有一款产品开放试用。默认中文，可选 English、ไทย、Français、Español 和 Deutsch。商品页可切换语言，下载包采用当前选择。商家文案保留原文。买家下单和付款提示沿用商品页语言，Telegram 商家指令和部分异常提示仍为中文。

![iDoris Bots 目录](docs/images/bots.png)

![Saleportgram 开通页，左侧输入 Bot Token，右侧演示从商品展示到核款的三步对话](docs/images/connect.png)

## 先用花店示例试一单

打开[演示店铺](https://bots.idoris.ai/saleportgram#demo)，把花束的价格改成 158，点 **模拟下单**。选 **下单后与客服确认**，客户先拿到订单号。切换成 **直接下单**，客户可以直接确认总额。试试上传主图，再点 **下载 ZIP**，解压后打开 `index.html`。

演示只在当前页面暂存编辑内容。下载时，平台根据所填资料生成静态文件。演示不会开通 Bot、公开发布商品、产生实际订单或发出收款请求。

![商品编辑器与实时预览，示例商品为小满花店的夏日橙光花束](docs/images/editor.png)

## 连接自己的 Telegram Bot

<img align="right" src="docs/images/mobile.png" alt="手机端开通页和订单预览" width="210">

1. 在 Telegram 打开官方 [@BotFather](https://t.me/BotFather)，发送 `/newbot`，按提示创建 Bot。
2. 将 Bot Token 粘贴到[开通页](https://bots.idoris.ai/saleportgram)，点 **启动托管**。只用未被其他服务接管的 Bot。如有旧轮询进程，先停掉它。
3. 用接收订单的个人账号打开绑定链接，点 **开始**。核对 Telegram 与网页显示的六位数字，一致后发送测试单。
4. 在私聊点击 **已收到，完成绑定**，回到原网页填写商品资料。关闭网页后 Bot 继续运行。
5. 点 **发布商品**。将商品链接发给另一位测试用户。接单人自己打开 Bot 看到的是管理菜单。

**保管好 Token。** 不要将它发给客服、放入商品说明或提交到仓库。已开通的销售在 Bot 私聊发送 `/manage`，用五分钟内有效的一次性链接返回管理页。

<br clear="right">

## 商品页可以放在自己的网站上

![客户在商品页看到价格、交付与售后说明，可提交需求或联系店铺](docs/images/product.png)

一件商品对应一个公开页面。**复制链接** 分享平台托管页，或用 **下载 ZIP** 将商品页放到自己的域名下。把压缩包内容上传到同一目录，保留 `index.html`、`style.css` 和图片的相对位置。无需在自己的网站上运行 Bot 服务。

托管页跟随发布更新。自有网站需要重新下载并替换旧文件。客户通过旧版页面进入 Bot 时，Bot 会重新展示当前商品条件。下载包不含 Bot Token、收款码或后台入口。

| 卖什么 | 定价和接单方式 | 客户确认什么 |
|---|---|---|
| 门店自取的标准花束 | 固定价，直接下单 | 数量和应付总额 |
| 需要约时间的花束 | 固定价，下单后与客服确认 | 客服回复的取花时间和总额 |
| 定制花艺 | 起步价或询价 | 商家按需求给出的最终报价 |
| 数字商品与数字服务 | 仅咨询 | 当前版本不提供数字商品支付，参见 [Telegram Stars 规则](https://core.telegram.org/bots/payments-stars) |

**默认库存无限。** 下单不扣库存。需要限制供应时，下架单件商品、暂停接单，或先让客户提交需求，等客服确认后再收款。

## 销售怎样处理一笔订单

```mermaid
flowchart TD
    A[客户打开商品页] --> B[在 Telegram 确认提交]
    B --> C{需要客服确认吗}
    C -->|需要| D[销售在原单回复交付条件与报价]
    D --> E{客户接受吗}
    E -->|继续商量| D
    E -->|接受| F[发送付款通知]
    C -->|固定价直接下单| F
    F --> P{客户在原 Bot 查码并核对支付应用}
    P -->|不符| S[暂停付款并独立核实]
    P -->|一致| G[客户付款并报告已付款]
    G --> H[销售核对商家账户实际流水]
    H -->|已到账| I[二次确认收款]
    H -->|尚未查到| J[继续核对]
    J --> H
    I --> K[交付后标记完成]
```

以周六自取花束为例，销售在订单卡片点 **发报价**，输入 `180 周六下午三点到店自取`。客户点 **接受报价** 后，销售点 **上传收款码**，发送收款码照片，图片说明填 `微信`。检查预览里的金额、收款方和渠道，再点 **确认发送**。

对于固定价直接下单的商品，销售可用 `/start` 选商品，上传通用收款码，检查试发图片后开启自动提醒。换价或重新发布会关闭自动提醒。客户上传的截图只用于辅助核查。

| 私聊命令 | 用途 |
|---|---|
| `/start` | 客户看商品，销售设置自动提醒 |
| `/orders` | 找回订单卡片，按单回复、查款或交付 |
| `/manage` | 销售打开管理网页 |
| `/cancel` | 离开当前输入步骤。取消订单需在订单卡片上单独操作 |
| `/forget` | 取消后续订单使用当前已验证邮箱的授权 |

## 试用版本的范围

一个 Bot 绑定一个销售个人账号，可发布多件商品。首版由销售核实全额收款，暂不处理自动退款、多人分单或有限库存。每种独立定价的规格可单独发布为商品。

邮件由平台统一配置。管理页显示 **仅 Telegram 通知** 时，付款通知只发到 Telegram。配置 Resend 后，客户可在付款通知发出前验证邮箱。启用收信后，客户回信的文字会转给销售，附件需由运营人员在邮件后台查看。详见[邮件配置与故障处理](docs/OPERATIONS.md#邮件服务)。

## 付款前双方核对

商家填写付款应用显示的收款人。买家通过已知渠道核实店铺，在原 Telegram 私聊发送 `/orders`，选择当前订单，点 **核对收款方并查看码**。在支付应用核对收款人、币种和总额。**任何一项不符都不要付款**，请点 **收款信息不符，暂停付款**。免 Token 演示可体验这个步骤。

邮件只发验证和提醒。不要扫描邮件中的二维码或跟随付款链接。已扣款时保留凭据，立即联系支付机构，切勿再付。平台未核验商家资质，不保管资金或保证退款。详见[买家付款指南](https://bots.idoris.ai/trust#buyer)和[体验评估](docs/EXPERIENCE.md)。

## 开源与托管

代码使用 [Apache-2.0](LICENSE)。可按[运行手册](docs/OPERATIONS.md)自托管，iDoris 提供持续运行和维护。商家可暂停接单、更换 Token，处理完未结订单后解除托管。发现异常请立即在 BotFather 撤销 Token。

[安全说明](https://bots.idoris.ai/trust#proof)展示部署时声明的 Git 版本。可对照 [Token 加密](src/core.js)、[解除托管](src/admin.js)、[邮件正文](src/email.js)和[订单测试](test/flows.test.js)。托管程序运行时能解密 Token，开源不能单独证明线上实例的行为。

## 本地开发

使用 Node.js 24 和 npm。仓库包含 Worker、静态界面、D1 迁移与测试。

```sh
npm ci
umask 077
test -f .dev.vars || printf 'MASTER_KEY=%s\n' "$(openssl rand -hex 32)" > .dev.vars
npm run db:local
npm test
npm run dev
```

打开 [本地演示](http://localhost:18941/saleportgram#demo)。真实 Telegram Webhook 需要外网可访问的 HTTPS 地址。[运行手册](docs/OPERATIONS.md)包含密钥、数据库、上线验证、浏览器测试和回滚步骤。
