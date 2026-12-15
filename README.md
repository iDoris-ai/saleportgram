# Saleportgram

销售在一个独立网页上接入自己的 Telegram Bot，填写商品和价格，生成能放到自己网站上的商品页。Saleportgram 托管 Bot。销售用 Telegram 个人账号接单、报价和确认收款。

**当前阶段为产品设计。** 仓库仅包含文档，尚未提供在线开通服务。请勿在仓库、Issue 或聊天里提交真实 Token。

## 从开通到第一笔订单

1. 销售在开通页输入 Bot Token，启动托管，绑定接单账号并试收一单。
2. 填写店铺和商品资料，选择固定价、起步价或询价。预览后发布，也可下载静态商品页部署到自己的网站。
3. 客户从商品页进入 Telegram，确认商品和需求。默认不限库存。需要商量的订单先生成单号，由客服与客户谈妥后再收款。
4. Bot 按订单发送付款通知，按需附发邮件。销售核对实际到账并安排交付。

## 设计文档

- [开通页与托管](docs/TELEGRAM-SALES-BOT.md#独立开通页)
- [商品页生成、下载和定价](docs/TELEGRAM-SALES-BOT.md#商品页的生成与下载)
- [不限库存与客服确认](docs/TELEGRAM-SALES-BOT.md#库存与接单方式)
- [一笔花店订单的完整对话](docs/TELEGRAM-SALES-BOT.md#第一笔订单怎么做)
- [收款、邮件与人工核款](docs/TELEGRAM-SALES-BOT.md#收款码邮件和到账确认)
- [从 Pilothouse 提取的功能](docs/TELEGRAM-SALES-BOT.md#怎样从-pilothouse-提取)
- [交付顺序与验收](docs/TELEGRAM-SALES-BOT.md#交付顺序与验收)
