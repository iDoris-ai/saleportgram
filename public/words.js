export const languages = {
  zh: "中文",
  en: "English",
  th: "ไทย",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
};
export const normalize = (value) =>
  typeof value === "string" && Object.hasOwn(languages, value) ? value : "zh";
const entries = new Map();
export function translate(lang, value) {
  const i = Object.keys(languages).indexOf(normalize(lang));
  const key = value.trim().replace(/\s+/g, " ");
  const row = entries.get(key);
  return row ? value.replace(value.trim(), row[i]) : value;
}
function add(lines) {
  for (const line of lines.trim().split("\n")) {
    const parts = line.split("|");
    if (parts.length !== 6 || parts.some((v) => !v))
      throw Error("Translation row: " + parts[0]);
    entries.set(parts[0], parts);
  }
}
add(`
iDoris Bots · 工作机器人|iDoris Bots for work|iDoris Bots สำหรับงาน|iDoris Bots pour le travail|iDoris Bots para el trabajo|iDoris Bots für die Arbeit
让机器人接手日常工作|Bots for everyday work|ให้บอตช่วยงานประจำวัน|Des bots pour le quotidien|Bots para el día a día|Bots für den Alltag
从一笔订单开始。把重复的工作交给机器人，关键决定留给你。|Start with one order. Let bots handle routine tasks while you make the decisions.|เริ่มจากคำสั่งซื้อแรก ให้บอตช่วยงานซ้ำ ๆ คุณยังตัดสินใจเรื่องสำคัญเอง|Commencez par une commande. Les bots gèrent les tâches répétitives, vous gardez la main.|Empieza con un pedido. Los bots se ocupan de lo repetitivo y tú tomas las decisiones.|Starte mit einer Bestellung. Die Bots übernehmen die Routine, du entscheidest.
机器人目录|Bot directory|รายการบอต|Catalogue de bots|Catálogo de bots|Bot-Verzeichnis
开放试用|Try now|เปิดให้ทดลอง|Essai disponible|Prueba disponible|Jetzt testen
Telegram 接单|Orders on Telegram|รับออเดอร์ทาง Telegram|Commandes sur Telegram|Pedidos por Telegram|Bestellungen über Telegram
生成商品页，接收订单，发出报价。你核对实际到账，机器人通知客户。|Publish a product page, take orders and send quotes. You check the payment, the bot updates your customer.|สร้างหน้าสินค้า รับออเดอร์และส่งใบเสนอราคา คุณตรวจยอดเงินเข้า แล้วบอตแจ้งลูกค้า|Publiez une fiche, prenez des commandes et proposez un prix. Vous vérifiez le paiement, le bot prévient le client.|Publica productos, recibe pedidos y envía presupuestos. Tú verificas el cobro y el bot avisa al cliente.|Produkte veröffentlichen, Bestellungen annehmen und Angebote senden. Du prüfst den Zahlungseingang, der Bot informiert deine Kunden.
开始使用 ↗|Get started ↗|เริ่มใช้งาน ↗|Commencer ↗|Empezar ↗|Loslegen ↗
免 Token 演示|Demo without a token|ทดลองโดยไม่ต้องใช้โทเคน|Démo sans jeton|Demo sin token|Demo ohne Token
待推出|Coming soon|เร็ว ๆ นี้|À venir|Próximamente|Demnächst
LINE 客服助手|LINE support|ผู้ช่วยลูกค้า LINE|Assistance LINE|Atención por LINE|LINE-Kundenservice
参考店铺资料拟好回复，店员确认后再发给客户。|Draft replies from store information. Your team reviews them before sending.|ร่างคำตอบจากข้อมูลร้าน ให้พนักงานตรวจสอบก่อนส่ง|Préparez des réponses à partir des informations de la boutique. Votre équipe valide avant l’envoi.|Prepara respuestas con datos de la tienda. El equipo las revisa antes del envío.|Antworten aus Shopdaten entwerfen. Dein Team prüft sie vor dem Versand.
会议助手|Meeting assistant|ผู้ช่วยประชุม|Assistant de réunion|Asistente de reuniones|Meeting-Assistent
把讨论整理为纪要和待办，交给团队确认负责人和期限。|Turn discussions into minutes and tasks. Your team confirms owners and deadlines.|สรุปการประชุมและงาน ให้ทีมยืนยันผู้รับผิดชอบและกำหนดส่ง|Transformez les échanges en comptes rendus et en tâches. L’équipe valide les responsables et les dates.|Convierte conversaciones en actas y tareas. El equipo confirma responsables y plazos.|Gespräche in Protokolle und Aufgaben umwandeln. Das Team bestätigt Zuständigkeiten und Fristen.
团队知识助手|Team knowledge|ผู้ช่วยค้นความรู้ของทีม|Savoirs de l’équipe|Conocimiento del equipo|Teamwissen
从团队文档中找到相关段落，附原文出处，方便成员复核。|Find passages in team documents with sources that teammates can check.|ค้นข้อความในเอกสารทีมพร้อมที่มาเพื่อตรวจสอบ|Retrouvez des passages dans vos documents avec les sources à vérifier.|Encuentra fragmentos de los documentos del equipo y comprueba las fuentes.|Finde passende Textstellen in Teamdokumenten mit überprüfbaren Quellen.
安全与信任|Safety & trust|ความปลอดภัยและความน่าเชื่อถือ|Sécurité et confiance|Seguridad y confianza|Sicherheit und Vertrauen
商家托管 ↓|For merchants ↓|สำหรับร้านค้า ↓|Marchands ↓|Comercios ↓|Für Händler ↓
买家付款 ↓|For buyers ↓|สำหรับผู้ซื้อ ↓|Acheteurs ↓|Compradores ↓|Für Käufer ↓
核查证据 ↓|Check the evidence ↓|ตรวจสอบหลักฐาน ↓|Vérifier ↓|Ver pruebas ↓|Nachweise ↓
谁能使用我的 Token？|Who can use my token?|ใครใช้โทเคนของฉันได้บ้าง|Qui peut utiliser mon jeton ?|¿Quién puede usar mi token?|Wer kann mein Token nutzen?
持有 Token 的人能控制这个 Bot。托管时服务端必须能解密它。我们用 AES-GCM 加密后存入 D1，主密钥单独存放在 Worker Secret 中。它不会写入商品页或下载包。服务端或管理员权限失陷仍有风险。|Anyone with the token can control the bot. Hosting requires server-side decryption. We store AES-GCM ciphertext in D1 and keep the master key separately in a Worker Secret. Product pages and ZIPs exclude the token. A compromised server or admin account remains a risk.|ผู้ที่มีโทเคนควบคุมบอตได้ เซิร์ฟเวอร์ต้องถอดรหัสเพื่อให้บริการ เราเก็บข้อมูลเข้ารหัส AES-GCM ใน D1 แยกกุญแจหลักไว้ใน Worker Secret หน้าเว็บสินค้าและ ZIP ไม่มีโทเคน หากเซิร์ฟเวอร์หรือบัญชีผู้ดูแลถูกยึดก็ยังมีความเสี่ยง|Toute personne ayant le jeton peut contrôler le bot. Le serveur doit le déchiffrer. Le jeton chiffré par AES-GCM est stocké dans D1 et la clé séparément dans un Worker Secret. Les pages produits et ZIP l’excluent. Un serveur ou un compte administrateur compromis reste un risque.|Quien tenga el token controla el bot. El servidor debe descifrarlo. Guardamos el token cifrado con AES-GCM en D1 y la clave aparte en un Worker Secret. Las páginas y los ZIP no incluyen el token. Si alguien toma el control del servidor o de una cuenta administradora, existe riesgo.|Wer das Token hat, kontrolliert den Bot. Für das Hosting muss der Server es entschlüsseln. Wir speichern es mit AES-GCM verschlüsselt in D1 und den Schlüssel separat als Worker Secret. Produktseiten und ZIPs enthalten kein Token. Ein kompromittierter Server oder Adminzugang bleibt ein Risiko.
建议使用专用 Bot。开通前检查域名，只在此页输入 Bot Token。我们不会索取 Telegram 登录码、银行卡密码或助记词。|Use a dedicated bot. Check the domain before entering its token on the setup page. We never ask for Telegram login codes, bank PINs or recovery phrases.|ใช้บอตแยก ตรวจสอบโดเมนก่อนกรอกโทเคนที่หน้าเปิดบริการ เราไม่ขอรหัสเข้า Telegram รหัสธนาคาร หรือวลีกู้คืน|Utilisez un bot dédié. Vérifiez le domaine avant de saisir le jeton. Nous ne demandons jamais vos codes Telegram, codes bancaires ou phrases de récupération.|Usa un bot exclusivo. Verifica el dominio antes de introducir el token. Nunca pedimos códigos de acceso de Telegram, claves bancarias ni frases de recuperación.|Nutze einen eigenen Bot und prüfe die Domain vor der Eingabe. Wir fragen nie nach Telegram-Anmeldecodes, Bank-PINs oder Wiederherstellungsphrasen.
如何停用或换密钥？|How do I stop hosting or revoke access?|หยุดฝากบอตหรือเพิกถอนสิทธิ์อย่างไร|Comment arrêter l’hébergement ou révoquer l’accès ?|¿Cómo cancelo el alojamiento o revoco el acceso?|Wie beende ich das Hosting oder widerrufe den Zugriff?
暂停接单保留旧单。结清订单后，在管理页解除托管，停用回调、移除在线 Token 并退出所有会话。历史订单仍保留。怀疑泄露时立即在官方 BotFather 撤销 Token，不要等订单结束。|Pausing preserves existing orders. Once orders are settled, disconnect hosting to remove our webhook and live token and sign out all sessions. Order history remains. If you suspect a leak, revoke the token immediately in the official BotFather, even with open orders.|การพักรับออเดอร์ไม่ลบรายการเก่า เมื่อปิดทุกรายการแล้ว ให้ยกเลิกการฝากเพื่อเอาเว็บฮุกและโทเคนที่ใช้งานออกและออกจากระบบทุกอุปกรณ์ ประวัติยังอยู่ หากสงสัยว่ารั่ว ให้เพิกถอนโทเคนที่ BotFather ทางการทันที ไม่ต้องรอปิดรายการ|La pause conserve les commandes. Une fois celles-ci réglées, déconnectez le bot pour retirer le webhook et le jeton actif et fermer les sessions. L’historique reste. En cas de doute, révoquez immédiatement le jeton dans le BotFather officiel, même s’il reste des commandes.|Pausar conserva los pedidos. Una vez resueltos, desconecta el bot para quitar el webhook y el token activo y cerrar todas las sesiones. Se conserva el historial. Ante una posible filtración, revoca el token de inmediato en el BotFather oficial, incluso con pedidos pendientes.|Die Pause erhält bestehende Bestellungen. Nach Abschluss kannst du das Hosting trennen. Webhook und aktives Token werden entfernt, alle Sitzungen beendet. Der Verlauf bleibt. Bei Verdacht auf ein Leck das Token sofort im offiziellen BotFather widerrufen, auch bei offenen Aufträgen.
谁能看到订单？|Who can see orders?|ใครเห็นคำสั่งซื้อได้บ้าง|Qui peut voir les commandes ?|¿Quién ve los pedidos?|Wer sieht die Bestellungen?
已发布的商品和收款方名称公开。订单、聊天标识和已验证邮箱由平台保存，商家可处理自己的订单。未设置订单自动删除期限。下载到外站的文件、历史聊天和备份不会因下架而消失。|Published products and payee names are public. The platform stores orders, chat IDs and verified email addresses. Merchants manage their own orders. Orders have no automatic deletion date. Unpublishing leaves external copies, old chats and backups intact.|ข้อมูลสินค้าที่เผยแพร่และชื่อผู้รับเงินเป็นสาธารณะ แพลตฟอร์มเก็บคำสั่งซื้อ รหัสแชตและอีเมลที่ยืนยันแล้ว ร้านจัดการออเดอร์ของตน ยังไม่มีกำหนดลบอัตโนมัติ การหยุดเผยแพร่ไม่ลบสำเนา แชตเดิมและข้อมูลสำรอง|Les produits publiés et les bénéficiaires sont publics. La plateforme conserve commandes, identifiants de discussion et e-mails vérifiés. Chaque boutique gère ses commandes. Pas de suppression automatique des commandes. Le retrait ne supprime ni copies externes, ni discussions, ni sauvegardes.|Los productos publicados y los beneficiarios son públicos. Guardamos pedidos, identificadores de chat y correos verificados. Cada tienda gestiona sus pedidos. No hay borrado automático de pedidos. Al retirar la página se mantienen las copias externas, chats y respaldos.|Veröffentlichte Produkte und Empfängernamen sind öffentlich. Wir speichern Bestellungen, Chat-IDs und bestätigte E-Mail-Adressen. Händler verwalten eigene Bestellungen. Es gibt keine automatische Löschfrist. Externe Kopien, Chats und Backups bleiben nach dem Entfernen erhalten.
邮件里有付款码，能扫吗？|Can I scan a payment code in an email?|สแกนคิวอาร์ชำระเงินในอีเมลได้ไหม|Puis-je scanner un code de paiement reçu par e-mail ?|¿Puedo escanear un código de pago recibido por correo?|Kann ich einen Zahlungscode aus einer E-Mail scannen?
不要扫。我们的订单邮件只作提醒，不附二维码、支付链接或账户。自行打开原来的 Telegram 对话，输入 /orders，找到订单再查看当前收款码。不要从来信跳转。|Do not scan it. Order emails are reminders only. They contain no QR code, payment link or bank details. Open the original Telegram conversation yourself and type /orders to view the current code. Never follow an email link to pay.|อย่าสแกน อีเมลแจ้งเตือนไม่มีคิวอาร์ ลิงก์ชำระเงิน หรือเลขบัญชี เปิดแชต Telegram เดิมด้วยตัวเอง พิมพ์ /orders เพื่อดูรหัสล่าสุด อย่าเข้าจากลิงก์ในอีเมล|Ne le scannez pas. Nos rappels ne contiennent ni QR code, ni lien de paiement, ni coordonnées bancaires. Ouvrez vous-même la conversation Telegram d’origine et tapez /orders pour voir le code actuel. N’utilisez pas de lien reçu par e-mail.|No lo escanees. Nuestros avisos no llevan QR, enlaces de pago ni datos bancarios. Abre tú mismo el chat original de Telegram y escribe /orders para ver el código actual. No sigas enlaces del correo.|Nicht scannen. Unsere Erinnerungen enthalten weder QR-Code noch Zahlungslink oder Kontodaten. Öffne selbst den ursprünglichen Telegram-Chat und gib /orders ein, um den aktuellen Code zu sehen. Folge keinem Link aus der E-Mail.
在支付应用确认收款人、币种和金额。任何一项不符或看不清就停止，点「收款信息不符」，再用你原先知道的电话或官网核实。若已扣款，立刻联系支付机构，保留记录，切勿重复付款。|Check the payee, currency and amount in your payment app. If anything differs or is hidden, stop and report a mismatch. Verify through a phone number or site you already trust. If charged, contact your payment provider immediately, keep records and do not pay twice.|ตรวจชื่อผู้รับ สกุลเงินและยอดในแอปจ่ายเงิน หากไม่ตรงหรือดูไม่ชัด ให้หยุดและแจ้งข้อมูลไม่ตรง ตรวจสอบผ่านเบอร์หรือเว็บที่รู้จักอยู่แล้ว หากถูกตัดเงิน รีบติดต่อผู้ให้บริการ เก็บหลักฐานและอย่าจ่ายซ้ำ|Vérifiez le bénéficiaire, la devise et le montant dans votre application. Si une donnée diffère ou manque, arrêtez et signalez l’écart. Vérifiez via un numéro ou site connu. En cas de débit, contactez immédiatement le prestataire, gardez les preuves et ne repayez pas.|Comprueba beneficiario, moneda e importe en la app de pago. Si algo no coincide o no se ve, detente e informa de la discrepancia. Usa un teléfono o sitio conocido. Si hubo un cargo, contacta ahora con tu proveedor, guarda los comprobantes y no repitas el pago.|Prüfe Empfänger, Währung und Betrag in der Zahlungs-App. Bei Abweichungen oder unklaren Angaben stoppe und melde das Problem. Nutze eine bekannte Telefonnummer oder Website. Bei Abbuchung sofort den Zahlungsdienst kontaktieren, Belege sichern und nicht erneut zahlen.
这家店可靠吗？|Can I trust this shop?|ร้านค้านี้เชื่อถือได้ไหม|Cette boutique est-elle fiable ?|¿Es fiable esta tienda?|Ist dieser Shop vertrauenswürdig?
收款方由商家填写。平台不做商家实名背书、不保管资金，也不保证退款。即使名字一致，商家或 Bot 也可能被冒用。首次交易请独立核实商家身份和退换条件。无法确认就不要付款。|The shop supplies the payee name. We do not verify merchant identities, hold funds or guarantee refunds. A matching name cannot rule out impersonation. Before your first purchase, independently verify the merchant and return policy. If unsure, do not pay.|ร้านเป็นผู้ระบุชื่อผู้รับเงิน เราไม่รับรองตัวตน ไม่ถือเงินและไม่รับประกันคืนเงิน ชื่อตรงกันก็ยังอาจถูกแอบอ้างได้ โปรดตรวจร้านและเงื่อนไขคืนสินค้าจากแหล่งอื่นก่อนซื้อ ถ้าไม่แน่ใจอย่าจ่าย|La boutique indique le bénéficiaire. Nous ne vérifions pas son identité, ne détenons pas les fonds et ne garantissons aucun remboursement. Un nom identique ne suffit pas. Vérifiez le vendeur et les retours par un autre canal. Dans le doute, ne payez pas.|La tienda declara el beneficiario. No verificamos su identidad, no custodiamos fondos ni garantizamos devoluciones. Un nombre coincidente no descarta suplantación. Verifica la tienda y sus condiciones por otro canal. Si dudas, no pagues.|Der Shop nennt den Empfänger. Wir prüfen keine Händleridentitäten, verwahren kein Geld und garantieren keine Erstattung. Ein passender Name schließt Betrug nicht aus. Prüfe Händler und Rückgaberegeln unabhängig. Im Zweifel nicht zahlen.
如何验证这些说明？|What can I verify?|ตรวจสอบอะไรได้บ้าง|Que puis-je vérifier ?|¿Qué puedo verificar?|Was kann ich überprüfen?
查看源码和自动化测试，也可以自行部署。我们提供托管与维护。公开代码便于检查设计，不能单独证明线上运行的版本或运营方绝对安全。|Review the source and tests or host it yourself. We offer hosting and maintenance. Public code alone cannot prove which build runs online or eliminate operator risk.|ดูโค้ดและผลทดสอบ หรือติดตั้งเอง เราให้บริการโฮสต์และบำรุงรักษา โค้ดสาธารณะอย่างเดียวไม่ยืนยันรุ่นที่ใช้งานจริงหรือขจัดความเสี่ยงของผู้ให้บริการ|Consultez le code et les tests ou hébergez vous-même. Nous proposons hébergement et maintenance. Le code public seul ne prouve ni la version en production ni l’absence de risque chez l’opérateur.|Revisa el código y las pruebas o aloja tu propia instancia. Ofrecemos alojamiento y mantenimiento. El código público por sí solo no demuestra qué versión se ejecuta ni elimina el riesgo del operador.|Prüfe Code und Tests oder hoste selbst. Wir bieten Hosting und Wartung. Öffentlicher Code allein belegt weder den laufenden Build noch die Sicherheit des Betreibers.
邮件实现 ↗|Email code ↗|โค้ดอีเมล ↗|Code des e-mails ↗|Código de correo ↗|E-Mail-Code ↗
自动化测试 ↗|Tests ↗|การทดสอบ ↗|Tests ↗|Pruebas ↗|Tests ↗
`);
add(`
Saleportgram · Telegram 接单工作台|Saleportgram · Telegram orders|Saleportgram · รับออเดอร์ทาง Telegram|Saleportgram · Commandes Telegram|Saleportgram · Pedidos por Telegram|Saleportgram · Telegram-Bestellungen
使用指南 ↗|Guide ↗|วิธีใช้ ↗|Guide ↗|Guía ↗|Anleitung ↗
管理已有店铺|Manage store|จัดการร้าน|Gérer la boutique|Gestionar tienda|Shop verwalten
让 Telegram Bot|Your Telegram bot|ให้บอต Telegram|Votre bot Telegram|Tu bot de Telegram|Dein Telegram-Bot
开始接单。|can take orders.|รับออเดอร์ให้คุณ|prend les commandes.|recibe pedidos.|nimmt Aufträge an.
连接自己的 Bot，发布商品页。在 Telegram 里和客户沟通、报价、确认收款。|Connect your bot and publish a product page. Chat, quote and confirm payments in Telegram.|เชื่อมต่อบอตและเผยแพร่หน้าสินค้า คุยกับลูกค้า เสนอราคาและยืนยันยอดใน Telegram|Connectez votre bot et publiez vos produits. Discutez, proposez un prix et confirmez les paiements sur Telegram.|Conecta tu bot y publica un producto. Habla con clientes, cotiza y confirma cobros en Telegram.|Verbinde deinen Bot und veröffentliche eine Produktseite. Chatte, erstelle Angebote und bestätige Zahlungen in Telegram.
如何获取？|Get a token|รับโทเคนอย่างไร|Obtenir un jeton|Obtener token|Token erhalten
粘贴 BotFather 提供的 Token|Paste your token from BotFather|วางโทเคนจาก BotFather|Collez le jeton de BotFather|Pega el token de BotFather|Token von BotFather einfügen
显示|Show|แสดง|Voir|Ver|Zeigen
隐藏|Hide|ซ่อน|Masquer|Ocultar|Verbergen
托管服务可解密并使用 Token。请使用专用 Bot，可随时在 BotFather 撤销。|The host can decrypt and use your token. Use a dedicated bot. Revoke access in BotFather at any time.|ผู้โฮสต์ถอดรหัสและใช้โทเคนได้ ใช้บอตเฉพาะงานและเพิกถอนได้ทุกเมื่อใน BotFather|L’hébergeur peut déchiffrer et utiliser votre jeton. Utilisez un bot dédié. Révocation possible dans BotFather.|El servicio puede descifrar y usar tu token. Usa un bot exclusivo. Revoca el acceso en BotFather cuando quieras.|Der Betreiber kann dein Token entschlüsseln und nutzen. Nutze einen separaten Bot. Widerruf jederzeit in BotFather.
查看权限、风险与源码 ↗|Access, risks and source code ↗|สิทธิ์ ความเสี่ยงและโค้ด ↗|Accès, risques et code source ↗|Permisos, riesgos y código ↗|Zugriff, Risiken und Quellcode ↗
启动托管|Start hosting|เริ่มโฮสต์|Activer l’hébergement|Activar alojamiento|Hosting starten
绑定接单账号|Link a seller account|เชื่อมบัญชีผู้ขาย|Lier le compte vendeur|Vincular vendedor|Verkäuferkonto verbinden
打开 Telegram 绑定 ↗|Link in Telegram ↗|เชื่อมใน Telegram ↗|Lier sur Telegram ↗|Vincular en Telegram ↗|In Telegram verbinden ↗
重新生成链接|New link|สร้างลิงก์ใหม่|Nouveau lien|Nuevo enlace|Neuer Link
核对一致，发送测试单|Codes match, send test order|รหัสตรงกัน ส่งออเดอร์ทดสอบ|Codes identiques, tester|Códigos iguales, probar|Codes stimmen, Test senden
暂时没有 Token？|No token yet?|ยังไม่มีโทเคนใช่ไหม|Pas de jeton ?|¿Sin token?|Noch kein Token?
试用商品编辑器 →|Try the editor →|ลองสร้างสินค้า →|Essayer l’éditeur →|Probar el editor →|Editor testen →
订单预览|Order preview|ตัวอย่างออเดอร์|Aperçu de commande|Vista del pedido|Bestellvorschau
小满花店|Flora Studio|ร้านดอกไม้ฟลอรา|Atelier Flora|Floristería Flora|Blumenstudio Flora
机器人|Bot|บอต|Bot|Bot|Bot
夏日橙光 · 鲜花束|Summer Glow Bouquet|ช่อดอกไม้แสงอาทิตย์|Bouquet Soleil d’été|Ramo Sol de verano|Sommerstrauß
橙色非洲菊搭配季节绿叶，门店自取。|Orange gerberas and greenery. Store pickup.|เยอบีร่าสีส้มกับใบไม้ รับที่ร้าน|Gerberas orange, retrait en boutique.|Gerberas naranjas. Recogida en tienda.|Orange Gerbera zur Abholung.
提交需求，等客服确认|Request confirmation|ส่งคำขอให้ร้านยืนยัน|Demander confirmation|Solicitar confirmación|Bestätigung anfragen
周六下午可以取花吗？|Can I pick up on Saturday?|รับวันเสาร์ได้ไหม|Retrait samedi ?|¿Puedo recogerlo el sábado?|Abholung am Samstag?
商品展示|Product details|แสดงสินค้า|Fiche produit|Producto|Produkt
下一步|Next|ถัดไป|Suivant|Siguiente|Weiter
上一步|Previous|ก่อนหน้า|Précédent|Anterior|Zurück
商品管理|Products|จัดการสินค้า|Produits|Productos|Produkte
解除托管|Disconnect|ยกเลิกโฮสต์|Déconnecter|Desconectar|Hosting beenden
订单记录|Orders|คำสั่งซื้อ|Commandes|Pedidos|Bestellungen
暂停接单|Pause orders|พักรับออเดอร์|Suspendre|Pausar pedidos|Pausieren
更换 Token|Rotate token|เปลี่ยนโทเคน|Changer le jeton|Cambiar token|Token wechseln
选择商品|Select product|เลือกสินค้า|Choisir un produit|Elegir producto|Produkt wählen
＋ 新建|＋ New|＋ ใหม่|＋ Créer|＋ Nuevo|＋ Neu
商品资料|Product details|ข้อมูลสินค้า|Détails du produit|Detalles del producto|Produktdetails
店铺名称|Store name|ชื่อร้าน|Boutique|Tienda|Shopname
商品名称|Product name|ชื่อสินค้า|Nom du produit|Nombre del producto|Produktname
商品类别|Category|ประเภท|Catégorie|Categoría|Kategorie
实物商品|Physical goods|สินค้าที่จับต้องได้|Produit physique|Producto físico|Physische Ware
线下服务|In-person service|บริการหน้างาน|Service sur place|Servicio presencial|Vor-Ort-Service
数字商品或服务 · 仅咨询|Digital · inquiries only|ดิจิทัล · สอบถามเท่านั้น|Numérique · contact seul|Digital · solo consultas|Digital · nur Anfragen
计价单位|Unit|หน่วย|Unité|Unidad|Einheit
件、束、次…|Item, bouquet, visit…|ชิ้น ช่อ ครั้ง…|Pièce, bouquet…|Pieza, ramo…|Stück, Strauß…
商品说明|Description|รายละเอียด|Description|Descripción|Beschreibung
规格、包含的内容、适合谁…|Specifications and what’s included|ขนาดและสิ่งที่รวมในราคา|Détails et contenu|Detalles y contenido|Details und Lieferumfang
商品主图（可选）|Product photo (optional)|ภาพสินค้า (ไม่บังคับ)|Photo (facultative)|Foto (opcional)|Produktfoto (optional)
移除图片|Remove image|ลบรูป|Retirer la photo|Quitar imagen|Bild entfernen
价格与接单|Pricing and orders|ราคาและออเดอร์|Prix et commandes|Precios y pedidos|Preise und Bestellungen
付款应用中的收款方名称|Payee name in the payment app|ชื่อผู้รับในแอปชำระเงิน|Bénéficiaire dans l’application de paiement|Beneficiario en la app de pago|Empfänger in der Zahlungs-App
填写付款人实际看到的名称|Exact name shown to the payer|ชื่อตามที่ผู้จ่ายเห็น|Nom visible par le client|Nombre que verá el cliente|Name aus Sicht des Zahlers
此名称公开展示，须与实际账户一致。平台不代收或核验身份。|Public name. It must match the account. We neither collect funds nor verify identities.|ชื่อนี้เปิดเผยต่อสาธารณะและต้องตรงกับบัญชี เราไม่รับเงินหรือรับรองตัวตน|Ce nom public doit correspondre au compte. Nous ne collectons pas de fonds et ne vérifions pas les identités.|El nombre público debe coincidir con la cuenta. No cobramos ni verificamos identidades.|Der öffentliche Name muss zum Konto passen. Wir nehmen kein Geld entgegen und prüfen keine Identitäten.
定价方式|Pricing|การตั้งราคา|Tarification|Tipo de precio|Preismodell
固定价|Fixed price|ราคาคงที่|Prix fixe|Precio fijo|Festpreis
起步价|Starting price|ราคาเริ่มต้น|Prix de départ|Precio inicial|Ab-Preis
询价|Quote on request|สอบถามราคา|Sur devis|Consultar precio|Auf Anfrage
币种|Currency|สกุลเงิน|Devise|Moneda|Währung
单价|Unit price|ราคาต่อหน่วย|Prix unitaire|Precio unitario|Stückpreis
接单方式|Order flow|การรับออเดอร์|Traitement|Tipo de pedido|Bestellablauf
下单后与客服确认|Seller confirms|ร้านยืนยันภายหลัง|Validation vendeur|Confirma la tienda|Mit Bestätigung
直接下单|Direct order|สั่งโดยตรง|Commande directe|Pedido directo|Direkt bestellen
默认不限库存。需要商量运费、交期或规格时，选择客服确认。数字商品仅开放咨询。|Unlimited stock. Choose seller confirmation for variable fees, timing or options. Digital goods support inquiries only.|ไม่จำกัดสต็อก ให้ร้านยืนยันหากต้องตกลงค่าส่ง วันส่งหรือแบบ สินค้าดิจิทัลให้สอบถามเท่านั้น|Stock illimité. Choisissez la validation pour préciser frais, délais ou options. Numérique sur demande uniquement.|Stock ilimitado. Pide confirmación para acordar envío, plazo u opciones. Productos digitales solo para consultas.|Unbegrenzter Bestand. Bei variablen Kosten, Terminen oder Varianten Bestätigung wählen. Digital nur Anfragen.
下单时询问（可选）|Question at checkout (optional)|คำถามตอนสั่งซื้อ (ไม่บังคับ)|Question à la commande (facultatif)|Pregunta al pedir (opcional)|Frage zur Bestellung (optional)
希望哪天自取？|When will you pick up?|ต้องการรับวันไหน|Quel jour pour le retrait ?|¿Cuándo lo recogerás?|Wann möchtest du abholen?
交付和额外费用|Delivery and extra fees|การจัดส่งและค่าใช้จ่ายเพิ่ม|Livraison et frais|Entrega y cargos|Lieferung und Zusatzkosten
说明交付时间、地区、运费和税费|Timing, region, shipping and taxes|เวลา พื้นที่ ค่าส่งและภาษี|Délais, zone, frais et taxes|Plazos, región, envío e impuestos|Termin, Gebiet, Versand und Steuern
修改和售后|Changes and returns|แก้ไขและคืนสินค้า|Modifications et retours|Cambios y devoluciones|Änderung und Rückgabe
如何申请修改、取消或售后？|How to change or cancel an order|วิธีแก้ไขหรือยกเลิก|Comment modifier ou annuler ?|¿Cómo modificar o cancelar?|Wie ändern oder stornieren?
公开联系方式（可选）|Public contact (optional)|ช่องทางติดต่อสาธารณะ (ไม่บังคับ)|Contact public (facultatif)|Contacto público (opcional)|Öffentlicher Kontakt (optional)
客服时段或备用联系方式|Hours or another way to reach you|เวลาทำการหรือช่องทางสำรอง|Horaires ou autre contact|Horario o contacto alternativo|Öffnungszeiten oder weiterer Kontakt
保存草稿|Save draft|บันทึกร่าง|Brouillon|Guardar borrador|Entwurf speichern
发布商品 ↗|Publish ↗|เผยแพร่ ↗|Publier ↗|Publicar ↗|Veröffentlichen ↗
实时预览|Live preview|ตัวอย่างสด|Aperçu|Vista previa|Vorschau
打开页面 ↗|Open page ↗|เปิดหน้า ↗|Voir la page ↗|Abrir página ↗|Seite öffnen ↗
复制链接|Copy link|คัดลอกลิงก์|Copier le lien|Copiar enlace|Link kopieren
下载 ZIP|Download ZIP|ดาวน์โหลด ZIP|Télécharger ZIP|Descargar ZIP|ZIP laden
下架|Unpublish|หยุดเผยแพร่|Retirer|Retirar|Zurückziehen
隐私与数据|Privacy|ความเป็นส่วนตัว|Confidentialité|Privacidad|Datenschutz
关闭|Close|ปิด|Fermer|Cerrar|Schließen
商家声明收款方|Payee stated by the shop|ผู้รับเงินที่ร้านระบุ|Bénéficiaire déclaré|Beneficiario declarado|Vom Shop genannter Empfänger
联系报价|Request a quote|ขอใบเสนอราคา|Demander un devis|Solicitar presupuesto|Preis anfragen
起|and up|ขึ้นไป|minimum|en adelante|aufwärts
在 Telegram 咨询|Ask on Telegram|สอบถามใน Telegram|Contacter sur Telegram|Consultar en Telegram|Auf Telegram anfragen
在 Telegram 下单|Order on Telegram|สั่งผ่าน Telegram|Commander sur Telegram|Pedir por Telegram|Über Telegram bestellen
联系店铺|Contact the shop|ติดต่อร้าน|Contacter la boutique|Contactar con la tienda|Shop kontaktieren
交付及费用|Delivery and fees|การจัดส่งและค่าใช้จ่าย|Livraison et frais|Entrega y costes|Lieferung und Kosten
售后说明|After-sales policy|นโยบายหลังการขาย|Service après-vente|Posventa|Kundenservice
数字服务 · 仅咨询|Digital · inquiries only|ดิจิทัล · สอบถามเท่านั้น|Numérique · contact uniquement|Digital · solo consultas|Digital · nur Anfragen
下单后由客服确认 · 暂不付款|Wait for seller confirmation before paying|รอร้านยืนยันก่อนชำระเงิน|Attendez la confirmation avant de payer|Espera la confirmación para pagar|Vor Zahlung Bestätigung abwarten
按所选数量计价|Priced by quantity|คิดตามจำนวน|Prix selon quantité|Precio por cantidad|Preis nach Menge
模拟商品 · 未连接 Telegram|Demo · Telegram disconnected|สาธิต · ไม่ได้เชื่อม Telegram|Démo · sans Telegram|Demo · sin Telegram|Demo · ohne Telegram
店铺已暂停接单|Orders paused|พักรับออเดอร์|Commandes suspendues|Pedidos en pausa|Bestellpause
最终价格请在 Telegram 确认|Confirm the total in Telegram|ตรวจยอดใน Telegram|Confirmez le total dans Telegram|Confirma el total en Telegram|Gesamtpreis in Telegram prüfen
请核对付款应用里的收款人和金额。商家未经平台认证，邮件不发付款码。|Check the payee and amount in your payment app. The seller is unverified. No payment codes by email.|ตรวจชื่อและยอดในแอปชำระเงิน ร้านไม่ได้รับการรับรอง เราไม่ส่งโค้ดจ่ายเงินทางอีเมล|Vérifiez le bénéficiaire et le montant dans votre application. Vendeur non vérifié. Aucun code par e-mail.|Verifica el nombre y el importe en tu app. Comercio no verificado. No enviamos códigos de pago por correo.|Empfänger und Betrag in der App prüfen. Händler nicht verifiziert. Keine Zahlungscodes per E-Mail.
`);
add(`
束|bouquet|ช่อ|bouquet|ramo|Strauß
件|item|ชิ้น|pièce|unidad|Stück
橙色非洲菊搭配季节绿叶。含手写卡片与礼品包装，可自选祝福语。|Orange gerberas with seasonal greenery, gift wrap and a handwritten card.|เยอบีร่าสีส้มกับใบไม้ตามฤดูกาล พร้อมห่อของขวัญและการ์ดเขียนมือ|Gerberas orange et feuillage de saison, emballage et carte manuscrite.|Gerberas naranjas con follaje de temporada, envoltorio y tarjeta a mano.|Orange Gerbera mit saisonalem Grün, Geschenkverpackung und handgeschriebener Karte.
下单后由店员确认时间，门店自取，无额外费用。|Free pickup in store. We’ll confirm the time.|รับฟรีที่ร้าน ทางร้านจะยืนยันเวลา|Retrait gratuit en boutique sur confirmation de l’heure.|Recogida gratuita en tienda. Confirmaremos la hora.|Kostenlose Abholung im Laden nach Terminbestätigung.
提前一天联系店铺，可免费修改取花时间。|Free rescheduling up to one day before pickup.|เปลี่ยนเวลาฟรีล่วงหน้าหนึ่งวัน|Horaire modifiable sans frais jusqu’à la veille.|Cambio de hora gratuito hasta el día anterior.|Bis zum Vortag kostenlos umbuchbar.
操作失败，请刷新重试|Refresh and retry|รีเฟรชแล้วลองใหม่|Actualisez et réessayez|Actualiza y reintenta|Neu laden und erneut versuchen
服务暂不可用，请刷新重试|Service unavailable. Try again later.|บริการไม่พร้อม โปรดลองใหม่|Service indisponible. Réessayez plus tard.|Servicio no disponible. Inténtalo más tarde.|Dienst nicht verfügbar. Später erneut versuchen.
连接你的 Bot|Connect your bot|เชื่อมต่อบอต|Connecter votre bot|Conecta tu bot|Bot verbinden
新建专用机器人，将 Token 粘贴到本页。核对私聊中的数字，确认收到测试单后发布商品。|Create a dedicated bot and paste its token here. Match the digits in your private chat and acknowledge the test order before publishing.|สร้างบอตเฉพาะแล้ววางโทเค็นที่นี่ ตรวจเลขในแชตส่วนตัวและยืนยันรับออเดอร์ทดสอบก่อนเผยแพร่|Créez un bot dédié et collez son jeton ici. Comparez les chiffres en message privé et confirmez la commande test avant publication.|Crea un bot exclusivo y pega su token aquí. Comprueba las cifras del chat privado y confirma el pedido de prueba antes de publicar.|Eigenen Bot erstellen und Token hier einfügen. Ziffern im Privatchat abgleichen und Testbestellung vor Veröffentlichung bestätigen.
用接单账号向机器人发送 /manage，点击私聊中的一次性链接。|Send /manage to your bot from the owner account. Open the one-time link in the private chat.|ส่ง /manage จากบัญชีเจ้าของให้บอตแล้วเปิดลิงก์ใช้ครั้งเดียวในแชตส่วนตัว|Envoyez /manage au bot avec le compte propriétaire et ouvrez le lien à usage unique en privé.|Envía /manage al bot desde la cuenta del propietario y abre el enlace de un solo uso del chat privado.|Als Inhaber /manage an den Bot senden und den Einmallink im Privatchat öffnen.
离开后将丢失未保存的更改，确定退出？|Leave and lose unsaved changes?|ออกและทิ้งการแก้ไขที่ยังไม่บันทึกหรือไม่|Quitter et perdre les modifications non enregistrées ?|¿Salir y perder los cambios sin guardar?|Ungespeicherte Änderungen verwerfen?
隐藏|Hide|ซ่อน|Masquer|Ocultar|Verbergen
可以，下午三点来取。需要附赠祝福卡吗？|Yes, at 3 pm. Would you like a free card?|ได้ค่ะ บ่ายสาม รับการ์ดฟรีไหมคะ|Oui, à 15 h. Une carte offerte ?|Sí, a las 15 h. ¿Quieres una tarjeta gratis?|Ja, um 15 Uhr. Eine kostenlose Karte dazu?
好呀，谢谢！|Yes, thanks!|รับค่ะ ขอบคุณค่ะ|Oui, merci !|¡Sí, gracias!|Gern, danke!
确认订单|Confirm order|ยืนยันคำสั่งซื้อ|Confirmer la commande|Confirmar pedido|Bestellung bestätigen
夏日橙光 × 1 束|Summer Glow × 1 bouquet|แสงฤดูร้อน × 1 ช่อ|Lueur d’été × 1 bouquet|Luz de verano × 1 ramo|Sommerglanz × 1 Strauß
周六 15:00 门店自取|Saturday, 15:00 · Pickup|รับที่ร้านวันเสาร์ 15:00|Samedi 15 h · Retrait|Sábado 15 h · Recogida|Sa. 15 Uhr · Abholung
接受报价|Accept quote|รับใบเสนอราคา|Accepter le devis|Aceptar oferta|Angebot annehmen
等待商家核款|Awaiting payment verification|รอตรวจยอด|Vérification en cours|Pago en revisión|Zahlung wird geprüft
已通知店铺核对，请勿重复付款。|The shop was notified. Do not pay twice.|แจ้งร้านแล้ว อย่าจ่ายซ้ำ|Boutique prévenue. Ne payez pas deux fois.|Tienda avisada. No pagues dos veces.|Shop informiert. Nicht erneut zahlen.
✓ 已确认收款|✓ Payment confirmed|✓ ยืนยันรับเงินแล้ว|✓ Paiement confirmé|✓ Pago confirmado|✓ Zahlung bestätigt
实收 ¥ 128.00|Received ¥ 128.00|ได้รับ ¥ 128.00|Reçu ¥ 128.00|Recibido ¥ 128.00|Erhalten ¥ 128.00
客服确认|Quote|ยืนยันราคา|Devis|Presupuesto|Angebot
收款与交付|Payment & delivery|รับเงินและส่งสินค้า|Paiement et retrait|Pago y entrega|Zahlung & Lieferung
已恢复连接，请用原接单账号发送 /manage|Reconnected. Send /manage as the original owner.|เชื่อมต่อแล้ว ส่ง /manage ด้วยบัญชีเดิม|Reconnecté. Envoyez /manage avec le compte initial.|Conectado. Envía /manage desde la cuenta original.|Verbunden. Als ursprünglicher Inhaber /manage senden.
退出|Exit|ออก|Quitter|Salir|Beenden
请在 Telegram 测试单中点「已收到」。未收到可重新发送。|Tap 已收到 on the Telegram test order. Resend if missing.|กด 已收到 ในออเดอร์ทดสอบ ส่งใหม่ได้หากไม่ได้รับ|Appuyez sur 已收到 sur la commande test. Renvoyez si nécessaire.|Pulsa 已收到 en el pedido de prueba. Puedes reenviarlo.|Bei der Testbestellung 已收到 wählen. Bei Bedarf erneut senden.
请确认 Telegram 私聊中的核对码为|Match the code in Telegram|ตรวจรหัสใน Telegram|Comparez le code dans Telegram|Verifica el código en Telegram|Code in Telegram abgleichen
已启动。使用接收订单的个人账号打开链接。|is live. Open the link with your seller account.|เริ่มแล้ว เปิดลิงก์ด้วยบัญชีร้าน|est actif. Ouvrez le lien avec le compte vendeur.|está activo. Abre el enlace con la cuenta de venta.|ist aktiv. Link mit dem Verkäuferkonto öffnen.
重新发送测试单|Resend test order|ส่งออเดอร์ทดสอบอีกครั้ง|Renvoyer le test|Reenviar prueba|Test erneut senden
退出演示|Exit demo|ออกจากตัวอย่าง|Quitter la démo|Salir de demo|Demo beenden
退出管理|Sign out|ออกจากระบบ|Déconnexion|Cerrar sesión|Abmelden
DEMO · 本地演示|DEMO · Local only|DEMO · ในเครื่อง|DÉMO · Locale|DEMO · Local|DEMO · Lokal
可试填商品、模拟下单和下载页面，不会对外发布。|Edit, test an order and download a page. Nothing is published.|ลองแก้สินค้า สั่งซื้อและดาวน์โหลดโดยไม่เผยแพร่|Modifiez, testez et téléchargez sans publier.|Edita, prueba un pedido y descarga sin publicar.|Bearbeiten, Bestellung testen und Seite herunterladen. Keine Veröffentlichung.
托管运行中|Hosting active|กำลังให้บริการ|Hébergement actif|Alojamiento activo|Hosting aktiv
· 已启用邮件|· Email on|· เปิดอีเมล|· E-mail actif|· Correo activo|· E-Mail aktiv
· 仅 Telegram 通知|· Telegram only|· เฉพาะ Telegram|· Telegram uniquement|· Solo Telegram|· Nur Telegram
恢复接单|Resume orders|เปิดรับคำสั่งซื้อ|Reprendre|Reanudar|Fortsetzen
保存到本页|Save locally|บันทึกในหน้านี้|Enregistrer ici|Guardar aquí|Hier speichern
模拟下单 →|Test order →|ทดลองสั่ง →|Tester →|Probar pedido →|Bestellung testen →
未命名|Untitled|ไม่มีชื่อ|Sans titre|Sin nombre|Unbenannt
已发布|Published|เผยแพร่แล้ว|Publié|Publicado|Veröffentlicht
已发布 · v|Published · v|เผยแพร่แล้ว · v|Publié · v|Publicado · v|Veröffentlicht · v
草稿|Draft|แบบร่าง|Brouillon|Borrador|Entwurf
新商品|New product|สินค้าใหม่|Nouveau produit|Nuevo producto|Neues Produkt
你的商品名称|Your product|ชื่อสินค้า|Votre produit|Tu producto|Dein Produkt
填写商品说明，右侧将同步预览。|Enter a description to preview it.|ป้อนคำอธิบายเพื่อดูตัวอย่าง|Saisissez une description pour la prévisualiser.|Escribe una descripción para verla aquí.|Beschreibung für die Vorschau eingeben.
编辑中|Editing|กำลังแก้ไข|Modification|Editando|In Bearbeitung
草稿已保存|Draft saved|บันทึกร่างแล้ว|Brouillon enregistré|Borrador guardado|Entwurf gespeichert
演示包不连接真实 Bot。正式发布后，下载的页面可放到自己的网站。|No live bot in this demo. Once published, host the downloaded page on your site.|ตัวอย่างไม่เชื่อมต่อบอตจริง เมื่อเผยแพร่แล้วนำไฟล์ไปใช้บนเว็บไซต์ได้|Démo sans bot actif. Après publication, hébergez la page sur votre site.|Demo sin bot real. Tras publicar, aloja la página en tu sitio.|Demo ohne aktiven Bot. Nach Veröffentlichung die Seite auf der eigenen Website hosten.
链接和 ZIP 对应最后发布版本。重新发布后请替换自有网站上的文件，并在 Telegram 重新启用自动提醒。|Link and ZIP use the published version. After republishing, replace your files and re-enable automatic reminders in Telegram.|ลิงก์และ ZIP ใช้รุ่นเผยแพร่ หลังเผยแพร่ใหม่ เปลี่ยนไฟล์และเปิดเตือนอัตโนมัติใน Telegram อีกครั้ง|Lien et ZIP utilisent la version publiée. Après republication, remplacez les fichiers et réactivez les rappels Telegram.|El enlace y ZIP usan la versión publicada. Tras republicar, sustituye los archivos y reactiva los avisos en Telegram.|Link und ZIP nutzen die veröffentlichte Version. Nach Änderungen Dateien ersetzen und Telegram-Erinnerungen erneut aktivieren.
发布后可分享独立商品页，或下载静态 ZIP。|Publish to share a link or download a static ZIP.|เผยแพร่เพื่อแชร์ลิงก์หรือดาวน์โหลด ZIP|Publiez pour partager le lien ou télécharger le ZIP.|Publica para compartir el enlace o descargar el ZIP.|Zum Teilen oder ZIP-Download veröffentlichen.
请选择 12 MB 以内的图片|Choose an image up to 12 MB|เลือกรูปไม่เกิน 12 MB|Image de 12 Mo max.|Imagen de hasta 12 MB|Bild bis 12 MB wählen
图片过大，请换一张|Image too large|รูปใหญ่เกินไป|Image trop grande|Imagen demasiado grande|Bild zu groß
商品已发布，可复制链接或下载 ZIP|Published. Copy the link or download the ZIP.|เผยแพร่แล้ว คัดลอกลิงก์หรือดาวน์โหลด ZIP|Publié. Copiez le lien ou téléchargez le ZIP.|Publicado. Copia el enlace o descarga el ZIP.|Veröffentlicht. Link kopieren oder ZIP herunterladen.
模拟订单|Test order|คำสั่งซื้อจำลอง|Commande test|Pedido de prueba|Testbestellung
仅开放咨询|Enquiries only|สอบถามเท่านั้น|Demandes uniquement|Solo consultas|Nur Anfragen
待客服确认 · 暂不用付款|Awaiting quote · Do not pay yet|รอราคา · ยังไม่ต้องจ่าย|Devis en attente · Ne payez pas encore|Esperando oferta · No pagues aún|Angebot ausstehend · Noch nicht zahlen
· 待发付款通知|· Awaiting payment notice|· รอแจ้งชำระ|· En attente de l’avis de paiement|· Aviso de pago pendiente|· Zahlungsaufforderung ausstehend
客户可以与销售私聊。|Message the seller privately.|แชตส่วนตัวกับผู้ขาย|Contactez le vendeur en privé.|Escribe al vendedor por privado.|Verkäufer privat kontaktieren.
客服回复交期和总额。接受报价后，在原 Bot 核对收款方。|The shop confirms delivery and total. After accepting, check the payee in the original bot.|ร้านยืนยันเวลาส่งและยอดรวม เมื่อรับราคาแล้วตรวจผู้รับในบอตเดิม|La boutique confirme délai et total. Après acceptation, vérifiez le bénéficiaire dans le bot initial.|La tienda confirma plazo y total. Tras aceptar, comprueba el destinatario en el bot original.|Der Shop bestätigt Termin und Summe. Nach Annahme den Empfänger im ursprünglichen Bot prüfen.
客户核对收款方和金额后付款，商家查账后确认。|Check payee and total before payment. The seller verifies receipt.|ตรวจผู้รับและยอดก่อนจ่าย ร้านตรวจบัญชีแล้วยืนยัน|Vérifiez bénéficiaire et montant. Le vendeur contrôle son compte.|Verifica destinatario e importe. La tienda confirma el ingreso.|Empfänger und Betrag prüfen. Verkäufer bestätigt den Eingang.
商品链接已复制|Link copied|คัดลอกลิงก์แล้ว|Lien copié|Enlace copiado|Link kopiert
下架后暂停此商品的新订单，继续吗？|Unpublish and stop new orders?|เลิกเผยแพร่และหยุดรับออเดอร์ใหม่หรือไม่|Dépublier et arrêter les commandes ?|¿Retirar y dejar de aceptar pedidos?|Veröffentlichung und neue Bestellungen stoppen?
更换托管密钥|Replace bot token|เปลี่ยนโทเค็นบอต|Changer le jeton|Cambiar token|Bot-Token wechseln
只接受同一个 Bot 的新 Token。|Use a new token for the same bot.|ใช้โทเค็นใหม่ของบอตเดิม|Utilisez un nouveau jeton du même bot.|Usa un token nuevo del mismo bot.|Neues Token desselben Bots verwenden.
确认更换|Replace|เปลี่ยน|Remplacer|Reemplazar|Ersetzen
已更新 Token|Token updated|อัปเดตโทเค็นแล้ว|Jeton modifié|Token actualizado|Token aktualisiert
近期订单|Recent orders|คำสั่งซื้อล่าสุด|Commandes récentes|Pedidos recientes|Letzte Bestellungen
待定价|Price pending|รอราคา|Prix en attente|Precio pendiente|Preis offen
· 邮件|· Email|· อีเมล|· E-mail|· Correo|· E-Mail
暂无订单。请在 Telegram 私聊中使用 /orders 处理订单。|No orders yet. Use /orders in Telegram to manage orders.|ยังไม่มีออเดอร์ ใช้ /orders ใน Telegram|Aucune commande. Utilisez /orders dans Telegram.|Sin pedidos. Usa /orders en Telegram.|Keine Bestellungen. In Telegram mit /orders verwalten.
解除后商品下架，Token 从在线库移除，所有会话退出。订单保留。请输入 Bot 用户名确认。|Products will be unpublished, the token removed from the live database and sessions closed. Orders remain. Enter the bot username to confirm.|ระบบจะปิดสินค้า ลบโทเค็นจากฐานข้อมูลที่ใช้งานและออกจากทุกเซสชัน เก็บคำสั่งซื้อไว้ กรอกชื่อบอตเพื่อยืนยัน|Produits retirés, jeton supprimé de la base active et sessions fermées. Commandes conservées. Saisissez le nom du bot.|Se retirarán productos, se borrará el token de la base activa y se cerrarán sesiones. Se conservan pedidos. Escribe el usuario del bot.|Produkte werden offline genommen, Token aus der aktiven Datenbank entfernt und Sitzungen beendet. Bestellungen bleiben. Bot-Nutzernamen eingeben.
商品未发布或已下架|Product unavailable|สินค้านี้ไม่พร้อมขาย|Produit indisponible|Producto no disponible|Produkt nicht verfügbar
请粘贴 BotFather 签发的完整 Token|Paste the full token from BotFather|วางโทเค็นทั้งหมดจาก BotFather|Collez le jeton complet de BotFather|Pega el token completo de BotFather|Vollständiges Token von BotFather einfügen
`);
add(
  `将解压后的全部文件上传到同一网站目录。修改商品后请重新下载。|Upload all files to one folder. Download again after changes.|อัปโหลดทุกไฟล์ในโฟลเดอร์เดียวกัน ดาวน์โหลดใหม่หลังแก้ไข|Téléversez tout dans un même dossier. Téléchargez à nouveau après modification.|Sube todo a una carpeta. Vuelve a descargar tras cambios.|Alle Dateien zusammen hochladen. Nach Änderungen erneut herunterladen.`,
);
add(`
选择数量|Choose quantity|เลือกจำนวน|Choisir la quantité|Elegir cantidad|Menge wählen
提交需求|Request a quote|ขอราคา|Demander un devis|Solicitar presupuesto|Angebot anfordern
数量|Quantity|จำนวน|Quantité|Cantidad|Menge
请输入数量（1 至 999），或发送 /cancel 退出。|Enter 1–999 or send /cancel.|ใส่ 1–999 หรือส่ง /cancel|Saisissez 1 à 999 ou /cancel.|Escribe 1–999 o /cancel.|1–999 eingeben oder /cancel senden.
请填写需求、交付日期或其他备注。|Send your requirements and delivery date.|ระบุความต้องการและวันส่ง|Précisez vos besoins et la date souhaitée.|Indica tus requisitos y fecha de entrega.|Wünsche und Lieferdatum eingeben.
请写下咨询内容，店铺会通过 Bot 回复。|Send your question. The shop will reply here.|ส่งคำถาม ร้านจะตอบที่นี่|Posez votre question. La boutique répondra ici.|Envía tu consulta. La tienda responderá aquí.|Frage senden. Der Shop antwortet hier.
提交咨询|Send enquiry|ส่งคำถาม|Envoyer la demande|Enviar consulta|Anfrage senden
客服确认后再付款|Wait for confirmation before paying|รอยืนยันก่อนจ่าย|Attendez confirmation avant paiement|Espera confirmación antes de pagar|Erst nach Bestätigung zahlen
确认提交|Confirm|ยืนยัน|Confirmer|Confirmar|Bestätigen
取消|Cancel|ยกเลิก|Annuler|Cancelar|Abbrechen
待客服确认|Awaiting seller|รอร้านยืนยัน|En attente du vendeur|Esperando al vendedor|Antwort des Shops ausstehend
待客户确认|Awaiting buyer|รอลูกค้ายืนยัน|En attente du client|Esperando al comprador|Antwort des Kunden ausstehend
待发付款通知|Awaiting payment notice|รอแจ้งชำระ|Avis de paiement en attente|Aviso de pago pendiente|Zahlungsanfrage ausstehend
待发送确认|Seller reviewing payment details|ร้านกำลังตรวจข้อมูล|Vérification par le vendeur|Datos en revisión|Shop prüft Zahlungsdaten
待付款|Awaiting payment|รอชำระ|Paiement attendu|Pago pendiente|Zahlung offen
待核款|Checking receipt|กำลังตรวจยอด|Paiement en vérification|Verificando pago|Eingangsprüfung
待交付|Awaiting delivery|รอส่งมอบ|En attente de livraison|Entrega pendiente|Lieferung ausstehend
已取消|Cancelled|ยกเลิกแล้ว|Annulée|Cancelado|Storniert
已完成|Complete|เสร็จแล้ว|Terminée|Completado|Abgeschlossen
咨询|Enquiry|สอบถาม|Demande|Consulta|Anfrage
咨询结束|Enquiry closed|ปิดการสอบถาม|Demande close|Consulta cerrada|Anfrage geschlossen
付款暂停|Payment paused|ระงับการชำระ|Paiement suspendu|Pago suspendido|Zahlung gestoppt
已登记，暂不用付款。|Request received. Do not pay yet.|รับเรื่องแล้ว ยังไม่ต้องจ่าย|Demande reçue. Ne payez pas encore.|Solicitud recibida. No pagues aún.|Anfrage erhalten. Noch nicht zahlen.
请等待付款通知。|Wait for a payment notice.|รอแจ้งชำระก่อน|Attendez l’avis de paiement.|Espera el aviso de pago.|Auf Zahlungsanfrage warten.
请检查总价与交付条件。|Check total and delivery terms.|ตรวจยอดและเงื่อนไขส่ง|Vérifiez le total et la livraison.|Comprueba total y entrega.|Summe und Lieferbedingungen prüfen.
继续商量|Negotiate|คุยต่อ|Discuter|Negociar|Verhandeln
取消订单|Cancel order|ยกเลิกการสั่ง|Annuler la commande|Cancelar pedido|Bestellung stornieren
核对收款方并查看码|Check payee and view QR|ตรวจผู้รับและดู QR|Vérifier le bénéficiaire et voir le QR|Verificar destinatario y ver QR|Empfänger prüfen und QR anzeigen
收款信息不符，暂停付款|Mismatch · Stop payment|ข้อมูลไม่ตรง หยุดจ่าย|Écart · Suspendre le paiement|No coincide · Detener pago|Abweichung · Zahlung stoppen
我已付款|I have paid|ชำระแล้ว|J’ai payé|Ya pagué|Ich habe bezahlt
也发到邮箱|Email reminders|เตือนทางอีเมล|Rappels par e-mail|Avisos por correo|E-Mail-Erinnerung
已付请勿重复付款。|Do not pay twice.|อย่าจ่ายซ้ำ|Ne payez pas deux fois.|No pagues dos veces.|Nicht doppelt zahlen.
只用本次查到的码。已付款切勿重付。|Use only this current QR. Never pay twice.|ใช้เฉพาะ QR ล่าสุด อย่าจ่ายซ้ำ|Utilisez uniquement le QR actuel. Ne repayez pas.|Usa solo el QR actual. No pagues dos veces.|Nur den aktuellen QR nutzen. Nicht erneut zahlen.
支付前请在付款应用核对收款方、币种与金额。如有不同请停止。平台不认证商家，不提供担保。邮件不会提供收款码。|Check the payee, currency and total in your payment app. Stop if different. Sellers are unverified. No payment guarantee. No QR by email.|ตรวจผู้รับ สกุลเงินและยอดในแอป หากไม่ตรงให้หยุด ร้านไม่ได้รับการยืนยัน ไม่มีประกัน ไม่ส่ง QR ทางอีเมล|Vérifiez bénéficiaire, devise et montant dans l’appli. En cas d’écart, arrêtez. Vendeur non vérifié, sans garantie. Aucun QR par e-mail.|Verifica destinatario, moneda e importe en la app. Si difieren, detente. Vendedor sin verificar, sin garantía. Nunca enviamos QR por correo.|Empfänger, Währung und Betrag in der App prüfen. Bei Abweichung stoppen. Shop ungeprüft, keine Garantie. Kein QR per E-Mail.
请勿付款。请通过原有可信联系方式确认，已扣款请立即联系支付机构。|Do not pay. Verify through a known contact. If charged, contact your payment provider immediately.|อย่าจ่าย ตรวจผ่านช่องทางเดิม หากถูกหักเงินให้ติดต่อผู้ให้บริการทันที|Ne payez pas. Vérifiez par un canal connu. En cas de débit, contactez immédiatement votre prestataire de paiement.|No pagues. Verifica por un canal conocido. Si hubo un cargo, contacta ya al proveedor del pago.|Nicht zahlen. Über bekannten Kontakt prüfen. Bei Abbuchung sofort Zahlungsdienst kontaktieren.
原订单已关闭，勿使用原收款码。|Order closed. Do not use the old QR.|ปิดออเดอร์แล้ว อย่าใช้ QR เดิม|Commande close. N’utilisez pas l’ancien QR.|Pedido cerrado. No uses el QR anterior.|Bestellung geschlossen. Alten QR nicht verwenden.
等待商家核对，请勿重复付款。可回复本消息附截图。|The seller is checking. Do not pay again.|ร้านกำลังตรวจ อย่าจ่ายซ้ำ|Vérification en cours. Ne repayez pas.|Verificando el pago. No repitas el pago.|Prüfung läuft. Nicht erneut zahlen.
店铺已确认到账，请等待交付。|Payment confirmed by seller. Await delivery.|ร้านยืนยันรับเงินแล้ว รอส่งมอบ|Paiement confirmé par le vendeur. Attendez la livraison.|Pago confirmado por la tienda. Espera la entrega.|Shop bestätigt Zahlung. Auf Lieferung warten.
订单已完成。|Order completed.|เสร็จสิ้นแล้ว|Commande terminée.|Pedido completado.|Bestellung abgeschlossen.
店铺回复|Seller reply|ร้านตอบ|Réponse du vendeur|Respuesta de la tienda|Antwort des Shops
请输入要转达的消息。|Enter your message.|เขียนข้อความ|Écrivez votre message.|Escribe tu mensaje.|Nachricht eingeben.
消息已转达。|Message sent.|ส่งข้อความแล้ว|Message envoyé.|Mensaje enviado.|Nachricht gesendet.
选择订单查看详情|Select an order|เลือกคำสั่งซื้อ|Choisir une commande|Elige un pedido|Bestellung wählen
暂无订单|No orders|ยังไม่มีคำสั่งซื้อ|Aucune commande|Sin pedidos|Keine Bestellungen
上一页|Previous|ก่อนหน้า|Précédent|Anterior|Zurück
下一页|Next|ถัดไป|Suivant|Siguiente|Weiter
商品已更新，请确认最新条件。|Product updated. Review the latest terms.|สินค้าเปลี่ยนแล้ว ตรวจเงื่อนไขล่าสุด|Produit modifié. Vérifiez les conditions.|Producto actualizado. Revisa las condiciones.|Produkt geändert. Bedingungen prüfen.
商品已下架或暂停接单，发送 /start 查看店铺。|Unavailable. Send /start to browse.|สินค้าไม่พร้อม ส่ง /start เพื่อดูร้าน|Indisponible. Envoyez /start.|No disponible. Envía /start.|Nicht verfügbar. /start senden.
订单状态已更新，旧操作失效。|Order updated. This action expired.|อัปเดตแล้ว ปุ่มเก่าใช้ไม่ได้|Commande modifiée. Action expirée.|Pedido actualizado. Acción caducada.|Bestellung aktualisiert. Aktion abgelaufen.
自行打开下单时的 Telegram 对话，输入 /orders。邮件不提供收款码、支付链接或收款账户。请勿按邮件付款。|Open the original Telegram chat yourself and type /orders. We never email QR codes, payment links or accounts. Never pay from email.|เปิดแชต Telegram เดิมเอง พิมพ์ /orders เราไม่ส่ง QR ลิงก์จ่ายเงินหรือบัญชีทางอีเมล อย่าจ่ายตามอีเมล|Ouvrez vous-même le chat Telegram initial et tapez /orders. Aucun QR, lien ou compte par e-mail. Ne payez jamais depuis un e-mail.|Abre el chat original de Telegram y escribe /orders. No enviamos QR, enlaces de pago ni cuentas por correo. Nunca pagues desde un correo.|Ursprünglichen Telegram-Chat selbst öffnen und /orders eingeben. Keine QR-Codes, Zahlungslinks oder Kontodaten per E-Mail. Nie per E-Mail zahlen.
请输入你自己的邮箱。验证后用于本店本单及后续订单的付款通知，输入 /forget 可清除后续授权。|Enter your email for payment reminders on this and future orders with this shop. Send /forget to opt out.|ใส่อีเมลเพื่อรับการแจ้งเตือนรายการนี้และครั้งหน้าที่ร้านนี้ ยกเลิกด้วย /forget|Votre e-mail servira aux rappels pour cette commande et les suivantes dans cette boutique. Arrêt via /forget.|Introduce tu correo para avisos de este pedido y futuros en esta tienda. Desactiva con /forget.|E-Mail für Erinnerungen zu dieser und künftigen Bestellungen im Shop eingeben. Mit /forget abmelden.
邮箱验证|Email verification|ยืนยันอีเมล|Vérification de l’adresse|Verificación de correo|E-Mail-Bestätigung
验证码有效期 10 分钟，非本人申请请忽略。|Valid for 10 minutes. Ignore if not requested.|ใช้ได้ 10 นาที หากไม่ได้ขอให้ข้าม|Valable 10 minutes. Ignorez si non demandé.|Válido 10 minutos. Ignora si no lo solicitaste.|10 Minuten gültig. Falls nicht angefordert, ignorieren.
请输入收到的 6 位验证码。|Enter the six-digit code.|ป้อนรหัส 6 หลัก|Saisissez les six chiffres.|Introduce el código de seis cifras.|Sechsstelligen Code eingeben.
邮箱已验证。|Email verified.|ยืนยันอีเมลแล้ว|Adresse vérifiée.|Correo verificado.|E-Mail bestätigt.
`);
add(`
Token 无效，请检查 BotFather 提供的密钥|Invalid token. Check BotFather.|โทเค็นไม่ถูกต้อง ตรวจสอบ BotFather|Jeton invalide. Vérifiez BotFather.|Token no válido. Revisa BotFather.|Ungültiges Token. BotFather prüfen.
该 Bot 已绑定，请在 Telegram 私聊发送 /manage。|Already connected. Send /manage privately.|ผูกแล้ว ส่ง /manage ในแชตส่วนตัว|Déjà lié. Envoyez /manage en privé.|Ya conectado. Envía /manage en privado.|Bereits verbunden. /manage im Privatchat senden.
此 Bot 已接入其他服务。请先在原服务解除托管。|Disconnect the bot from its current host first.|ยกเลิกบริการเดิมก่อน|Déconnectez d’abord le bot de son hébergeur actuel.|Desconecta primero el bot del servicio actual.|Bot zuerst vom bisherigen Dienst trennen.
请先处理未完成的订单|Finish open orders first.|จัดการออเดอร์ค้างก่อน|Traitez les commandes en cours.|Termina los pedidos abiertos.|Offene Bestellungen zuerst abschließen.
请输入完整的 Bot 用户名|Enter the full bot username.|ใส่ชื่อผู้ใช้บอตให้ครบ|Nom complet du bot requis.|Escribe el usuario completo del bot.|Vollständigen Bot-Nutzernamen eingeben.
会话过期，请从 Telegram 发送 /manage 重新进入|Session expired. Send /manage in Telegram.|เซสชันหมดอายุ ส่ง /manage ใน Telegram|Session expirée. Envoyez /manage dans Telegram.|Sesión caducada. Envía /manage en Telegram.|Sitzung abgelaufen. /manage in Telegram senden.
管理链接已过期，请重新发送 /manage|Link expired. Send /manage again.|ลิงก์หมดอายุ ส่ง /manage อีกครั้ง|Lien expiré. Renvoyez /manage.|Enlace caducado. Reenvía /manage.|Link abgelaufen. /manage erneut senden.
请求过于频繁，请稍后再试|Too many requests. Try later.|คำขอมากเกิน ลองใหม่ภายหลัง|Trop de demandes. Réessayez plus tard.|Demasiadas solicitudes. Inténtalo después.|Zu viele Anfragen. Später versuchen.
请填写收款账户显示名|Enter the name shown by the payment app.|ใส่ชื่อที่แสดงในแอปชำระเงิน|Indiquez le nom affiché dans l’appli de paiement.|Indica el nombre que muestra la app de pago.|Anzeigenamen der Zahlungs-App eingeben.
请补全商品资料|Complete the product details.|กรอกข้อมูลให้ครบ|Complétez la fiche produit.|Completa los datos del producto.|Produktdaten vervollständigen.
请填写有效的价格，最多两位小数|Enter a price with up to two decimals.|ใส่ราคาไม่เกินสองตำแหน่งทศนิยม|Prix à deux décimales maximum.|Precio con dos decimales como máximo.|Preis mit höchstens zwei Nachkommastellen eingeben.
商品版本已变化，请重新载入|Product changed. Reload.|สินค้าเปลี่ยน โปรดรีโหลด|Produit modifié. Rechargez.|Producto modificado. Recarga.|Produkt geändert. Neu laden.
旧码截图仍可能收款。不要用旧图，暂停订单也无法撤回已转出的款项。|Saved QR images may still work. Never pay from old images. Pausing cannot reverse a transfer.|QR ที่บันทึกไว้อาจยังใช้ได้ อย่าใช้ภาพเก่า การระงับไม่ย้อนการโอน|Un ancien QR peut encore fonctionner. Ne le réutilisez pas. La suspension n’annule pas un virement.|Un QR guardado puede seguir activo. No uses capturas anteriores. La pausa no revierte transferencias.|Gespeicherte QR-Codes können gültig bleiben. Alte Bilder nicht nutzen. Pausieren macht Überweisungen nicht rückgängig.
`);
add(`
暂未联系到店铺，请稍后查询订单|Seller unreachable. Check the order later.|ติดต่อร้านไม่ได้ โปรดตรวจออเดอร์ภายหลัง|Vendeur injoignable. Vérifiez la commande plus tard.|Tienda no disponible. Revisa el pedido luego.|Shop nicht erreichbar. Bestellung später prüfen.
误报或信息不符，暂停付款|Mistake or mismatch · Pause payment|แจ้งผิดหรือข้อมูลไม่ตรง หยุดจ่าย|Erreur ou écart · Suspendre|Error o diferencia · Pausar pago|Fehler oder Abweichung · Zahlung stoppen
付款资料不完整，请勿付款。|Missing payment details. Do not pay.|ข้อมูลไม่ครบ อย่าจ่าย|Informations incomplètes. Ne payez pas.|Faltan datos. No pagues.|Daten unvollständig. Nicht zahlen.
付款资料不完整。|Payment details incomplete.|ข้อมูลชำระเงินไม่ครบ|Données de paiement incomplètes.|Datos de pago incompletos.|Zahlungsdaten unvollständig.
店铺暂停接单，已有订单可发送 /orders 查看。|Orders paused. Use /orders for existing orders.|ร้านหยุดรับชั่วคราว ดูออเดอร์เดิมด้วย /orders|Commandes suspendues. Consultez /orders.|Pedidos pausados. Consulta /orders.|Bestellpause. Bestehende Bestellungen mit /orders prüfen.
欢迎，选择商品了解详情。|Choose a product to see details.|เลือกสินค้าเพื่อดูรายละเอียด|Choisissez un produit.|Elige un producto.|Produkt auswählen.
店铺筹备中，请稍后再来。|Shop not open yet. Try later.|ร้านยังไม่เปิด โปรดลองใหม่|Boutique en préparation. Revenez plus tard.|Tienda en preparación. Vuelve más tarde.|Shop noch nicht geöffnet. Später versuchen.
店铺筹备中。|Shop not open yet.|ร้านยังไม่เปิด|Boutique en préparation.|Tienda en preparación.|Shop noch nicht geöffnet.
找不到此订单。|Order not found.|ไม่พบออเดอร์|Commande introuvable.|Pedido no encontrado.|Bestellung nicht gefunden.
订单已结束。|Order closed.|ปิดออเดอร์แล้ว|Commande close.|Pedido cerrado.|Bestellung geschlossen.
无效操作。|Action unavailable.|ทำรายการไม่ได้|Action indisponible.|Acción no disponible.|Aktion nicht verfügbar.
数量应为 1 至 999 的整数。|Enter a whole number between 1 and 999.|ป้อนจำนวนเต็ม 1 ถึง 999|Nombre entier de 1 à 999 requis.|Introduce un entero de 1 a 999.|Ganze Zahl von 1 bis 999 eingeben.
订单有更新，请用 /orders 查看最新状态。|Order changed. Check /orders.|ออเดอร์เปลี่ยนแล้ว ดู /orders|Commande modifiée. Consultez /orders.|Pedido actualizado. Usa /orders.|Bestellung aktualisiert. /orders prüfen.
订单已更新，请从 /orders 查看。|Order updated. Check /orders.|อัปเดตแล้ว ดู /orders|Commande actualisée. Voir /orders.|Pedido actualizado. Revisa /orders.|Bestellung aktualisiert. /orders prüfen.
订单已更新，请重新操作。|Order changed. Try again.|ออเดอร์เปลี่ยน ลองใหม่|Commande modifiée. Réessayez.|Pedido actualizado. Inténtalo de nuevo.|Bestellung geändert. Erneut versuchen.
本次提交已失效，发送 /orders 查看订单。|Submission expired. Check /orders.|หมดเวลาแล้ว ตรวจ /orders|Envoi expiré. Voir /orders.|Envío caducado. Consulta /orders.|Aktion abgelaufen. /orders prüfen.
已处理或商品已更新，请重新查看 /orders 或 /start。|Already processed or product updated. Check /orders or /start.|ดำเนินการแล้วหรือสินค้าเปลี่ยน ดู /orders หรือ /start|Déjà traité ou produit modifié. Voir /orders ou /start.|Procesado o producto modificado. Usa /orders o /start.|Schon bearbeitet oder Produkt geändert. /orders oder /start prüfen.
请先从 /start 选商品，或用 /orders 选择需要回复的订单。|Choose a product with /start or an order with /orders.|เลือกสินค้าด้วย /start หรือออเดอร์ด้วย /orders|Choisissez un produit avec /start ou une commande avec /orders.|Elige un producto con /start o un pedido con /orders.|Produkt über /start oder Bestellung über /orders wählen.
无法关联原消息，请从 /orders 选择订单。|Choose the order from /orders to reply.|เลือกจาก /orders เพื่อตอบ|Choisissez la commande dans /orders.|Elige el pedido en /orders.|Bestellung unter /orders wählen.
请使用文字或照片。|Send text or a photo.|ส่งข้อความหรือรูป|Envoyez du texte ou une photo.|Envía texto o foto.|Text oder Foto senden.
请输入邮箱或验证码，不要引用消息。发送 /cancel 可退出。|Send the email or code without quoting. Exit with /cancel.|ส่งอีเมลหรือรหัสโดยไม่อ้างข้อความ ออกด้วย /cancel|Envoyez l’adresse ou le code sans citation. Quittez avec /cancel.|Envía correo o código sin citar. Sal con /cancel.|E-Mail oder Code ohne Zitat senden. Abbruch mit /cancel.
请检查邮箱地址。|Check your email address.|ตรวจอีเมล|Vérifiez l’adresse.|Verifica tu dirección.|E-Mail-Adresse prüfen.
验证码不正确或已过期。|Code invalid or expired.|รหัสผิดหรือหมดอายุ|Code incorrect ou expiré.|Código incorrecto o caducado.|Code falsch oder abgelaufen.
邮件服务未启用。|Email disabled.|ปิดอีเมลอยู่|E-mail désactivé.|Correo desactivado.|E-Mail deaktiviert.
验证邮件暂不可用，请换一个地址。|Try a different email address.|ลองอีเมลอื่น|Essayez une autre adresse.|Prueba otra dirección.|Andere Adresse versuchen.
验证邮件未发出，请稍后再试。|Verification failed. Try later.|ส่งอีเมลไม่สำเร็จ ลองใหม่ภายหลัง|Échec de l’envoi. Réessayez plus tard.|Envío fallido. Inténtalo luego.|Versand fehlgeschlagen. Später versuchen.
已解除后续订单的邮箱授权。|Email reminders disabled for future orders.|ปิดอีเมลสำหรับออเดอร์ถัดไปแล้ว|Rappels désactivés pour les prochaines commandes.|Avisos desactivados para próximos pedidos.|E-Mail für künftige Bestellungen deaktiviert.
`);
