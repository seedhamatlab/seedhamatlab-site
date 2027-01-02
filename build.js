/*  सीधा मतलब — static site builder
 *  data/posts.json  ->  dist/  (index, per-post pages, sitemap, robots)
 *  Koi dependency nahi. Chalane ke liye:  node build.js
 */

const fs = require("fs");
const path = require("path");

const SITE = {
  url: "https://seedhamatlab.com",
  name: "सीधा मतलब",
  nameEn: "Seedha Matlab",
  tagline: "संदिग्ध message, बैंक में कटा पैसा, बीमा या EPFO का अटका हक़ — हर जवाब के नीचे सरकारी स्रोत का लिंक, ताकि आप ख़ुद जाँच सकें।",
  eyebrow: "Info Desk · India",
  instagram: "", // Instagram handle abhi nahi hai — link yahan daalein tabhi footer me dikhega
  x: "https://x.com/seedhamatlab",
  youtube: "https://www.youtube.com/@seedhamatlab",
  whatsapp: "https://whatsapp.com/channel/0029Vb9DXQb3gvWW4lRkkq3r",
  email: "hello@seedhamatlab.com",
  // Cloudflare Web Analytics "automatic setup" se chalu hai — Cloudflare khud beacon
  // lagata hai. ISE KHAALI HI RAHNE DIJIYE, warna gintee do baar hogi.
  cfAnalytics: "",
  ga4: "G-D69S4RQ299",
};

const HELP_URLS = {
  cyber: "https://cybercrime.gov.in",
  bank: "https://cms.rbi.org.in",
  consumer: "https://consumerhelpline.gov.in",
};
const INDEXNOW_KEY = "bc0204fc3dc4e9c9b74d6e7a6e3677a4";

const LOGO = `${SITE.url}/icons/sm-512.png`;

const CATS = {
  scam: { name: "साइबर स्कैम", label: "Cyber Scam", v: "--c-scam" },
  bank: { name: "बैंकिंग / RBI", label: "Banking / RBI", v: "--c-bank" },
  consumer: { name: "उपभोक्ता अधिकार", label: "Consumer Rights", v: "--c-consumer" },
  insurance: { name: "बीमा / IRDAI", label: "Insurance / IRDAI", v: "--c-insurance" },
  epfo: { name: "EPFO / सैलरी", label: "EPFO / Salary", v: "--c-epfo" },
  invest: { name: "निवेश / SEBI", label: "Investing / SEBI", v: "--c-invest" },
  editorial: { name: "संपादकीय", label: "Editorial", v: "--c-editorial" },
  staff: { name: "बैंक कर्मचारी", label: "Bank Staff", v: "--c-staff" },
  world: { name: "विश्व अर्थव्यवस्था", label: "World Economy", v: "--c-world" },
};
const SEV = { alert: "Alert", right: "Your Rights", info: "Info" };
// Small, article-specific decision cards. These are typographic illustrations, not evidence.
const CARDS = {
  "karz-badhat-aur-grahak-ki-dar-january-2027": { label: "EDITORIAL", icon: "✎", headline: "दर बढ़ी तो किस्त कितनी बढ़ेगी?", points: ["KFS की मद 7 में देखें", "किस्त की रकम और संख्या पर असर", "हमारी राय: मंज़ूरी पत्र में भी दर के पास लिखें"] },
  "floating-rate-savings-bond-byaj-january-june-2027": { label: "RBI", icon: "₹", headline: "फ्लोटिंग रेट सेविंग्स बॉन्ड पर 8.05% सालाना ब्याज बरकरार", points: ["1 जनवरी से 30 जून 2027 तक", "ब्याज 1 जुलाई 2027 को मिलेगा", "बॉन्ड के काग़ज़ों में खाता नंबर जाँचें"] },
  "udgam-2-40-bank-lavaris-jama-january-2027": { label: "RBI", icon: "₹", headline: "UDGAM पर अब 40 बैंकों की लावारिस जमा खोजें", points: ["पुरानी पासबुक पर बैंक का नाम देखें", "udgam.rbi.org.in पर जमा खोजें", "रकम का दावा उसी बैंक से करें"] },
  "rbi-10-20-100-rupaye-note-january-2027": { label: "RBI", icon: "₹", headline: "₹10, ₹20 और ₹100 के पुराने नोट चलते रहेंगे", points: ["तीनों नोटों का डिज़ाइन वही रहेगा", "₹10 और ₹20 का काग़ज़ थोड़ा मोटा होगा", "₹100 पर वार्निश की हल्की चमक दिखेगी"] },
  "beema-grahak-sudhaar-prastav-irdai-january-2027": { label: "IRDAI", icon: "₹", headline: "बीमा ग्राहकों के लिए तीन प्रमुख प्रस्ताव", points: ["पॉलिसी की शर्तें सरल भाषा में", "ख़ारिज क्लेम की समीक्षा समिति करे", "बीमा भरोसा पर कई भाषाओं में शिकायत"] },
  "stand-up-india-january-2027": { label: "स्टैंड-अप इंडिया", icon: "₹", headline: "जनवरी 2027 में शुरुआत प्रस्तावित", points: ["नया उद्यम शुरू करने के लिए कर्ज़", "₹10 लाख से ज़्यादा और ₹1 करोड़ तक", "आवेदन की तारीख़ नहीं बताई गई"] },
  "bank-karz-badhat-rbi-november-2026": { label: "RBI · नवंबर 2026", icon: "₹", headline: "गैर-खाद्य बैंक कर्ज़ एक साल में 20.1% बढ़ा", points: ["पिछले साल बढ़त 11.4% थी", "सेवाओं में 25.1%, उद्योग में 19.9%", "खेती और जुड़े कामों में 18.0%, व्यक्तिगत कर्ज़ में 15.9%"] },
  "1-january-2027-se-kya-badlega": { label: "1 जनवरी 2027", icon: "₹", headline: "नए साल में पाँच बदलाव", points: ["गलत बिक्री साबित होने पर पूरी रकम वापस", "वसूली का समय सुबह 8 से शाम 7", "नया messaging खाता SIM से जुड़ेगा"] },
  "bank-karz-fd-ausat-dar-rbi-december-2026": { label: "RBI · ब्याज दरें", icon: "₹", headline: "नवंबर में नई FD की औसत दर 5.94%", points: ["नए कर्ज़ की औसत दर 8.54%", "दिसंबर में एक साल की MCLR का median 8.76%", "FD से पहले दो-तीन बैंकों की दरें मिलाएँ"] },
  "sgb-2018-19-series-iv-bhugtaan-1-january-2027": { label: "SGB 2018-19 Series IV", icon: "₹", headline: "अंतिम भुगतान ₹12,354 प्रति यूनिट", points: ["1 जनवरी 2027 को आठ साल पूरे", "10 यूनिट के ₹1,23,540", "आख़िरी ब्याज अलग से मिलेगा"] },
  "bank-galat-bikri-niyam-1-january-2027": { label: "RBI", icon: "₹", headline: "गलत बिक्री साबित होने पर पूरी रकम वापस", points: ["1 जनवरी 2027 से नियम लागू", "हर product के लिए अलग सहमति", "ज़रूरी बीमा की कंपनी आप चुनें"] },
  "chhoti-bachat-byaj-dar-january-march-2027": { label: "छोटी बचत", icon: "₹", headline: "जनवरी से मार्च 2027 तक ब्याज दरें वही", points: ["पीपीएफ 7.1%", "सुकन्या समृद्धि 8.2%", "वरिष्ठ नागरिक बचत योजना 8.2%"] },
  "rbi-jurmana-karnataka-sahkari-bank-29-december-2026": { label: "RBI", icon: "₹", headline: "कर्नाटक के चार सहकारी बैंकों पर जुर्माना", points: ["कुल 65 लाख रुपये", "बेलगावी के बैंक में कर्ज़ मंज़ूर करने में चूक", "तीन बैंकों ने समय पर दस्तावेज़ नहीं दिए"] },
  "up-nishkriya-bank-khaate-rajya-sabha-jawab-2026": { label: "उत्तर प्रदेश", icon: "₹", headline: "पुराने खाते का पैसा कैसे खोजें?", points: ["पासबुक में बैंक का नाम देखें", "बिना दावे की रकम उद्गम पर खोजें", "दावा अपने बैंक में करें"] },
  "atal-pension-yojana-kist-khaata-lok-sabha-jawab-2026": { label: "अटल पेंशन योजना", icon: "₹", headline: "किस्त छूटने से खाता बंद नहीं होता", points: ["रकम शून्य होने तक रखरखाव और दूसरे शुल्क कटते रहेंगे", "बकाया किस्तें और ब्याज चुकाएँ", "मौजूदा ग्राहक 1800-889-1030 पर फ़ोन करें"] },
  "bank-kyc-update-ghar-baithe-rajya-sabha-jawab-2026": { label: "बैंक केवाईसी", icon: "₹", headline: "घर बैठे कब दे सकते हैं स्वघोषणा?", points: ["जानकारी वही है या सिर्फ़ पता बदला है", "बैंक के ऐप या नेट बैंकिंग से घोषणा दें", "पत्र से भी घोषणा कर सकते हैं"] },
  "gaon-bank-shakha-staff-khaali-pad-rajya-sabha-2026": { label: "बैंक कर्मचारी", icon: "₹", headline: "सरकारी बैंकों की ग्रामीण शाखाओं में 12,198 पद खाली", points: ["30,402 ग्रामीण शाखाएँ", "1,65,896 कर्मचारियों की ज़रूरत", "1,53,698 कर्मचारी काम पर थे"] },
  "eps-nyoonatam-pension-unchi-pension-lok-sabha-jawab-2026": { label: "EPS", icon: "₹", headline: "न्यूनतम पेंशन अभी 1,000 रुपये महीना", points: ["बढ़ोतरी की रकम या तारीख नहीं बताई", "ऊँची पेंशन के 1,53,668 पीपीओ जारी", "6,595 पीपीओ बाकी थे"] },
  "gold-loan-aur-sona-notice-nbfc-lok-sabha-jawab-2026": { label: "Gold Loan", icon: "₹", headline: "गोल्ड लोन पर और सोना माँगने का नोटिस", points: ["नियम बदलने का प्रस्ताव नहीं", "कर्ज़दार को समय देने की सलाह", "नीलामी आख़िरी रास्ता हो"] },
  "kisan-karz-maafi-kcc-byaj-lok-sabha-jawab-2026": { label: "KCC", icon: "₹", headline: "केंद्र के पास किसान कर्ज़ माफ़ी का कोई प्रस्ताव नहीं", points: ["3 लाख रुपये तक ब्याज में राहत", "सालाना ब्याज 7%", "3 लाख रुपये तक का कर्ज़ समय पर चुकाएँ तो 4%"] },
  "rbi-jurmana-sahkari-bank-28-december-2026": { label: "RBI", icon: "₹", headline: "चार सहकारी बैंकों और एक कंपनी पर जुर्माना", points: ["कुल 37.10 लाख रुपये", "दो बैंकों में केवाईसी से जुड़ी चूक", "ग्राहकों को कोई निर्देश नहीं"] },
  "online-bond-vigyapan-sebi-niyam-8-april-2027": { label: "SEBI", icon: "₹", headline: "बॉन्ड पर तय रिटर्न की गारंटी नहीं", points: ["8 अप्रैल 2027 से विज्ञापन के नए नियम", "सबसे ऊँची दर को उभार नहीं सकेंगे", "रेटिंग की तारीख भी देखें"] },
  "jio-allianz-general-insurance-irdai-registration-29-december-2026": { label: "IRDAI", icon: "₹", headline: "जियो आलियांज़ को सामान्य बीमा के लिए पंजीकरण मिला", points: ["29 दिसंबर 2026 को फ़ैसला", "देश में अब 30 सामान्य बीमा कंपनियाँ", "बिक्री की तारीख नहीं बताई"] },
  "bima-asba-premium-rokna-30-din-irdai-december-2026": { label: "IRDAI", icon: "₹", headline: "प्रीमियम रोकने की यूपीआई अनुमति की वैधता कितनी है?", points: ["सेहत की जाँच हो तो 30 दिन तक", "बाकी मामलों में 14 दिन तक", "आखिरी तारीख लिखित में पूछें"] },
  "sarkari-karz-yojana-rbi-ek-paripatra-29-december-2026": { label: "RBI", icon: "₹", headline: "चार सरकारी कर्ज़ योजनाओं का एक परिपत्र", points: ["24 पुराने परिपत्र वापस", "R139 हर तिमाही", "R007 हर वित्त वर्ष"] },
  "videshi-mudra-shulk-website-rbi-15-january-2027": { label: "RBI", icon: "₹", headline: "विदेश पैसा भेजने समेत सीमा पार लेनदेन का शुल्क", points: ["15 जनवरी 2027 तक वेबसाइट पर", "ज़रूरी कागज़ और समय भी देखें", "शिकायत कहाँ करें"] },
  "mule-khaata-cyber-thagi-lok-sabha-jawab-december-2026": { label: "LOK SABHA", icon: "!", headline: "36.13 लाख म्यूल खातों की जानकारी", points: ["पहले स्तर के खाते", "30 नवंबर 2026 तक", "साइबर ठगी की हेल्पलाइन 1930"] },
  "ibps-clerk-csa-xvi-riktiyan-23-december-2026": { label: "IBPS", icon: "i", headline: "क्लर्क भर्ती की अनुमानित रिक्तियाँ", points: ["देश भर में 14,353", "उत्तर प्रदेश में 2,299", "बिहार में 655"] },
  "avaidh-loan-app-shikayat-lok-sabha-jawab-december-2026": { label: "LOK SABHA", icon: "!", headline: "अवैध लोन ऐप की शिकायतें", points: ["31 अक्टूबर 2026 तक 66,772", "पूरे 2025 में 54,771", "साइबर हेल्पलाइन 1930"] },
  "edli-daave-2025-26-lok-sabha-jawab": { label: "EDLI", icon: "₹", headline: "पीएफ़ के बीमे के दावे 2025-26 में", points: ["97,339 दावे आए", "78,511 दावे निपटे", "19,426 दावे खारिज हुए"] },
  "beema-company-guarantee-fund-lok-sabha-jawab-2026": { label: "LOK SABHA", icon: "?", headline: "बीमा कंपनी बंद हो तो क्या सुरक्षा है?", points: ["अलग गारंटी फंड का फ़िलहाल कोई प्रस्ताव नहीं", "जीवन बीमा की रकम अलग कोष में", "हर हाल में पूरी रकम मिलने की गारंटी नहीं दी गई"] },
  "sarkari-bank-cyber-taiyari-dfs-baithak-28-december-2026": { label: "DFS", icon: "₹", headline: "सरकारी बैंकों को वित्त मंत्रालय की सलाह", points: ["साइबर सुरक्षा की तैयारी जाँचें", "गारंटी के लंबित दावों के कागज़ पूरे करें", "सभी क्षेत्रों में कर्ज़ का प्रवाह सामान्य रखें"] },
  "iip-november-2026-udyog-utpadan": { label: "IIP", icon: "%", headline: "नवंबर 2026 में औद्योगिक उत्पादन 2.8% बढ़ा", points: ["नवंबर 2025 से तुलना", "विनिर्माण में 2.8% की बढ़त", "खनन में 4.7% की गिरावट"] },
  "bank-shikayat-rbi-masauda-sujhav-1-january-2027": { label: "RBI", icon: "?", headline: "बैंक में शिकायत पर आरबीआई का मसौदा", points: ["अभी नया नियम नहीं", "फ़ोन पर तुरंत पावती का प्रस्ताव", "1 जनवरी 2027 तक सुझाव दें"] },
  "beema-agent-commission-irdai-samiti-31-december-2026": { label: "IRDAI", icon: "₹", headline: "बीमा एजेंट के कमीशन पर सीमा का प्रस्ताव", points: ["अभी नया नियम नहीं बना है", "समिति को 31 जनवरी 2027 तक रिपोर्ट देनी है", "प्रीमियम पर असर तय नहीं है"] },
  "bandhan-bank-cyber-ghatna-28-december-2026": { label: "BANK", icon: "₹", headline: "बंधन बैंक ने साइबर घटना की सूचना दी", points: ["28 दिसंबर को पता चला", "बैंक के मुताबिक़ सेवाएँ जारी रहीं", "ग्राहकों के डेटा या पैसे पर असर का ज़िक्र नहीं"] },
  "27-september-gairhaazri-leave-ufbu-iba-2026": { label: "BANK STAFF", icon: "₹", headline: "27 सितंबर की ग़ैरहाज़िरी पर विवाद", points: ["उस दिन रविवार था", "बिना वेतन की छुट्टी पर यूएफ़बीयू को आपत्ति", "फ़ैसला वापस लेने की माँग"] },
  "purani-pension-aathva-vetan-aayog-lok-sabha-jawab-2026": { label: "PENSION", icon: "₹", headline: "पुरानी पेंशन पर केंद्र का जवाब", points: ["केंद्रीय कर्मचारियों के लिए बहाली का प्रस्ताव विचार में नहीं", "आठवाँ वेतन आयोग पेंशन पर भी सिफ़ारिशें देगा", "पहले से रिटायर लोगों के लाभ पर जवाब साफ़ नहीं"] },
  "rbi-report-2025-26-bank-npa": { label: "RBI", icon: "₹", headline: "बैंकों के कुल कर्ज़ में कितना पैसा फँसा था?", points: ["अनुसूचित वाणिज्यिक बैंकों का GNPA", "मार्च 2026 के अंत में 1.7 प्रतिशत", "सितंबर 2026 के अंत में 1.5 प्रतिशत"] },
  "purani-gaadi-dealer-naye-niyam-2027": { label: "FORM 29C", icon: "?", headline: "डीलर से गाड़ी कब तक वापस ले सकेंगे?", points: ["मंत्रालय के मुताबिक़ 1 जनवरी 2027 से नए नियम", "फ़ॉर्म 29C जमा करने से 10 दिन तक", "इस बीच डीलर भी नहीं बदल सकेगा"] },
  "loan-app-shikayat-2026-lok-sabha-jawab": { label: "LOAN APP", icon: "?", headline: "लोन ऐप किस संस्था से जुड़ा है?", points: ["आरबीआई की सूची में जाँचें", "संपर्कों की सूची की अनुमति न दें", "साइबर अपराध की शिकायत के लिए 1930"] },
  "sbi-data-dark-web-4280-grahak-lok-sabha-jawab": { label: "SBI", icon: "?", headline: "डार्क वेब पर रिकॉर्ड मिलने से कितने ग्राहक प्रभावित हुए?", points: ["एसबीआई के मुताबिक़ 4,280 ग्राहक", "बैंक ने उन्हें सीधे सूचना दी", "कौन सी जानकारी मिली, जवाब में नहीं बताया गया"] },
  "cyber-thagi-ruka-paisa-money-restoration-portal": { label: "CYBER FRAUD", icon: "₹", headline: "ठगी का रुका पैसा वापस कैसे माँगें?", points: ["रकम पर रोक और वापसी अलग हैं", "मनी रेस्टोरेशन पोर्टल पर आवेदन करें", "वापसी का औसत समय नहीं बताया गया"] },
  "messaging-app-sim-binding-1-january-2027": { label: "SIM BINDING", icon: "?", headline: "मैसेजिंग ऐप किस SIM की जाँच करेगा?", points: ["खाते में दर्ज नंबर की SIM", "मंत्रालय के मुताबिक़ 1 जनवरी से नए खाते में बाइंडिंग ज़रूरी", "कंप्यूटर में SIM की ज़रूरत नहीं"] },
  "innovative-co-operative-bank-delhi-rok-april-2027": { label: "RBI", icon: "₹", headline: "दिल्ली के इनोवेटिव बैंक से कितने पैसे निकाल सकते हैं?", points: ["सभी खाते मिलाकर ₹35,000 तक", "पाबंदियाँ तीन महीने बढ़ीं, समीक्षा संभव", "लाइसेंस रद्द नहीं हुआ"] },
  "motor-vehicle-bill-2026-licence-points-challan": { label: "ROAD LAW BILL", icon: "!", headline: "Licence पर points, challan की online सुनवाई?", points: ["लोकसभा में पेश, 28 दिसंबर", "अभी क़ानून नहीं", "Medical certificate 60 से"] },
  "debit-hold-niyam-abhi-lagu-karein": { label: "EDITORIAL", icon: "✎", headline: "खाता रुका तो वजह बताइए", points: ["नियम 1 जुलाई 2027 से", "bank चाहे तो पहले भी", "हमारी राय: अभी से शुरू हो"] },
  "gold-bond-samay-se-pehle-january-2027": { label: "GOLD BOND", icon: "SGB", headline: "समय से पहले लौटाने की आख़िरी तारीख़?", points: ["जनवरी 2027 में सात क़िस्तें", "पहली आख़िरी तारीख़ 28 दिसंबर", "लौटाने पर tax छूट नहीं"] },
  "gst-sanshodhan-bill-2026-chhote-dukandar": { label: "GST BILL", icon: "₹", headline: "₹10,000 से कम tax पर notice नहीं?", points: ["संसद से पास, 28 दिसंबर", "अभी क़ानून नहीं", "1 अप्रैल 2027 से लागू होना है"] },
  "beema-karmchari-vetan-sanshodhan-2027": { label: "WAGE REVISION", icon: "₹", headline: "बीमा कर्मचारी: वेतन संशोधन", points: ["पिछला: 1 अगस्त 2022 से", "LIC 17%, छह कंपनियाँ 12.41%", "अगली तारीख़ की घोषणा नहीं मिली"] },
  "sarkari-bank-merger-sansad-jawab-2026": { label: "PSB MERGER", icon: "?", headline: "सरकारी bank का merger?", points: ["फ़िलहाल कोई प्रस्ताव नहीं", "राज्यसभा, 22 दिसंबर 2026", "गाँव-क़स्बे की शाखा: 96% staff"] },
  "debit-hold-rbi-niyam-2027": { label: "DEBIT HOLD", icon: "7", headline: "Debit hold का नया नियम", points: ["ग्राहक को जवाब के लिए 7 दिन", "जवाब मिलने के 7 दिन में फ़ैसला", "1 जुलाई 2027 से लागू"] },
  "bank-cyber-ghatna-grahak-ko-suchna": { label: "EDITORIAL", icon: "✎", headline: "ग्राहक को सबसे पहले पता चले", points: ["RBI को 6 घंटे में सूचना", "ग्राहक के लिए समय-सीमा नहीं मिली", "link नहीं, app ख़ुद खोलें"] },
  "cbi-builder-bank-63-adhikari-aaropatra": { label: "CBI", icon: "63", headline: "Home loan मामले: 63 अधिकारियों पर आरोपपत्र", points: ["26 मामलों में आरोपपत्र", "30 वरिष्ठ, 25 मध्यम, 8 कनिष्ठ", "आरोप है, दोष साबित नहीं"] },
  "itr-31-december-2026-aakhri-tareekh": { label: "AY 2026-27", icon: "₹", headline: "ITR छूट गई? अब क्या करें?", points: ["पात्र हों तो ITR-U भर सकते हैं", "सुधार 31 मार्च 2027 तक या कर निर्धारण तक, जो पहले हो", "सुधार की फ़ीस ₹1,000 या ₹5,000"] },
  "swasthya-bima-claim-kharij-2026": { label: "HEALTH CLAIM", icon: "+", headline: "Claim ख़ारिज हो तो रुकिए मत", points: ["2025-26: करीब 31.08 लाख claim ख़ारिज", "कंपनी को 14 दिन में हल देना है", "बीमा लोकपाल: कोई फ़ीस नहीं"] },
  "duniya-byaj-dar-december-2026": { label: "EDITORIAL", icon: "✎", headline: "दुनिया में ब्याज क्यों बढ़ रहा है?", points: ["RBI: 6.00%", "अमेरिका, यूरोज़ोन, जापान: 0.25 बढ़ा", "EMI और FD पर असर"] },
  "bank-board-karmchari-director-bill-2026": { label: "BILL", icon: "B", headline: "Bank board: कर्मचारी director का पद", points: ["आज का क़ानून: कर्मचारी और अधिकारी director का एक-एक पद", "Bill की नई सूची: दोनों पद नहीं", "अभी Bill है, क़ानून नहीं"] },
  "paanch-din-banking-sthiti": { label: "STATUS", icon: "5", headline: "5-day banking कहाँ तक पहुँचा", points: ["2015 से: दूसरा और चौथा शनिवार छुट्टी", "सरकार (सितंबर 2026): माँग पर विचार जारी", "समिति की पहली बैठक: 12 नवंबर 2026"] },
  "videshi-sampatti-fast-ds-31-december": { label: "FAST-DS 2026", icon: "₹", headline: "Form 1 अब 31 जनवरी 2027 तक", points: ["विदेशी संपत्ति या कमाई की घोषणा", "कर के लिए नहीं दिखाई तो कुल 60%", "सिर्फ़ बताना रह गया तो ₹1 लाख फ़ीस"] },
  "bank-cyber-ghatna-december-2026": { label: "CYBER ALERT", icon: "!", headline: "9 बैंकों की cyber सुरक्षा संबंधी सूचनाएँ", points: ["खाते के लेनदेन देखिए", "अनजान लेनदेन: तुरंत bank और 1930", "OTP, PIN, CVV किसी को नहीं"] },
  "upi-atm-fail-100-rupaye-roz": { label: "\u20b9100 ROZ", icon: "₹", headline: "पैसा कटा, पर पहुँचा नहीं?", points: ["UPI, IMPS transfer: अगले दिन तक", "ATM, दुकान: 5 दिन तक", "उसके बाद ₹100 रोज़"] },
  "loan-app-block-karna-kaafi-nahi": { label: "EDITORIAL", icon: "✎", headline: "Store की जाँच और मज़बूत हो", points: ["Contacts की पहुँच न दें", "RBI की सूची में नाम मिलाएँ", "धमकी पर चुप न रहें"] },
  "sahara-refund-december-2026": { label: "REFUND", icon: "₹", headline: "दावा सिर्फ़ सरकारी portal पर", points: ["नया दावा: mocrefund", "अटका दावा: mocresubmit", "Link message से न खोलें"] },
  "loan-vasooli-agent-naye-niyam-2027": { label: "KNOW YOUR RIGHT", icon: "✓", headline: "Recovery agent आए तो?", points: ["सुबह 8 से शाम 7; बाहर सिर्फ़ आपकी साफ़ इजाज़त से", "पहचान पत्र और letter माँगें", "रसीद ज़रूर लें"] },
  "america-gdp-july-september-2026": { label: "WORLD ECONOMY", icon: "↗", headline: "4.3% का सही मतलब", points: ["सालाना दर है", "तीन महीने में 1.0%", "भारत से सीधे न मिलाएँ"] },
  "farzi-loan-app-shikayat-2026": { label: "SCAM ALERT", icon: "!", headline: "Loan app असली है या नहीं?", points: ["RBI की सूची में नाम देखें", "Contacts की पहुँच न दें", "धमकी मिले, तो शिकायत करें"] },
  "sebi-kyc-niyam-24-december": { label: "RULE UPDATE", icon: "✓", headline: "Demat KYC में क्या बदला?", points: ["PAN और Aadhaar में नाम मिलाएँ", "अनजान link से बचें", "OTP किसी को न दें"] },
  "call-par-otp": { label: "CALL ALERT", icon: "☎", headline: "Call पर OTP माँगा?", points: ["OTP न बताएं", "Call काटें", "Official number पर पुष्टि"] },
  "cibil-galat-entry": { label: "KNOW YOUR RIGHT", icon: "✓", headline: "Report में गलत entry?", points: ["30 दिन में निपटारा", "देरी पर ₹100 रोज़", "फिर RBI Ombudsman"] },
  "online-fraud-kya-kare": { label: "EMERGENCY GUIDE", icon: "!", headline: "Fraud ho gaya?", points: ["Bank को तुरंत बताएं", "वित्तीय ठगी में 1930 पर call करें", "लेन-देन का ब्योरा और सबूत रखें"] },
  "digital-arrest": { label: "SCAM ALERT", icon: "✦", headline: "Video call पर arrest?", points: ["Call काटें", "पैसे या OTP न दें", "1930 पर report करें"] },
  "golden-hour-3-din": { label: "QUICK ACTION", icon: "↗", headline: "पैसे कटे? अभी ये करें", points: ["Bank को तुरंत बताएं", "Complaint number रखें", "Cyber fraud: 1930"] },
  "free-look-30-din": { label: "KNOW YOUR RIGHT", icon: "✓", headline: "Life/health policy: 30-day free look", points: ["1 साल+ की जीवन या नई व्यक्तिगत स्वास्थ्य पॉलिसी", "Document मिलने से 30 दिन", "Claim न किया हो तो रद्द"] },
  "epf-e-nomination": { label: "FAMILY CHECK", icon: "◎", headline: "EPF nominee check करें", points: ["Official member portal", "Details verify करें", "e-nomination पूरा करें"] },
  "consumer-1915": { label: "CONSUMER HELP", icon: "→", headline: "Product में problem?", points: ["Seller से लिखित बात", "Proof संभालकर रखें", "NCH: 1915"] },
  "fake-customer-care": { label: "NUMBER CHECK", icon: "☎", headline: "Search वाला helpline?", points: ["Ad number पर भरोसा नहीं", "Official site से number", "Screen share कभी नहीं"] },
  "electricity-kyc-apk": { label: "LINK ALERT", icon: "⚡", headline: "बिजली KYC का APK?", points: ["APK install न करें", "Bill official route से check", "Suspicious message report"] },
  "upi-pin-refund": { label: "UPI SAFETY", icon: "₹", headline: "Refund लेने को PIN?", points: ["Receive ≠ PIN", "QR scan से payment", "App में amount देखें"] },
  "boss-whatsapp-payment": { label: "VERIFY FIRST", icon: "↗", headline: "Boss ने payment कहा?", points: ["अलग से call करें", "Attachment न चलाएं", "Linked devices check"] },
  "task-job-scam": { label: "JOB SCAM", icon: "✦", headline: "Task के लिए पैसे?", points: ["Job offer verify", "Top-up न करें", "Chat proof रखें"] },
  "trai-sim-threat": { label: "CALL ALERT", icon: "☎", headline: "TRAI SIM बंद करेगा?", points: ["Call काटें", "Operator से check", "Chakshu report"] },
  "fake-echallan": { label: "LINK CHECK", icon: "→", headline: "E-challan SMS आया?", points: ["Link पर न जाएं", "Official portal खोलें", "Payment से पहले verify"] },
  "report-suspect": { label: "REPORT GUIDE", icon: "✓", headline: "सिर्फ suspect message?", points: ["URL / number note", "I4C Report Suspect", "पैसा गया तो 1930"] },
  "screen-share-containment": { label: "ACT NOW", icon: "!", headline: "Screen access दे दी?", points: ["Session बंद करें", "Bank को बताएं", "Access हटाकर जांचें"] },
  "sim-connections-check": { label: "SELF CHECK", icon: "◎", headline: "आपके नाम पर कितनी SIM?", points: ["Sanchar Saathi खोलें", "Connections देखें", "Unknown number report"] },
  "credit-report-muft-kaise": { label: "KNOW YOUR RIGHT", icon: "✓", headline: "Credit report मुफ़्त चाहिए?", points: ["Bureau की अपनी site से लें", "साल में 1 बार, चारों से", "PDF संभालकर रखें"] },
  "credit-report-shikayat-kahan": { label: "COMPLAINT GUIDE", icon: "→", headline: "Report की शिकायत कहाँ?", points: ["Bank या bureau से शिकायत", "तारीख़ और number लिखें", "फिर RBI Ombudsman"] },
  "credit-report-kab-update": { label: "TIMELINE", icon: "◎", headline: "Loan चुकाया, report कब बदलेगी?", points: ["तारीख़ों से हिसाब लगाएं", "रसीद और NOC रखें", "देर हो तो शिकायत करें"] },
  "upi-mdr-15-october": { label: "FACT CHECK", icon: "₹", headline: "UPI पर charge लगेगा?", points: ["ग्राहक से शुल्क नहीं", "ग़लत forward न भेजें", "अलग fee माँगें तो मना करें"] },
  "purana-khata-udgam": { label: "UNCLAIMED MONEY", icon: "◎", headline: "पुराना खाता या FD?", points: ["UDGAM पर नाम से खोजें", "उसी bank की शाखा जाएं", "शुल्क माँगें तो मना करें"] },
  "bank-pension-updation-supreme-court": { label: "PENSION", icon: "₹", headline: "Pension updation का फ़ैसला", points: ["क़ानूनी काम को 3 महीने", "अपने bank की सूचना देखें", "OTP या fees न दें"] },
  "shakha-thagi-shikayat-niyam-2027": { label: "BRANCH", icon: "✓", headline: "ठगी की शिकायत: नए नियम", points: ["तुरंत पावती दें", "1930 बताएं", "घरेलू ठगी: 45 दिन तक"] },
  "bank-mitra-bc-niyam-2027": { label: "RULE UPDATE", icon: "→", headline: "Bank Mitra के नए नियम", points: ["1 अप्रैल 2027 से", "Base branch से जुड़ाव", "मूल आदेश देखें"] },
  "bank-me-ai-rbi-guidance": { label: "GUIDANCE", icon: "AI", headline: "Bank में AI: RBI की सलाह", points: ["स्वैच्छिक है", "ग्राहक की जानकारी बचाएं", "जवाब जाँचें"] },
  "viksit-bharat-banking-samiti": { label: "GOVERNMENT", icon: "i", headline: "Banking समिति क्या देखेगी", points: ["6 मुख्य विषय", "नया नियम घोषित नहीं", "मूल आदेश देखें"] },
  "thagi-muaavza-aur-rok": { label: "EDITORIAL", icon: "✎", headline: "मुआवज़ा और रोकथाम", points: ["Bank को तुरंत बताएं", "1930 पर call करें", "UPI PIN न बताएं"] },
  "upi-thagi-aankde-2026": { label: "DATA CHECK", icon: "₹", headline: "UPI ठगी के आँकड़े", points: ["1930 पर call करें", "Bank को तुरंत बताएं", "शिकायत नंबर लिखें"] },
  "fractional-property-sebi-chetavni": { label: "SEBI ALERT", icon: "!", headline: "Property का छोटा हिस्सा?", points: ["SEBI की सूची देखें", "पक्की आमदनी के वादे से बचें", "कागज़ सँभालें"] },
  "sme-ipo-1-lakh-sebi": { label: "RULE UPDATE", icon: "→", headline: "SME IPO: ₹1 लाख से?", points: ["अभी लागू नहीं", "Offer document पढ़ें", "जोखिम समझें"] },
  "ai-encryption-chetavni-sach": { label: "FACT CHECK", icon: "✓", headline: "अब कोई account safe नहीं?", points: ["अभी तत्काल ख़तरा नहीं", "ताला बदलना bank का काम", "OTP / PIN किसी को न दें"] },
  "khata-freeze-cyber": { label: "ACCOUNT FREEZE", icon: "!", headline: "खाता freeze हो गया?", points: ["Bank से लिखित ब्योरा माँगें", "उसी पुलिस इकाई से संपर्क", "अपने कागज़ संभालें"] },
};
const MONTHS = ["जन", "फ़र", "मार्च", "अप्रैल", "मई", "जून", "जुल", "अग", "सित", "अक्तू", "नव", "दिस"];

/* ---------------------------------------------------------------- utils */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const plain = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

function isCalendarDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000-")) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

const latestDate = (dates) => dates.filter(isCalendarDate).sort().pop();
const modifiedDate = (item) => latestDate([item.verified, ...(item.history || []).map((row) => row?.d)]);
const itemDate = (item) => latestDate([item.created, item.date, item.checked, modifiedDate(item)]);
// Shabd ka paath asal me kab badla, jab wo verified/history se baad ka ho. Sirf us shabd ke apne dateModified aur sitemap ke liye; soochi wale panne (jaise /pariksha/) aur "Source Verified" isse nahi badalte.
const CONTENT_DATES = require("./data/content-dates.json");
for (const [id, d] of Object.entries(CONTENT_DATES)) if (!isCalendarDate(d) || d > new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" })) throw new Error(`content-dates.json: ${id} ki taareekh galat ya bhavishya ki: ${d}`);

function fmtDateLine(iso) {
  const p = String(iso || "").split("-");
  if (p.length !== 3) return "";
  return `${p[2]} ${MONTHS[parseInt(p[1], 10) - 1] || ""} ${p[0]}`;
}
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDateEn(iso) {
  const p = String(iso || "").split("-");
  if (p.length !== 3) return "";
  return `${p[2]} ${MONTHS_EN[parseInt(p[1], 10) - 1] || ""} ${p[0]}`;
}
function fmtDateStack(iso) {
  const p = String(iso || "").split("-");
  if (p.length !== 3) return "";
  return `${p[2]} ${MONTHS_EN[parseInt(p[1], 10) - 1] || ""}<br>${p[0]}`;
}

// RBI ke "Scripts" panne chhoti screen (phone) par apne-aap RBI home par chale jaate hain;
// isliye srot link usi dastavez ki rbidocs PDF par bhejte hain (har jodi 8 Oct 2026 ko jaanchi).
// 1 January 2027 se RBI ki nayi website ka link pehle dekhein, phir PDF.
const RBI_LINKS = require("./data/rbi-naye-link.json");
const RBI_PDF = {
  "/scripts/BS_ViewMasDirections.aspx?id=13140": "/rdocs/notification/PDFs/170MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=12926": "/rdocs/notification/PDFs/378MD65D46FCCF0C34491B34505C6E1DACFFE.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13154": "/rdocs/notification/PDFs/156MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13163": "/rdocs/notification/PDFs/380MD.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=53185": "/rdocs/PressRelease/PDFs/PR163037E920A47573411FBC7D79B058FED34A.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=49986": "/rdocs/PressRelease/PDFs/PR253483A06AE15DFA4D76981525892EDB1FF6.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=63742": "/rdocs/PressRelease/PDFs/PR1264BEFCD8B9DE724239B1746EC9020C02AF.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13157": "/rdocs/notification/PDFs/153MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13155": "/rdocs/notification/PDFs/155MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=12955": "/rdocs/notification/PDFs/349MD04B1F5EC16D84779BC61D9CC40552401.PDF",
  "/scripts/PublicationReportDetails.aspx?UrlPage=&ID=763": "/rdocs/PublicationReport/Pdfs/APR220314FS.pdf",
  "/scripts/NotificationUser.aspx?Id=13728&Mode=0": "/rdocs/notification/PDFs/NT28307C186A1A5F84D47870911D72F069023.PDF",
  "/scripts/NotificationUser.aspx?Id=12898&Mode=0": "/rdocs/notification/PDFs/NT79258FF36ECA8F4886B3B01F55D166C2B2.PDF",
  "/scripts/NotificationUser.aspx?Id=12111&Mode=0": "/rdocs/notification/PDFs/ATMINTERCHANGEF1B27B06FE09452FA1D395BF67718CD6.PDF",
  "/scripts/NotificationUser.aspx?Id=11987&Mode=0": "/rdocs/notification/PDFs/NT597FAB5678F14F46359E7B535EBDE0E412.PDF",
  "/scripts/NotificationUser.aspx?Id=11693&Mode=0": "/rdocs/notification/PDFs/CIRCULAR677EC931A7A65E4D99AA957D8E85BC0A2A.PDF",
  "/scripts/FAQView.aspx?Id=92": "/rdocs/faqs/PDFs/ALLNBFC23042025.PDF",
  "/scripts/FAQView.aspx?Id=165": "/rdocs/faqs/PDFs/FAQONDEAFUNDSCHEME2014_05032024.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13240": "/rdocs/notification/PDFs/NT1642396D657812C49B9B73A882CD07E1D65.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13153": "/rdocs/notification/PDFs/157MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=13087": "/rdocs/notification/PDFs/221MD.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=12156": "/rdocs/notification/PDFs/82MDPPIS2708202181CF0A6FCD1B47B88CAE8E92A228B160.PDF",
  "/scripts/BS_ViewMasDirections.aspx?id=12032": "/rdocs/notification/PDFs/MD7493544C24B5FC47D0AB12798C61CDB56F.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=57244": "/rdocs/PressRelease/PDFs/PR1794CAUTIONSAGAINSTKYC4F52D6F832184E66AB2F7C9358FFA0A5.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=56498": "/rdocs/PressRelease/PDFs/PR1048B54C2EF8EC6B4294A343A3E513BB883A.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=56216": "/rdocs/PressRelease/PDFs/PR765UDGAM1C757D0CD3ED48B0806A4E181B2ABDB7.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=49330": "/rdocs/PressRelease/PDFs/PR18780D756E42C4CD4326AEBD8A3F6B9ACC7B.PDF",
  "/scripts/BS_PressReleaseDisplay.aspx?prid=44392": "/rdocs/PressRelease/PDFs/PR34185CD1641DDF4C018E0414A93B3DC0F6.PDF",
};
function srcUrl(u) {
  const m = /^https?:\/\/(?:www\.)?rbi\.org\.in\/scripts\/([^?#]+)(\?[^#]*)?(#.*)?$/i.exec(u);
  if (!m) return u;
  const [, page, query = "", hash = ""] = m;
  const params = query.replace(/&amp;/gi, "&");
  let group;
  if (/^(NotificationUser|BS_ViewMasDirections|BS_ViewMasCircular\w*)\.aspx$/i.test(page)) group = "notifications";
  else if (/^BS_PressReleaseDisplay\.aspx$/i.test(page)) group = "press-releases";
  else if (/^FAQ(View|Display)\.aspx$/i.test(page)) group = "faqs";
  if (group) {
    const key = group === "press-releases" ? "prid" : "id";
    for (const [name, id] of new URLSearchParams(params)) {
      if (name.toLowerCase() === key && Object.hasOwn(RBI_LINKS[group], id)) {
        return "https://www.rbi.org.in" + RBI_LINKS[group][id] + hash;
      }
    }
  }
  const pdf = RBI_PDF["/scripts/" + page + params];
  return pdf ? "https://rbidocs.rbi.org.in" + pdf + hash : u;
}

function inline(s) {
  let out = esc(s);
  out = out.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g,
    (_match, label, href) => `<a href="${srcUrl(href)}"${href.startsWith('/') ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // [^1] -> srot ka number; *...* -> italic (sirf jab shabd se sata ho, taaki *99# jaise code na bigdein)
  out = out.replace(/\[\^(\d+)\]/g, '<sup class="ref"><a href="#src-$1">[$1]</a></sup>');
  out = out.replace(/(^|[\s(>—])\*(?=\S)([^*]+?)(?<=\S)\*(?=[\s.,;:!?)<।—]|$)/g, "$1<em>$2</em>");
  return out;
}

const FAQ_ENTITIES = {
  amp: "&", AMP: "&", lt: "<", LT: "<", gt: ">", GT: ">", quot: '"', QUOT: '"', apos: "'",
  nbsp: "\u00a0", ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009",
  copy: "©", COPY: "©", reg: "®", REG: "®", trade: "™", TRADE: "™",
  hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
  ndash: "–", mdash: "—", minus: "−", middot: "·", bull: "•",
  cent: "¢", pound: "£", yen: "¥", euro: "€", deg: "°", plusmn: "±", times: "×", divide: "÷",
  frac14: "¼", frac12: "½", frac34: "¾", sup2: "²", sup3: "³",
  eacute: "é", Eacute: "É", aacute: "á", Aacute: "Á", uml: "¨",
  larr: "←", uarr: "↑", rarr: "→", darr: "↓", ne: "≠", le: "≤", ge: "≥",
};

function faqText(html) {
  // Footnote numbers are citation markers, not part of the FAQ content.
  const content = html.replace(/<sup class="ref">.*?<\/sup>/gs, "")
    .replace(/<\/?(?:br|p|li|ul|ol|div)\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "");
  return plain(content.replace(/&(?:([A-Za-z][A-Za-z0-9]*);|#(?:(\d+)|[xX]([0-9a-fA-F]+));?)/g,
    (entity, name, decimal, hex) => {
      if (name) return Object.hasOwn(FAQ_ENTITIES, name) ? FAQ_ENTITIES[name] : entity;
      const code = decimal ? Number(decimal) : parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code) : "\ufffd";
    }));
}

function jsonLD(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function faqJSONLD(items) {
  if (!items.length) return "";
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "hi-IN",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: faqText(question),
      acceptedAnswer: { "@type": "Answer", text: faqText(answer) },
    })),
  };
  return jsonLD(ld);
}

// Soochi: "- " se <ul>, "1. " se <ol>. Ginti 1 se na shuru ho to start usi ank se.
const LIST_MARK = /^(-|\d{1,2}\.) /;
const openTag = (ln) => (ln.startsWith("-") ? "<ul>" : parseInt(ln, 10) === 1 ? "<ol>" : `<ol start="${parseInt(ln, 10)}">`);
const nextTag = (ln, tag) => (ln.startsWith("-") === (tag === "<ul>") ? tag : ""); // usi tarah ki soochi chal rahi hai ya nahi
function renderBody(text) {
  const lines = String(text || "").split("\n");
  let html = "", list = null, listTag = "<ul>", para = [];
  const flushPara = () => { if (para.length) { html += `<p>${inline(para.join(" "))}</p>`; para = []; } };
  const flushList = () => { if (list) { html += `${listTag}${list}</${listTag.slice(1, 3)}>`; list = null; } };
  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln) { flushPara(); flushList(); continue; }
    if (ln.startsWith("## ")) { flushPara(); flushList(); html += `<h2>${esc(ln.slice(3))}</h2>`; }
    else if (ln.startsWith("### ")) { flushPara(); flushList(); html += `<h3>${esc(ln.slice(4))}</h3>`; }
    else if (/^(-|\d{1,2}\.) /.test(ln)) { flushPara(); if (list && listTag !== nextTag(ln, listTag)) flushList(); if (!list) listTag = openTag(ln); list = (list || "") + `<li>${inline(ln.replace(LIST_MARK, ""))}</li>`; }
    else { flushList(); para.push(ln); }
  }
  flushPara(); flushList();
  return html;
}

/* Bhejne layak sandesh: shirshak, jaancha hua chhota saar (p.share) aur srot, phir link. p.share na ho to saar nahi jata — niyam ki shart kat kar na phaile. utm me sirf madhyam ka naam, paathak ki pehchan nahi. */
const srcOrg = (p) => (p.sources?.[0]?.label || "").split(" — ")[0];
const shareText = (p, url, source) => [plain(p.shareTitle || p.title), p.share ? plain(p.share).replace(/। (?=\S)/g, "।\n") : "पूरी शर्तें और आधिकारिक स्रोत इस पन्ने पर:", p.share && srcOrg(p) ? `स्रोत: ${srcOrg(p)}` : "", `${url}?utm_source=${source}&utm_medium=share`].filter(Boolean).join("\n\n");
const waText = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
/* Shabd ka panna: shirshak + pata */
const waShare = (title, url) => waText(`${plain(title)}\n\n${url}?utm_source=whatsapp&utm_medium=share`);
const COPY_JS = `(function(){[].forEach.call(document.querySelectorAll('.copy-msg'),function(b){b.addEventListener('click',async function(){var s=b.parentNode.querySelector('.copy-status'),m;try{await navigator.clipboard.writeText(b.getAttribute('data-text'));m='संदेश copy हो गया';}catch(e){m='नीचे चुना हुआ संदेश copy कीजिए';var a=b.parentNode.nextElementSibling;if(!a||a.className!=='copy-box'){a=document.createElement('textarea');a.className='copy-box';a.readOnly=true;a.rows=7;a.setAttribute('aria-label','भेजने का संदेश');b.parentNode.insertAdjacentElement('afterend',a);}a.value=b.getAttribute('data-text');a.focus();a.select();}if(s)s.textContent=m;});});})();`;

const catName = (c) => (CATS[c] ? CATS[c].name : c);
const catLabel = (c) => CATS[c]?.label || c;
const catColor = (c) => (CATS[c] ? `var(${CATS[c].v})` : "var(--ink-3)");

/* ---------------------------------------------------------------- styles */

const CSS = `
:root{
  --paper:#EDEFE9;--surface:#FBFBF7;--ink:#15202B;--ink-2:#4B5762;--ink-3:#5D6973;
  --line:#D4D8CE;--line-soft:#E2E5DC;--stamp:#A62D1F;--verify:#0E5E57;
  --c-scam:#A62D1F;--c-bank:#1F4FA6;--c-consumer:#8A5514;--c-insurance:#5B3E8C;--c-epfo:#0E5E57;--c-invest:#7A3B69;--c-editorial:#4A4F57;--c-staff:#1F4FA6;--c-world:#2F5D3A;
  --accent:#0E5E57;--accent-soft:#E7F1EF;
  --band:#0E1116;--band-2:#171D25;--on-dark:#F4F5F2;--on-dark-2:#98A3AE;
  --gold:#E9B949;--gold-ink:#1A1205;
  --shadow:0 1px 0 rgba(21,32,43,.05);
  --serif:"Tiro Devanagari Hindi",Georgia,"Noto Serif Devanagari",serif;
  --sans:"Mukta","Noto Sans Devanagari",system-ui,-apple-system,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  color-scheme:light;
}
/* Warm light canvas; category colours make scanning the page easier. */
*{box-sizing:border-box}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%}
body{background:var(--paper);color:var(--ink);font-family:var(--sans);font-size:16.5px;line-height:1.72;margin:0}
.wrap{max-width:920px;margin:0 auto;padding-inline:18px;padding-block:0 48px}
a{color:inherit}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--verify);outline-offset:2px;border-radius:2px}
.skip{position:absolute;left:-9999px}
.skip:focus{left:18px;top:8px;background:var(--surface);border:1px solid var(--line);padding:6px 10px;border-radius:3px;z-index:10}

/* ---- dark top band: masthead + hero ---- */
.topband{background:var(--band);color:var(--on-dark)}
.topband .wrap{padding-block:0}
.topband .eyebrow{color:#98A3AE;font-size:12px}
.topband .wordmark{color:var(--on-dark)}
.masthead{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-block:17px 14px}
.header-actions{display:flex;align-items:center;gap:10px}
.menu-toggle{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);border-radius:999px;padding:8px 14px;cursor:pointer;color:var(--on-dark);font-size:17px;line-height:1.1}
.menu-toggle:hover{background:rgba(255,255,255,.13)}
.menu-toggle span{font-size:14px}
.menu-toggle,.site-search button{min-height:44px}
.site-search{display:flex;gap:8px;margin:0 0 12px;max-width:520px}
.site-search input{flex:1;min-width:0;padding:8px 12px;border:1px solid #76828D;border-radius:8px;font:inherit;color:var(--ink);background:var(--surface)}
.site-search input::placeholder{color:var(--ink-3);opacity:1}
.site-search button{padding:6px 12px;border:1px solid var(--gold);border-radius:8px;background:var(--gold);color:var(--band);cursor:pointer}
.topband :focus-visible{outline-color:var(--gold)}
.site-search .skip:focus{color:var(--ink)}
.catalog-links{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));padding:0;list-style:none}
.catalog-links a{display:block;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}
.catalog-links small{display:block}
.catalog-pending{display:block;padding:10px 14px;color:var(--ink-3)}
.catalog-pending small{display:inline-block;margin-inline-start:8px;padding:0 8px;border-radius:999px;background:var(--line)}
.catalog-section{margin-block:24px}
.catalog-section h2{margin-bottom:8px}
@media screen and (min-width:760px){
  .menu-toggle{display:none}
}
@media screen and (max-width:759px){.site-menu:not(.is-open){display:none}}
@media print{.site-search{display:none}}
.site-menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:12px;margin:0 0 16px}
.site-menu a{display:block;min-height:44px;background:rgba(255,255,255,.06);border-radius:11px;padding:10px 13px;text-decoration:none;color:var(--on-dark);font-weight:600;font-size:14.5px}
@media screen and (min-width:760px){
  .site-menu{grid-template-columns:repeat(8,minmax(max-content,1fr))}
  .site-menu a{padding-inline:6px;text-align:center;white-space:nowrap}
}
.site-menu a:hover,.site-menu a:focus-visible{background:rgba(255,255,255,.15)}
.bandpad{padding-bottom:18px}
/* ---- Pariksha: menu ke neeche patti + exam boxes ---- */
.exambar{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:10px 14px 10px 10px;border:1px solid rgba(120,160,255,.55);border-radius:14px;background:linear-gradient(100deg,rgba(66,110,240,.22),rgba(66,110,240,.06));text-decoration:none;color:var(--on-dark)}
.exambar:hover,.exambar:focus-visible{border-color:#9DB6FF;background:linear-gradient(100deg,rgba(66,110,240,.34),rgba(66,110,240,.10))}
.exambar .eb-ic{flex:none;display:grid;place-items:center;width:46px;height:40px;border-radius:10px;background:#16245A;color:#BFD0FF}
.exambar .eb-t{flex:1;min-width:0;line-height:1.3}
.exambar .eb-t b{display:block;font-size:16.5px;font-weight:800;letter-spacing:-.01em}
.exambar .eb-t b i{font-style:normal;color:#9DB6FF;font-weight:400;margin:0 6px 0 2px}
.exambar .eb-t span{display:block;font-size:13px;color:var(--on-dark-2)}
.exambar .eb-go{flex:none;font-size:13.5px;font-weight:700;color:#BFD0FF;white-space:nowrap}
@media(max-width:400px){.exambar .eb-go{display:none}}
.exgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:16px;margin:8px 0 30px}
.excard{position:relative;overflow:hidden;min-width:0;padding:20px 20px 16px;border-radius:16px;color:var(--on-dark);isolation:isolate;background:linear-gradient(152deg,#0E1116 0%,#13262A 58%,#124038 100%)}
.excard:after{content:"";position:absolute;right:-45px;top:-55px;width:190px;height:190px;border-radius:50%;border:24px solid rgba(255,255,255,.055);z-index:-1}
.excard[data-c="upsc"]{background:linear-gradient(152deg,#0D1020 0%,#16224A 58%,#1E3478 100%)}
.excard[data-c="psc"]{background:linear-gradient(152deg,#0E1116 0%,#13262A 58%,#124038 100%)}
.excard[data-c="rbi"]{background:linear-gradient(152deg,#140F06 0%,#2A2210 58%,#4A3A12 100%)}
.excard[data-c="sbi"]{background:linear-gradient(152deg,#07121A 0%,#0C2A3E 58%,#0D4466 100%)}
.excard[data-c="ssc"]{background:linear-gradient(152deg,#0C1410 0%,#16301F 58%,#1F4A2E 100%)}
.excard[data-c="ibps"]{background:linear-gradient(152deg,#130D1A 0%,#2A1838 58%,#45215C 100%)}
.excard .ex-eb{display:block;font-family:var(--sans);font-size:10.5px;font-weight:500;letter-spacing:0;text-transform:uppercase;color:var(--gold)}
.excard h3{margin:6px 0 4px;font-size:clamp(20px,3.4vw,25px);line-height:1.25;letter-spacing:-.02em;color:#fff}
.excard .ex-sub{margin:0 0 12px;font-size:14px;color:var(--on-dark-2);line-height:1.5}
.excard .ex-line{margin:0 0 14px;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.12)}
.excard .ex-line h4{margin:0 0 4px;font:600 12.5px var(--sans);color:#D9E2EE;letter-spacing:0}
.excard .ex-line q{display:block;margin:0 0 8px;font-size:13.5px;line-height:1.55;color:#B9C4D2;font-style:italic;quotes:"“" "”"}
.excard ul{display:flex;gap:6px;flex-wrap:wrap;padding:0;margin:0;list-style:none}
.excard li a{display:inline-block;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);font-size:13px;line-height:1.4;color:#fff;text-decoration:none}
.excard li a:hover,.excard li a:focus-visible{background:rgba(255,255,255,.22)}
.excard .ex-note{margin:0 0 12px;font-size:13.5px;line-height:1.55;color:#FFD7A0}
.excard .ex-src{display:block;margin-top:6px;font-family:var(--sans);font-size:10.5px;line-height:1.6;color:var(--on-dark-2)}
.excard .ex-src a{color:#D9E2EE}
.excard details{margin:0 0 12px}
.excard summary{cursor:pointer;font-size:14px;font-weight:700;color:#fff}
.excard details ul{margin-top:10px}
.excard .ex-pyq{margin:0 0 14px;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.12)}
.excard .ex-pyq h4{margin:0 0 6px;font:600 12.5px var(--sans);color:#D9E2EE}
.excard .ex-pyq a{display:inline-block;padding:7px 13px;border-radius:10px;background:var(--gold);color:var(--gold-ink);font-size:14px;font-weight:700;text-decoration:none}
.excard .ex-pyq a:hover,.excard .ex-pyq a:focus-visible{background:#F3CC6B}
/* ---- PYQ: pichhle saal ke sawal ---- */
.pyqmeta{display:grid;gap:6px;margin:0 0 18px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-size:14px;line-height:1.55}
.pyqmeta a{color:var(--ink);text-underline-offset:3px}
.pyqnav{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 22px;padding:0;list-style:none}
.pyqnav a{display:inline-block;min-width:38px;padding:5px 9px;border:1px solid var(--line);border-radius:8px;background:var(--surface);text-align:center;font-family:var(--mono);font-size:13px;color:var(--ink);text-decoration:none}
.pyqnav a:hover,.pyqnav a:focus-visible{border-color:#1F4FA6;color:#1F4FA6}
.pyq{margin:0 0 22px;padding:16px 16px 6px;border:1px solid var(--line);border-left:4px solid #1E3478;border-radius:12px;background:var(--surface);scroll-margin-top:16px}
.pyq-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 10px}
.pyq-n{font-family:var(--sans);font-size:12px;font-weight:700;letter-spacing:0;color:#1E3478}
.pyq-t{font-size:13px;color:var(--ink-2)}
.pyq-q p{margin:0 0 8px;font-size:15.5px;line-height:1.6}
.pyq-q .pyq-l{margin:0 0 4px;padding-left:14px}
.pyq-o{margin:6px 0 12px;padding-left:34px;font-size:15px;line-height:1.55;list-style:none;counter-reset:o}
.pyq-o li{position:relative;margin:0 0 3px;counter-increment:o}
.pyq-o li:before{content:"(" counter(o,lower-alpha) ")";position:absolute;left:-30px;font-style:italic;color:var(--ink-2)}
.pyq-a{margin:0 0 10px;border-top:1px dashed var(--line);padding-top:10px}
.pyq-a summary{cursor:pointer;font-weight:700;color:#1F4FA6;font-size:15px;overflow-wrap:anywhere}
.pyq-a[open] summary{margin-bottom:10px}
.pyq-ans{margin:0 0 10px;padding:9px 12px;border-radius:8px;background:#E7F1EF;color:var(--ink);font-size:15px}
.pyq-a p{font-size:15.5px;line-height:1.7}
.pyq-chg{padding:9px 12px;border-radius:8px;background:#FFF4DE;font-size:14.5px}
.pyq a.tl{color:#1F4FA6;text-decoration:none;border-bottom:1px solid rgba(31,79,166,.35)}
.pyq a.tl:hover,.pyq a.tl:focus-visible{background:#EEF1FB;border-bottom-color:#1F4FA6}
/* ---- Shabdkosh: menu ke bahar patti + homepage box + SM mascot ---- */
.koshbar{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:10px 14px 10px 10px;border:1px solid rgba(233,185,73,.55);border-radius:14px;background:linear-gradient(100deg,rgba(233,185,73,.16),rgba(233,185,73,.05));text-decoration:none;color:var(--on-dark)}
.koshbar:hover,.koshbar:focus-visible{border-color:var(--gold);background:linear-gradient(100deg,rgba(233,185,73,.22),rgba(233,185,73,.08))}
.koshbar .kb-ic{flex:none;display:grid;place-items:center;width:46px;height:40px;border-radius:10px;background:#000}
.koshbar .kb-ic img{display:block;width:40px;height:auto}
.koshbar .kb-t{flex:1;min-width:0;line-height:1.3}
.koshbar .kb-t b{display:block;font-size:16.5px;font-weight:800;letter-spacing:-.01em}
.koshbar .kb-t b i{font-style:normal;color:var(--gold);font-weight:400;margin:0 2px}
.koshbar .kb-t span{display:block;font-size:13px;color:var(--on-dark-2)}
.koshbar .kb-go{flex:none;font-size:13.5px;font-weight:700;color:var(--gold);white-space:nowrap}
@media(max-width:400px){.koshbar .kb-go{display:none}}
.koshbox{margin:26px 0 8px;padding:18px 20px 22px;border-radius:22px;border:1px solid rgba(233,185,73,.45);background:linear-gradient(172deg,#000 0%,#000 48%,#0A1A52 100%);color:var(--on-dark);box-shadow:0 12px 34px rgba(10,26,82,.30)}
.koshbox h2{margin:0 0 10px}
.koshbox h2 a{display:block;max-width:340px;margin:0 auto}
.koshbox h2 img{display:block;width:100%;height:auto}
.koshbox p{margin:0 0 16px;font-size:15.5px;line-height:1.6;color:#D6DEEA;max-width:56ch}
.koshbox p b{color:var(--gold)}
.kx-ask{display:flex;align-items:flex-end;gap:10px;margin:0 0 16px}
.kx-ask img{flex:none;width:96px;height:auto}
.kx-bub{position:relative;margin-bottom:14px;background:#fff;color:#0A1A52;border-radius:16px 16px 16px 4px;padding:10px 14px;font-size:14.5px;font-weight:700;line-height:1.45}
.mw-hero{display:grid;grid-template-columns:168px minmax(0,1fr);gap:14px;align-items:center;margin:26px 0 0}
.mw-stage{position:relative;width:168px;height:160px}
.mw-stage>img{position:absolute;left:27px;top:17px;width:112px;height:auto}
.mw-stage.mw-live>img{visibility:hidden}
.mw-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mw-side{min-width:0}
.mw-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.mw-ctl button{font:inherit;font-size:14px;font-weight:700;line-height:1;padding:10px 14px;border-radius:999px;cursor:pointer;min-height:40px}
.mw-play{background:var(--gold,#E9B949);color:#0A1A52;border:0}
.mw-stop{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.55)}
.mw-ctl button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.mw-line{margin:8px 0 0;font-size:13.5px;line-height:1.55;color:#C9D3E3}
.mw-line span{transition:color .2s,background-color .2s;border-radius:4px}
.mw-line span.on{color:#0A1A52;background:var(--gold,#E9B949)}
.mw-note{margin:8px 0 0;font-size:13px;color:#FFD7A0}
.mw-note button{font:inherit;font-size:13px;font-weight:700;background:none;border:0;color:#fff;text-decoration:underline;cursor:pointer;padding:0}
.kx-picks{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}
.kx-picks a{background:rgba(42,82,230,.22);border:1px solid rgba(110,145,255,.45);border-radius:999px;padding:6px 14px;font-size:14px;font-weight:600;color:var(--on-dark);text-decoration:none}
.kx-picks a:hover{background:rgba(42,82,230,.38)}
.kx-go{display:inline-block;background:var(--gold);color:var(--gold-ink);border-radius:999px;padding:12px 22px;font-weight:800;font-size:15px;text-decoration:none}
.kx-go:hover{filter:brightness(1.07)}
.koshbox .kx-go{justify-self:start}
@media(min-width:760px){.koshbox{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);column-gap:30px;align-items:center;padding:22px 28px;background:linear-gradient(100deg,#000 0%,#000 42%,#0A1A52 100%)}.koshbox h2{grid-row:1/span 4;margin:0}}
.one .l{display:flex!important;align-items:center;gap:10px}
.one .l img{flex:none;width:62px;height:auto}
/* ---- homepage ---- */
.home-motto{margin:0 0 12px;color:var(--gold);font-size:clamp(18px,4.8vw,26px);font-weight:700}
.home-section{margin-block:28px}
.home-section h2{margin:0 0 12px}
.home-posts,.economy-cards{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.home-posts a,.economy-card{display:block;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);overflow-wrap:anywhere}
.home-posts time,.economy-card span{display:block;color:var(--ink-2);font-size:.9rem}
#all-news,#news-list a{min-height:44px}
#all-news,#main[aria-labelledby="news-title"] .crumbs a{display:inline-flex;align-items:center;min-height:44px;min-width:44px}
#all-news{margin-block:8px}
#news-list .economy-card > a{background:transparent;border:0;padding:10px 0}
#news-list .economy-card > p{margin:6px 0}
#listhead:empty{margin:0}
.home-more{margin-top:10px}
.home-more summary{cursor:pointer;color:var(--ink);font-weight:700;padding:8px 0}
.economy-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(min-width:760px){.economy-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
.home-discovery{padding-bottom:16px}
.home-discovery .mw-hero{margin:12px 0 0;max-width:540px}


/* ---- hero ---- */
.landing{padding:14px 0 44px}
.landing-label{display:block;color:var(--on-dark-2);font-family:var(--mono);font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:500}
.landing h2{font-family:var(--sans);font-size:clamp(33px,8.7vw,60px);line-height:1.09;margin:16px 0 20px;max-width:15ch;letter-spacing:-.032em;font-weight:800;text-wrap:balance}
.landing h2 .l2{display:block;color:var(--on-dark-2)}
.landing h2 .l3{display:block;color:var(--gold)}
.landing p{color:var(--on-dark-2);font-size:16.5px;line-height:1.68;max-width:58ch;margin:0 0 24px}
.herosearch{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:7px 8px 7px 19px;max-width:580px}
.herosearch:focus-within{border-color:rgba(233,185,73,.6)}
.herosearch svg{flex:none;opacity:.5}
.herosearch input{flex:1;min-width:0;border:0;background:transparent;color:var(--on-dark);font:inherit;font-size:15.5px;outline:none;padding:0}
.herosearch input::placeholder{color:var(--on-dark-2);opacity:1}
.herosearch .go{flex:none;background:var(--gold);color:var(--gold-ink);border:0;border-radius:999px;padding:11px 22px;font-weight:700;font-size:14.5px;cursor:pointer;font-family:var(--sans)}
.herosearch .go:hover{filter:brightness(1.07)}
.popular{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:16px}
.popular .plabel{font-size:12.5px;color:var(--on-dark-2);font-family:var(--sans);letter-spacing:0}
.popular a{display:inline-flex;align-items:center;min-height:44px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:6px 14px;text-decoration:none;color:var(--on-dark);font-size:13.5px}
.popular a:hover{background:rgba(255,255,255,.15)}
.quickpaths{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:26px 0 30px}
.quickpaths a{display:block;padding:20px;border:1px solid var(--line-soft);background:var(--surface);border-radius:18px;text-decoration:none;color:var(--ink);line-height:1.5;transition:border-color .15s,transform .15s}
.quickpaths strong{display:block;font-size:16.5px;font-weight:700;letter-spacing:-.01em}
.quickpaths span{display:block;color:var(--ink-2);font-size:13px;margin-top:6px}
.quickpaths a:hover{border-color:var(--accent);transform:translateY(-2px)}
@media(max-width:610px){.quickpaths{grid-template-columns:1fr}.quickpaths a{padding:12px 15px}}
.answerbox{margin:18px 0;padding:18px 20px;border-left:3px solid var(--accent);background:var(--accent-soft);border-radius:0 14px 14px 0}
.answerbox h2{margin:0 0 5px;font-size:16px;color:var(--accent)}
.answerbox p{margin:0 0 9px;font-size:15px;line-height:1.55}
.answerbox ul{margin:0;padding-left:20px;font-size:15px}
.answerbox li{margin-bottom:3px}
.copy-status{font-size:13px;color:#0e5e57;align-self:center}
.copy-box{width:100%;box-sizing:border-box;margin-top:10px;padding:12px;border:1px solid #8a949e;border-radius:10px;background:#fff;color:#15202b;font:16px/1.6 var(--sans)}
.sectionlabel{display:block;font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-3);margin:40px 0 9px}
.articles-title{font-family:var(--sans);font-weight:800;font-size:clamp(25px,5.6vw,36px);line-height:1.18;margin:0 0 8px;letter-spacing:-.025em}
@media(max-width:550px){.masthead{align-items:center}.stamp{display:none}.wordmark{font-size:27px}.mark{width:40px;height:40px}}
.brand{display:flex;align-items:center;gap:13px;text-decoration:none;color:inherit}
.mark{flex:none;width:40px;height:40px;border-radius:50%;display:block}
.hero{margin:6px 0 4px;border:1px solid var(--line);border-radius:5px;overflow:hidden;background:#1767bf}
.hero img{display:block;width:100%;height:auto}
.promise{display:block;padding:24px;margin:0 0 12px;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:16px;background:var(--surface);font-family:var(--sans);font-weight:700;font-size:clamp(20px,4.4vw,30px);line-height:1.48;text-decoration:none}
.promise:before{content:"SEEDHA MATLAB  /  VERIFIED HELP";display:block;color:var(--ink-3);font:500 11px var(--mono);letter-spacing:.14em;margin-bottom:12px}
.promise .promise-more{display:block;margin-top:14px;font-size:14px;font-weight:600;color:var(--accent)}
.promise:hover{border-color:var(--accent)}
.visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;min-height:170px;padding:18px 20px;border-radius:15px;background:linear-gradient(152deg,#0E1116 0%,#13262A 58%,#124038 100%);color:var(--on-dark);isolation:isolate}
.visual:after{content:"";position:absolute;right:-45px;top:-55px;width:190px;height:190px;border-radius:50%;border:24px solid rgba(255,255,255,.055);z-index:-1}
.visual[data-sev="alert"]{background:linear-gradient(152deg,#140E0D 0%,#2B1512 56%,#4A1C14 100%)}
.visual .v-top{display:flex;align-items:center;justify-content:space-between;font-family:var(--mono);font-size:10px;font-weight:500;letter-spacing:.16em;color:var(--gold)}
.visual[data-sev="alert"] .v-top{color:#F0A08C}
.visual .v-icon{display:grid;place-items:center;width:32px;height:32px;border:1px solid currentColor;border-radius:50%;font-size:18px;line-height:1;opacity:.85}
.visual strong{display:block;font-family:var(--sans);font-weight:700;font-size:clamp(18px,3vw,27px);line-height:1.25;letter-spacing:-.02em;max-width:30ch}
.visual ul{display:flex;gap:6px;flex-wrap:wrap;padding:0;margin:11px 0 0;list-style:none}
.visual li{padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.1);font-size:12px;line-height:1.4}
.visual small{display:block;margin-top:11px;color:var(--on-dark-2);font-family:var(--sans);font-size:10px}
.entry .visual{min-height:150px;margin-bottom:13px}
.entry:not(.pinned){grid-template-columns:54px minmax(0,1fr)}
.entry:not(.pinned) .visual{grid-column:1/-1}
.visual-feature{margin:20px 0 22px;min-height:230px;padding:22px 24px}
.visual-feature strong{font-size:clamp(23px,4vw,33px)}
.visual-feature li{font-size:14px}
.asklink{display:block;margin:16px 0 0;padding:15px 18px;border:1px solid var(--line-soft);border-left:3px solid var(--accent);border-radius:0 14px 14px 0;background:var(--surface);text-decoration:none;color:var(--ink);font-size:14.5px;line-height:1.6}
.asklink b{font-weight:700}
.asklink:hover{border-color:var(--accent)}
.crumbs{font-family:var(--sans);font-size:13px;color:var(--ink-3);margin:0 0 14px;display:flex;gap:7px;flex-wrap:wrap;align-items:baseline}
.crumbs a{color:var(--ink-2);text-decoration:none}
.crumbs a:hover{text-decoration:underline;text-underline-offset:3px}
.hublinks{margin-top:30px;padding-top:6px;border-top:1px solid var(--line-soft)}
.qa{margin-top:10px}
.qa details{border-bottom:1px solid var(--line-soft);padding:13px 0}
.qa summary{cursor:pointer;font-size:16px;font-weight:600;line-height:1.5;list-style:none}
.qa summary::-webkit-details-marker{display:none}
.qa summary::before{content:"Q ";font-family:var(--sans);font-size:11px;color:var(--ink-3);margin-right:7px}
.qa details[open] summary{color:var(--stamp)}
.qa .ans{padding-top:9px;font-size:15px;color:var(--ink-2);line-height:1.72}
.verline{font-family:var(--sans);font-size:11.5px;color:var(--ink-3);margin-top:14px;padding-top:10px;border-top:1px solid var(--line-soft);line-height:1.7}
.brand{text-decoration:none;display:block}
.eyebrow{display:block;font-family:var(--sans);font-size:10.5px;letter-spacing:0;text-transform:uppercase;color:var(--ink-3);margin-bottom:2px}
.wordmark{font-family:var(--serif);font-size:clamp(26px,6.4vw,34px);line-height:1.08;letter-spacing:-.01em;margin:0;font-weight:400}
.stamp{flex:none;transform:rotate(-7deg);border:1.5px solid var(--stamp);color:var(--stamp);border-radius:3px;padding:5px 9px 4px;text-align:center;font-family:var(--mono);font-size:9.5px;letter-spacing:.1em;line-height:1.5;opacity:.9;margin-top:6px}
.stamp b{display:block;font-size:11px;letter-spacing:.06em;font-weight:500}
.rule{border:0;border-top:2px solid var(--ink);margin:0}
.rule-thin{border:0;border-top:1px solid var(--line);margin:3px 0 0}
.kicker{font-family:var(--mono);font-size:11px;color:var(--ink-2);padding-block:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:baseline}
.kicker .dot{color:var(--ink-3)}

.controls{display:flex;flex-direction:column;gap:10px;padding-block:6px 16px}
.search{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:3px;padding:8px 11px}
.search svg{flex:none;opacity:.55}
.search input{border:0;background:transparent;color:var(--ink);font:inherit;font-size:15px;width:100%;outline:none;padding:0}
.cats{display:flex;gap:7px;overflow-x:auto;padding-bottom:3px;scrollbar-width:none}
.cats::-webkit-scrollbar{display:none}
.chip{min-height:44px;min-width:44px;flex:none;background:transparent;border:1px solid var(--line);border-radius:999px;padding:4px 12px 5px;font-size:13.5px;cursor:pointer;color:var(--ink-2);white-space:nowrap;transition:background .15s,border-color .15s,color .15s}
.chip:hover{border-color:var(--ink-3)}
.chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}

.listhead{font-family:var(--sans);font-size:10.5px;letter-spacing:0;text-transform:uppercase;color:var(--ink-3);padding-block:14px 6px;border-top:1px solid var(--line)}
.entry{display:grid;grid-template-columns:54px 1fr;gap:0 14px;padding:18px;background:var(--surface);border:1px solid var(--line-soft);border-radius:20px;text-decoration:none;margin:0 0 14px;box-shadow:0 10px 26px rgba(21,32,43,.05);transition:transform .15s,box-shadow .15s}
.entry:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(21,32,43,.09)}
.entry:first-of-type{border-top:0}
.meta{font-family:var(--sans);font-size:11px;color:var(--ink-3);padding-top:6px;line-height:1.5}
.meta .cdot{display:block;width:7px;height:7px;border-radius:50%;margin-bottom:6px;background:var(--ink-3)}
.entry h2{font-family:var(--serif);font-weight:400;font-size:20px;line-height:1.36;margin:0 0 4px;text-wrap:balance}
.entry:hover h2{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.entry p{margin:0;color:var(--ink-2);font-size:14.5px;line-height:1.62}
.catname{font-family:var(--sans);font-size:10px;letter-spacing:0;text-transform:uppercase}
.entry.pinned{grid-template-columns:1fr;border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:16px}
.alertlabel{font-family:var(--sans);font-size:10px;letter-spacing:0;text-transform:uppercase;color:var(--stamp);margin-bottom:5px;display:block}
.empty{padding:34px 0;color:var(--ink-3);font-size:15px;border-top:1px solid var(--line-soft)}

.back{display:inline-flex;align-items:center;gap:6px;text-decoration:none;font-family:var(--sans);font-size:11px;letter-spacing:0;text-transform:uppercase;color:var(--ink-2);padding:14px 0}
.back:hover{color:var(--ink)}
article header{border-top:1px solid var(--line);padding-top:20px}
.postmeta{font-family:var(--mono);font-size:11px;letter-spacing:.07em;color:var(--ink-3);display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
article h1{font-family:var(--serif);font-weight:400;font-size:clamp(25px,6.4vw,33px);line-height:1.3;margin:0 0 12px;text-wrap:balance}
.standfirst{font-size:17px;line-height:1.66;color:var(--ink-2);margin:0 0 4px}
.prose{max-width:72ch}
.post-table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:16px;text-align:left}
.post-table th,.post-table td{padding:8px 6px;border-bottom:1px solid var(--line)}
.post-table :is(th,td):last-child{text-align:right}
@media(min-width:700px){.listings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.listings .entry{margin:0}.listings .entry.pinned{grid-column:1/-1}.listings .entry.pinned .visual{min-height:210px}}
.prose h2{font-family:var(--sans);font-weight:600;font-size:13px;letter-spacing:0;text-transform:uppercase;color:var(--ink-3);margin:30px 0 6px}
.prose p{margin:0 0 14px}
.prose ul,.prose ol:not(.srclist){margin:0 0 16px;padding-left:19px}.prose ol:not(.srclist){padding-left:26px}.prose ol:not(.srclist)>li::marker{font-weight:700}
.prose li{margin-bottom:7px}
.prose strong{font-weight:600}
.prose a{color:var(--verify);text-underline-offset:3px}
.sources{border-left:3px solid var(--verify);background:var(--surface);padding:14px 16px;margin:26px 0 14px;border-radius:0 3px 3px 0}
.sources h3{font-family:var(--mono);font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:var(--verify);margin:0 0 8px;font-weight:500}
.sources a{display:block;font-size:14px;color:var(--ink);margin-bottom:5px;text-underline-offset:3px}
.sources a:last-child{margin-bottom:0}
.tagrow{display:flex;gap:6px;flex-wrap:wrap;margin:18px 0 0}
.tag{font-family:var(--sans);font-size:10.5px;color:var(--ink-3);border:1px solid var(--line);border-radius:2px;padding:2px 7px}
.postfoot{display:flex;gap:9px;flex-wrap:wrap;margin-top:22px;padding-top:16px;border-top:1px solid var(--line-soft)}
.btn{background:var(--surface);border:1px solid var(--line);border-radius:3px;padding:7px 13px;font-size:13.5px;cursor:pointer;color:var(--ink);text-decoration:none;display:inline-block}
.btn:hover{border-color:var(--ink-3)}
.more{margin-top:34px;border-top:1px solid var(--line);padding-top:6px}
.nextread{display:grid;gap:16px;margin:34px 0 0;padding:24px;border-radius:20px;background:linear-gradient(120deg,#0B1B3F,#0F1117);color:var(--on-dark)}
.nextread h2{margin:0;font-size:24px;line-height:1.3;font-weight:800;color:var(--gold)}
.nextread a{display:grid;gap:4px;align-content:start;text-decoration:none;border-radius:14px;padding:14px 16px;border:1px solid #33405F;background:rgba(255,255,255,.05);color:var(--on-dark)}
.nextread a:hover{border-color:var(--gold)}
.nextread a:focus-visible{outline-color:var(--gold)}
.nextread small{font-size:13px;font-weight:700;color:#5EE6DC}
.nextread b{font-size:16.5px;line-height:1.45;overflow-wrap:anywhere}
.nextread .nr-main>span{font-size:15px;line-height:1.6;overflow-wrap:anywhere}
.nextread .nr-more{display:grid;gap:2px}.nextread .nr-more a{display:flex;align-items:center;min-height:44px;padding:6px 0;border:0;border-bottom:1px solid #33405F;border-radius:0;background:none;font-size:15.5px;line-height:1.45;overflow-wrap:anywhere}.nextread .nr-more a:last-child{border-bottom:0}
.nextread .nr-main{padding:18px 20px;gap:6px;background:var(--gold);border-color:var(--gold);color:var(--gold-ink)}
.nextread .nr-main:hover{border-color:#fff}
.nextread .nr-main small,.nextread .nr-main>span{color:var(--gold-ink)}
.nextread .nr-main b{font-size:20px;line-height:1.4}
.nextread .nr-main i{font-style:normal;font-weight:700;font-size:15px}
.nr-list{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
@media(max-width:640px){.nextread{padding:20px 16px}.nr-list{grid-template-columns:minmax(0,1fr)}}

.footband{background:var(--band);color:var(--on-dark);margin-top:52px}
.footband .wrap{padding-block:0 40px}
footer{padding-top:38px}
.fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:26px}
footer h2{font-family:var(--sans);font-size:10px;letter-spacing:0;text-transform:uppercase;color:var(--gold);margin:0 0 9px;font-weight:500}
footer p{margin:0;font-size:14px;color:var(--on-dark-2);line-height:1.66}
footer a{min-height:44px;min-width:44px}
.links{display:flex;flex-direction:column;gap:6px}
.links a{font-size:14px;color:var(--on-dark);text-decoration:none;display:flex;gap:8px;align-items:baseline}
footer .links a{align-items:center}
.links a:hover{text-decoration:underline;text-underline-offset:3px}
.hublinks .links a{color:var(--verify);text-decoration:underline;text-underline-offset:3px}
.links .handle{font-family:var(--mono);font-size:12px;color:var(--on-dark-2)}
.footer-about .handle,.footer-hotline .handle{font-family:var(--sans)}
.footer-mobile{display:none}
.footer-social,.footer-about nav{display:contents}
.fine{margin-top:28px;padding-top:16px;border-top:1px solid rgba(255,255,255,.12);font-size:12.5px;color:var(--on-dark-2)}
.copyright{display:flex;align-items:center;gap:9px;margin-top:17px;color:var(--on-dark-2);font-size:12px}
.copyright img{border-radius:50%;width:27px;height:27px}
/* ---- shabdkosh (dhancha 2): post page ---- */
.topband{overflow:hidden}
.arthero{position:relative;isolation:isolate;border-top:1px solid rgba(255,255,255,.08);padding:2px 0 26px}
.arthero:after{content:"";position:absolute;right:-78px;top:-64px;width:230px;height:230px;border-radius:50%;border:26px solid rgba(255,255,255,.045);z-index:-1;pointer-events:none}
.arthero .crumbs{color:var(--on-dark-2);margin:14px 0 13px}
.arthero .crumbs a{color:var(--on-dark-2)}
.kindrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.kind{font-family:var(--sans);font-size:10.5px;font-weight:500;letter-spacing:0;color:var(--gold);border:1px solid rgba(233,185,73,.55);border-radius:999px;padding:3px 11px}
.verified{font-size:12.5px;font-weight:600;background:rgba(94,230,220,.12);color:#7FE6DC;border-radius:999px;padding:3px 11px}
.arthero h1{font-family:var(--sans);font-weight:800;font-size:clamp(27px,6.6vw,40px);line-height:1.2;letter-spacing:-.02em;margin:15px 0 16px;max-width:26ch;text-wrap:balance}
.answer-source,.home-intro{color:var(--on-dark-2);font-size:14px;margin:8px 0 0}
.answer-source a,.home-help a{color:inherit;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}
.home-intro{max-width:68ch;margin:0 0 12px}
.home-help{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--on-dark-2);font-size:14px;line-height:1.45;margin:8px 0 0;padding:8px 10px;border:1px solid rgba(255,255,255,.18);border-radius:8px}
.home-help > span{min-width:0;overflow-wrap:anywhere}
@media print{.answer-source{color:inherit}}
.one{background:rgba(255,255,255,.06);border-left:3px solid var(--gold);border-radius:0 14px 14px 0;padding:13px 17px;max-width:68ch}
.one .l{display:block;font-family:var(--sans);font-size:10.5px;font-weight:500;letter-spacing:0;color:var(--gold);margin-bottom:4px}
.one p{margin:0;font-size:17px;line-height:1.6;font-weight:500;color:var(--on-dark)}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:18px 0 4px}
@media(min-width:700px){.facts{grid-template-columns:repeat(4,minmax(0,1fr))}.facts.steps{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:699px){.facts.steps{grid-template-columns:1fr}}
.fact{background:var(--surface);border:1px solid var(--line-soft);border-radius:14px;padding:12px 14px}
.fact .k{display:block;font-family:var(--sans);font-size:10px;font-weight:500;letter-spacing:0;color:var(--ink-3);text-transform:uppercase}
.fact .v{display:block;font-size:clamp(19px,5.6vw,23px);font-weight:800;line-height:1.2;letter-spacing:-.01em;margin-top:4px}
.fact .s{display:block;font-size:13px;color:var(--ink-2);line-height:1.4;margin-top:3px}
.fact.g{background:var(--accent-soft);border-color:#BFDAD6}
.fact.g .v{color:var(--accent)}
.facts.steps .fact .v{font-size:17px;font-weight:700;line-height:1.35}
.toc{display:flex;gap:7px;flex-wrap:wrap;margin:16px 0 2px}
.toc a{font-size:13.5px;border:1px solid var(--line);border-radius:999px;padding:3px 12px 4px;color:var(--ink-2);background:var(--surface);text-decoration:none}
.toc a:hover{border-color:var(--accent);color:var(--accent)}
.prose.wk h2{display:flex;align-items:center;gap:10px;font-family:var(--sans);font-weight:800;font-size:21px;line-height:1.3;letter-spacing:-.01em;text-transform:none;color:var(--ink);margin:30px 0 9px;scroll-margin-top:12px}
.prose.wk h2 i{flex:none;font-style:normal;font-family:var(--mono);font-size:11.5px;font-weight:500;color:#fff;background:var(--accent);border-radius:6px;padding:2px 8px;line-height:1.5}
.prose.wk em{font-style:italic}
sup.ref{font-size:11px;font-weight:700;line-height:0}
sup.ref a{color:var(--verify);text-decoration:none}
.flow{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:4px;background:var(--surface);border:1px solid var(--line-soft);border-radius:16px;padding:14px 10px;margin:10px 0 14px;text-align:center}
.node{border-radius:12px;padding:10px 4px;font-size:14px;font-weight:700;line-height:1.3}
.node small{display:block;font-weight:400;color:var(--ink-2);font-size:11.5px;margin-top:2px}
.n1{background:#EEF1FB;border:1px solid #CFD6F0}.n2{background:#FDF3DC;border:1px solid #EBD69B}.n3{background:var(--accent-soft);border:1px solid #BFDAD6}
.arr{font-size:11.5px;color:var(--ink-2);line-height:1.3;min-width:60px}
.arr b{display:block;font-size:14px;color:var(--ink)}
.arr span{display:block;font-size:18px;color:var(--ink-3);line-height:1}
@media(max-width:479px){.flow{grid-template-columns:minmax(0,1fr);gap:6px}.arr{min-width:0}.arr span{width:1.2em;margin:3px auto;transform:rotate(90deg)}}
.calc{background:var(--band);color:var(--on-dark);border-radius:16px;padding:15px 16px 13px;margin:10px 0 14px}
.calc .l{display:block;font-family:var(--mono);font-size:10.5px;font-weight:500;letter-spacing:.14em;color:var(--gold);margin-bottom:9px}
.calc .in{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 13px;font-size:20px;font-weight:700;cursor:text}
.calc .in:focus-within{border-color:rgba(233,185,73,.7)}
.calc .in input{flex:1;min-width:0;width:100%;border:0;background:transparent;color:var(--on-dark);font:inherit;outline:none;padding:0}
.calc .in .hint{flex:none;color:var(--on-dark-2);font-weight:400;font-size:13px}
.calc .out{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.calc .o{background:rgba(255,255,255,.05);border-radius:12px;padding:9px 13px}
.calc .o small{display:block;color:var(--on-dark-2);font-size:12.5px}
.calc .o b{font-size:22px;font-weight:800}
.calc .o.y b{color:var(--gold)}
.calc .cnote{margin:9px 0 0;font-size:13.5px;color:#7FE6DC;min-height:1.6em}
.calc.bad .cnote{color:#FFB4A8}
.calc .cfine{margin:4px 0 0;font-size:12.5px;line-height:1.55;color:var(--on-dark-2)}
.mf{border-radius:14px;overflow:hidden;border:1px solid var(--line-soft);margin:0 0 11px;background:var(--surface)}
.mf .m{background:#FBEDEA;color:#7A2418;padding:10px 15px;font-size:15.5px;line-height:1.55}
.mf .f{padding:10px 15px;font-size:15.5px;line-height:1.6}
.mf b.l{display:block;font-family:var(--sans);font-size:10.5px;font-weight:500;letter-spacing:0;margin-bottom:2px}
.mf .f b.l{color:var(--accent)}
.rightbox{background:var(--accent-soft);border-left:3px solid var(--accent);border-radius:0 14px 14px 0;padding:13px 17px;margin:0 0 14px;font-size:16.5px;font-weight:500;line-height:1.65}
.qlist .q{border-bottom:1px solid var(--line-soft);padding:11px 0}
.qlist .q:first-child{padding-top:2px}
.qlist .q b{display:block;font-size:16.5px;font-weight:700;line-height:1.5}
.qlist .q span{display:block;font-size:15.5px;color:var(--ink-2);line-height:1.65;margin-top:2px}
.chips{display:flex;flex-wrap:wrap;gap:7px;margin:4px 0 10px}
.chips a,.chips span{border:1px solid var(--line);border-radius:999px;padding:4px 13px;font-size:14px;color:var(--accent);background:var(--surface);text-decoration:none}
.chips .soon{border-style:dashed;color:var(--ink-3)}
.srclist{border-left:3px solid var(--verify);background:var(--surface);border-radius:0 6px 6px 0;margin:0 0 14px;padding:13px 16px 13px 44px;font-size:14.5px;counter-reset:src;list-style:none}
.srclist li{position:relative;margin-bottom:7px;counter-increment:src}
.srclist li:last-child{margin-bottom:0}
.srclist li:before{content:"[" counter(src) "]";position:absolute;left:-30px;font-weight:700;color:var(--verify);font-size:13px}
.srclist a{color:var(--ink);text-underline-offset:3px}
.srclist li:target{background:var(--accent-soft)}
.postfoot .btn{border-radius:999px;padding:8px 15px}
.btn.wa{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
.arthero h1.term{font-size:clamp(46px,13vw,66px);line-height:1.05;margin:13px 0 4px;max-width:none}
.arthero h1.term.idx{font-size:clamp(32px,8.5vw,48px);line-height:1.15;margin-bottom:8px}
.arthero h1.term.long{font-size:clamp(29px,8.2vw,48px);line-height:1.15;margin-bottom:8px;overflow-wrap:anywhere}
.arthero .full{color:var(--on-dark-2);font-size:16px;margin:0 0 16px}
.arthero h1.idx + .full{margin-bottom:4px}
.fullart{font-size:15px;color:var(--ink-2)}
.termlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:22px 0 8px}
.termcard{display:block;background:var(--surface);border:1px solid var(--line-soft);border-radius:16px;padding:15px 17px;text-decoration:none;color:var(--ink);transition:border-color .15s,transform .15s}
.termcard:hover{border-color:var(--accent);transform:translateY(-2px)}
.termcard .k{display:block;font-family:var(--sans);font-size:10px;font-weight:500;letter-spacing:0;color:var(--ink-3)}
.termcard strong{display:block;font-size:25px;font-weight:800;line-height:1.25;margin-top:3px;overflow-wrap:anywhere}
.termcard .s{display:block;font-size:14px;color:var(--ink-2);line-height:1.55;margin-top:4px}
.xres .termlist{margin:10px 0 14px}
.termcard.xp strong{font-size:18px;font-weight:700;line-height:1.4}
.xmore{display:inline-block;margin:0 0 18px;font-size:14.5px;font-weight:700;color:var(--accent);text-underline-offset:3px}
.histlist{list-style:none;margin:0 0 14px;padding:0;border-left:2px solid var(--line);font-size:15px}
.histlist li{position:relative;display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;padding:3px 0 9px 16px}
.histlist li:before{content:"";position:absolute;left:-5px;top:11px;width:8px;height:8px;border-radius:50%;background:var(--accent)}
.histlist time{flex:none;font-family:var(--sans);font-size:12px;color:var(--ink-3);min-width:92px}
.histlist span{flex:1;min-width:180px;color:var(--ink-2)}
.arthero .herosearch{margin-top:16px}
.azbar{display:flex;flex-wrap:wrap;gap:5px;margin:20px 0 4px}
.azbar a,.azbar span{display:grid;place-items:center;min-width:31px;height:31px;border-radius:8px;font-family:var(--mono);font-size:13px;text-decoration:none}
.azbar a{background:var(--accent);color:#fff;font-weight:500}
.azbar span{background:var(--surface);color:var(--ink-3);border:1px solid var(--line-soft)}
.azcount{font-family:var(--sans);font-size:11.5px;color:var(--ink-3);margin:10px 0 0}
.azletter{font-family:var(--sans);font-weight:800;font-size:22px;line-height:1;color:var(--accent);margin:22px 0 0;padding-bottom:7px;border-bottom:1px solid var(--line);scroll-margin-top:12px}
.azgroup .termlist{margin:12px 0 4px}
.empty a{color:var(--verify)}
.prose a.tl,.mf a.tl,.qlist a.tl,.rightbox a.tl{color:#1F4FA6;text-decoration:none;border-bottom:1px solid rgba(31,79,166,.35)}
.prose a.tl:hover,.prose a.tl:focus-visible{background:#EEF1FB;border-bottom-color:#1F4FA6}
.brand{min-width:0}
.wordmark{font-size:clamp(17px,5.2vw,32px);white-space:nowrap}
.flownote{font-size:13.5px;color:var(--ink-2);margin:-6px 0 14px}
.srcmeta{display:block;font-family:var(--sans);font-size:11.5px;color:var(--ink-3);margin-top:4px}
.srcusedh{display:block;font-family:var(--sans);font-size:10px;letter-spacing:0;color:var(--verify);margin:10px 0 4px}
.srcused{list-style:none;margin:0;padding:0;font-size:13.5px;line-height:1.5}
.srcused li{display:grid;grid-template-columns:100px minmax(0,1fr);gap:8px;padding:5px 0;border-top:1px solid var(--line-soft);margin:0;counter-increment:none}
.srcused li:before{content:none}
.srcused b{font-family:var(--sans);font-size:11.5px;font-weight:500;color:var(--verify)}
.srcused span{color:var(--ink-2)}
.srcused b,.srcused span{overflow-wrap:break-word}
@media(max-width:479px){.srcused li{grid-template-columns:minmax(0,1fr);gap:1px}}
@media(max-width:640px){
  .home-help{flex-direction:column;gap:0;padding:4px 8px;line-height:1.35}
  .home-help > span{display:flex;flex-wrap:wrap;align-items:center;gap:0 4px}
  .home-help a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
}
@media(max-width:480px){
  .chip{min-width:44px}
  a.skip:focus,.kx-picks a,.links a{display:inline-flex;align-items:center}
  a.skip:focus,.kx-picks a,.mw-ctl button,.links a{min-height:44px;min-width:44px}
  .footer-social a,.footer-numbers a{justify-content:center}
  .home-motto{margin-bottom:4px}
  .home-discovery{padding-bottom:10px}
  .home-discovery .popular{margin-top:10px;gap:4px}
  .home-discovery .popular a{padding-inline:10px}
  .home-discovery .mw-hero{grid-template-columns:80px minmax(0,1fr);gap:8px;margin-top:6px}
  .home-discovery .mw-stage{width:80px;height:76px}
  .home-discovery .mw-stage>img{left:13px;top:8px;width:54px}
  .home-discovery .mw-line{margin-top:4px}
  .home-section{margin-block:16px}
  .home-section h2{margin-bottom:6px}
  .home-section .controls{padding-block:2px 6px}
  .home-posts{gap:5px}
  .home-posts a{padding:6px 10px}
  .koshbox{margin:16px 0;padding:12px}
  .koshbox h2 a{max-width:156px}
  .koshbox p,.kx-picks{margin-bottom:8px}
  .koshbox .kx-ask{display:none}
  #home-groups + .catalog-links{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0}
  #home-groups + .catalog-links > li:last-child:nth-child(odd){grid-column:1/-1}
  #home-groups + .catalog-links a{height:100%;padding:6px 8px;line-height:1.35;overflow-wrap:anywhere}
  .home-section .quickpaths{margin:8px 0;gap:6px}
  .home-section .quickpaths a{padding:6px 10px;border-radius:8px}
  .home-section .quickpaths span{margin-top:0}
  .footband{margin-top:18px}
  .footband .wrap{padding-bottom:8px}
  footer{padding-top:8px}
  .fgrid{grid-template-columns:minmax(0,1fr);gap:6px}
  footer h2{margin-bottom:3px}
  footer p,.links a{font-size:13px;line-height:1.4}
  .footer-about .links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px}
  .footer-about .links a{flex-wrap:wrap;align-content:center;gap:0 8px;overflow-wrap:anywhere}
  .footer-contacts .links,.footer-social{display:flex;flex-flow:row wrap;gap:0 6px;align-items:center}
  .footer-social{flex-basis:100%}
  .footer-contacts .handle{font-size:11px}
  .footer-social a .handle,.footer-contacts .footer-label,.footer-numbers .footer-label{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .footer-mobile{display:inline}
  .footer-hotline{display:none}
  .footer-numbers,.footer-numbers .links{display:flex;flex-wrap:wrap;align-items:center;flex-direction:row;gap:4px}
  .footer-numbers h2{margin:0}
  .fine{margin-top:6px;padding-top:6px}
  .copyright{margin-top:4px}
  .copyright img{width:20px;height:20px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.selfcheck{border:1px solid var(--line);border-left:3px solid var(--gold);background:var(--surface);border-radius:0 6px 6px 0;padding:12px 16px;margin:24px 0 0;font-size:14.5px;line-height:1.65;color:var(--ink)}
@media(min-width:360px) and (max-width:480px){
  .footer-about .links{grid-template-columns:repeat(3,minmax(0,1fr))}
}
.selfcheck b{display:block;font-family:var(--sans);font-size:10px;letter-spacing:0;color:var(--ink-3);font-weight:500;margin-bottom:3px}
.pdf-status{flex-basis:100%;font-size:12.5px;color:var(--ink-3)}
.pdf-top{font-family:inherit;font-size:12.5px;font-weight:600;line-height:inherit;background:transparent;color:var(--on-dark);border:1px solid rgba(255,255,255,.38);border-radius:999px;padding:2px 11px;cursor:pointer}
.pdf-top:hover{border-color:var(--gold)}
.arthero .pdf-status{color:var(--on-dark-2)}
.pdf-status:empty{display:none}
.printurl{display:none}
@media print{
@page{margin:14mm 13mm}
html,body{background:#fff!important;color:#000!important}
body{font-size:11.5pt;line-height:1.6}
.skip,.header-actions,.site-menu,.koshbar,.crumbs,.toc,.postfoot,.copy-box,.tagrow,.more,.nextread,.footband,.pdf-top,.pdf-status,.one .l img{display:none!important}
.arthero:after{display:none!important}
.wrap{max-width:none!important;padding:0!important}
.topband{background:#fff!important;color:#000!important;overflow:visible}
.topband *{color:#000!important}
.masthead{border-bottom:1px solid #777;padding:0 0 6px;margin:0 0 10px}
.arthero{border-top:0;padding:0 0 8px}
.arthero h1,.arthero h1.term,.arthero h1.term.long{font-size:22pt;line-height:1.2;margin:10px 0 6px}
.kind,.verified{background:#fff!important;border:1px solid #777!important}
.one{background:#fff!important;border:1px solid #777;border-left:3px solid #000;border-radius:0;max-width:none}
.one p{font-size:12pt}
main,main *{color:#000!important}
.fact,.fact.g,.flow,.node,.srclist,.selfcheck,.rightbox,.mf,.calc{background:#fff!important;border-color:#777!important}
.prose.wk h2 i{background:#fff!important;border:1px solid #000}
.prose a,sup.ref a,.srclist a{text-decoration:none}
.calc{border:1px dashed #777;border-radius:0;padding:8px 12px}
.calc>*{display:none!important}
.calc:before{content:"Calculator इस्तेमाल करने के लिए नीचे दिए पते पर यह page खोलिए।";font-size:10.5pt}
.srclist a[href^="http"]:after{content:" (" attr(href) ")";font-family:var(--mono);font-size:8.5pt;font-weight:400;word-break:break-all}
h1,h2,h3{break-after:avoid}
.fact,.flow,.srclist li,.histlist li,.selfcheck,.prose blockquote,.one{break-inside:avoid}
.printurl{display:block;font-family:var(--mono);font-size:9pt;line-height:1.6;margin:10px 0 0;padding-top:6px;border-top:1px solid #777}
}
`;

/* ---------------------------------------------------------------- chrome */

function siteSearch(id, placeholder, label = "") {
  return `<form class="site-search" role="search" aria-label="Search the site" action="/" method="get">
  <label for="${id}" class="skip">${label || "Search the site"}</label>
  <input id="${id}" name="q" type="search" placeholder="${placeholder}" autocomplete="off"${label ? ` aria-label="${label}"` : ""}>
  <button type="submit">Search</button>
</form>`;
}

function head({ title, desc, seoTitle, seoDesc, canonical, type = "website", published, modified, home = false, hero = "", pageCSS = "", ogImage = `${SITE.url}/og.png`, noindex = false, refresh = false, lang = "hi", alternates = [] }) {
  const en = lang === "en";
  const t = esc(title);
  const d = esc(plain(desc));
  const brandedSeoTitle = seoTitle ? `${seoTitle} | ${SITE.name}` : "";
  const pageTitle = seoTitle ? esc([...brandedSeoTitle].length <= 65 ? brandedSeoTitle : seoTitle) : t;
  const ga4 = esc(SITE.ga4);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${pageTitle}</title>
<meta name="description" content="${seoDesc ? esc(plain(seoDesc)) : d}">
${noindex ? `<meta name="robots" content="${noindex === true ? "noindex" : noindex}">` : ""}${refresh ? `\n<meta http-equiv="refresh" content="5; url=${esc(canonical)}">` : ""}
<link rel="canonical" href="${esc(canonical)}">${alternates.map((a) => `\n<link rel="alternate" hreflang="${a.lang}" href="${esc(a.url)}">`).join("")}
<meta property="og:site_name" content="${esc(SITE.name)} | ${esc(SITE.nameEn)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${en ? "en_IN" : "hi_IN"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(ogImage)}">
${published ? `<meta property="article:published_time" content="${esc(published)}">` : ""}
${modified ? `<meta property="article:modified_time" content="${esc(modified)}">` : ""}
<link rel="icon" href="/icons/sm-192.png" type="image/png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0E1116">
<link rel="apple-touch-icon" href="/icons/sm-192.png">
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.name)}" href="/feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi&family=Mukta:wght@300;400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>${CSS}${pageCSS}</style>
${ga4 ? `<meta name="referrer" content="strict-origin">
<script>(function(){var p=new URLSearchParams(location.search);if(['q','s','search','query','keyword'].some(function(n){return p.has(n);}))return;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','${ga4}',{allow_google_signals:false,allow_ad_personalization_signals:false});var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ga4}';document.head.appendChild(s);})();</script>
` : ""}</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<div class="topband">
<div class="wrap${hero ? "" : " bandpad"}">
${home ? hero : `<header>
<div class="masthead">
  <a class="brand" href="/">
    <img class="mark" src="/icons/sm-192.png" alt="" width="48" height="48">
    <span>
      <span class="eyebrow">${esc(SITE.eyebrow)}</span>
      <p class="wordmark">${esc(SITE.name)} | ${esc(SITE.nameEn)}</p>
    </span>
  </a>
  <div class="header-actions"><button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-menu"><span>Menu</span></button></div>
</div>

</header>
${siteSearch("site-q", "e.g. OTP, fake link, CIBIL")}
<nav id="site-menu" class="site-menu" aria-label="Main menu">
  <a href="/">Home</a><a href="/shabdkosh/">Shabdkosh</a><a href="/pariksha/">Exams</a><a href="/tools/">Tools</a><a href="/#articles">Articles</a><a href="/news/">News</a><a href="/en/">English</a><a href="/how-to-check/">Help Now</a><a href="/faq/">FAQ</a>
</nav>
${!en && TERM_LINKS.re && !home && canonical !== `${SITE.url}/shabdkosh/` ? `<a class="koshbar" href="/shabdkosh/"><span class="kb-ic" aria-hidden="true"><img src="/shabdkosh-emblem.webp" width="96" height="75" alt=""></span><span class="kb-t"><b>शब्दकोश <i>|</i> Shabdkosh</b><span>पैसे के ज़रूरी शब्दों का सीधा मतलब</span></span><span class="kb-go">Open →</span></a>` : ""}
${!en && !home && canonical !== `${SITE.url}/pariksha/` ? `<a class="exambar" href="/pariksha/"><span class="eb-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/></svg></span><span class="eb-t"><b>Exams</b><span>UPSC, SSC, राज्य PSC और Banking परीक्षाओं के Economy / Banking शब्द</span></span><span class="eb-go">Open →</span></a>` : ""}
${hero}`}
</div>
</div>
${home ? "" : '<div class="wrap">'}
`;
}

function foot(home = false, lang = "hi") {
  const en = lang === "en";
  const wa = SITE.whatsapp
    ? `<a href="${esc(SITE.whatsapp)}" target="_blank" rel="noopener">WhatsApp <span class="handle">Seedha Matlab</span></a>`
    : "";
  const ig = SITE.instagram
    ? `<a href="${esc(SITE.instagram)}" target="_blank" rel="noopener">Instagram <span class="handle">@seedhamatlab</span></a>`
    : "";
  const yt = SITE.youtube
    ? `<a href="${esc(SITE.youtube)}" target="_blank" rel="noopener">YouTube <span class="handle">@seedhamatlab</span></a>`
    : "";
  return `
${home ? "" : "</div>"}
<div class="footband">
<div class="wrap">
<footer id="contact">
  <div class="fgrid">
    <div>
      <h2>What This Desk Is</h2>
      <p>${en ? "Rules and warnings in plain language, with a link to the official source in every article." : `नियम और चेतावनियाँ सीधी भाषा में — बिना डर बेचे, बिना वायरल किए। हर पोस्ट के नीचे सरकारी स्रोत का लिंक रहता है ताकि आप खुद जाँच सकें।`}</p>
    </div>
    <div class="footer-contacts">
      <h2>Find Us</h2>
      <div class="links">
        <a href="mailto:${esc(SITE.email)}"><span class="footer-label">Contact </span><span class="handle">${esc(SITE.email)}</span></a>
        <a href="${esc(SITE.url)}/"><span class="footer-label">Website </span><span class="handle">seedhamatlab.com</span></a>
        <div class="footer-social">
          <a href="${esc(SITE.x)}" target="_blank" rel="noopener">X <span class="handle">@seedhamatlab</span></a>
          ${yt}
          ${wa}
          ${ig}
          <span class="handle footer-mobile" aria-hidden="true">@seedhamatlab</span>
        </div>
      </div>
    </div>
    <div class="footer-about">
      <h2>About This Desk</h2>
      <div class="links">
        <a href="/scam-safety/">Suspicious Messages &amp; Scams</a>
        <a href="/paise-ke-adhikar/">Your Money Rights</a>
        <a href="/sampadakiya/">Editorial</a>
        <a href="/bank-karmchari/">Bank Staff</a>
        <a href="/faq/">FAQ</a>
        <a href="/pariksha/">Exams</a>
        ${TERM_LINKS.re ? `<a href="/shabdkosh/">Money Shabdkosh</a>` : ""}
        <a href="/about/">About Us</a>
        <a href="/source-policy/">Source Policy</a>
        <nav aria-label="Verification and Corrections">
          ${trustPageLink(HOW_WE_VERIFY)}
          ${trustPageLink(CORRECTIONS)}
        </nav>
        <a href="/contact/">Contact</a>
        <a href="/privacy/">Privacy Policy</a>
        <a href="/disclaimer/">Disclaimer</a>
        <a href="/feed.xml">RSS Feed <span class="handle">· Follow without an app</span></a>
      </div>
    </div>
    <div class="footer-numbers">
      <h2>Important Numbers</h2>
      <div class="links">
        <a href="${HELP_URLS.cyber}" target="_blank" rel="noopener"><span class="footer-label">Cyber Fraud </span><span class="handle">1930</span></a>
        <span class="footer-mobile" aria-hidden="true">·</span>
        <a href="${HELP_URLS.consumer}" target="_blank" rel="noopener"><span class="footer-label">Consumer Helpline </span><span class="handle">1915</span></a>
        <span class="footer-mobile" aria-hidden="true">·</span>
        <a href="${HELP_URLS.bank}" target="_blank" rel="noopener" aria-label="RBI Complaint CMS Portal"><span class="footer-hotline">RBI Complaint <span class="handle">CMS Portal</span></span><span class="handle footer-mobile">RBI Complaint CMS Portal</span></a>
      </div>
    </div>
  </div>
  <p class="fine">${en ? "This is general information, not legal or financial advice. For your own case, check the official source or ask a qualified professional." : `यह सामान्य जानकारी है, कानूनी या वित्तीय सलाह नहीं। अपने मामले में आधिकारिक स्रोत या पेशेवर से पुष्टि करें।`}</p>
  ${home ? '<p class="photo-note">ख़बरों की तस्वीरें प्रतीकात्मक हैं और AI से बनी हैं।</p>\n  ' : ""}<div class="copyright">${home ? "" : '<img src="/icons/sm-192.png" alt="Seedha Matlab logo" width="27" height="27">'}<span>© ${new Date().getFullYear()} Seedha Matlab · Independent public-awareness content</span></div>
</footer>
</div>
</div>
<script>
(function(){
  var button=document.querySelector('.menu-toggle'), menu=document.getElementById('site-menu');
  function toggle(open){
    button.setAttribute('aria-expanded',String(open));
    menu.classList.toggle('is-open',open);
  }
  button.addEventListener('click',function(){toggle(button.getAttribute('aria-expanded')!=='true');});
  function escape(event){
    if(event.key==='Escape' && button.getAttribute('aria-expanded')==='true' && button.getClientRects().length){
      toggle(false);
      button.focus();
    }
  }
  button.addEventListener('keydown',escape);
  menu.addEventListener('keydown',escape);
})();
</script>
${SITE.cfAnalytics ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(SITE.cfAnalytics)}"}'></script>` : ""}
</body>
</html>`;
}

/* ---------------------------------------------------------------- pages */

function infoVisual(p, feature = false) {
  const c = CARDS[p.id];
  if (!c) return "";
  return `<div class="visual${feature ? " visual-feature" : ""}" data-cat="${esc(p.cat)}" data-sev="${esc(p.severity || "info")}" role="img" aria-label="${esc(`${c.headline}: ${c.points.join(', ')}`)}">
    <div class="v-top"><span>${esc(c.label)}</span><span class="v-icon" aria-hidden="true">${esc(c.icon)}</span></div>
    <div><strong>${esc(c.headline)}</strong><ul>${c.points.map((point) => `<li>${esc(point)}</li>`).join("")}</ul></div>
    <small>Seedha Matlab · ${esc((p.sources || [])[0]?.label.split(" — ")[0] || "Official source")} · checked ${fmtDateEn(p.verified || p.date)}</small>
  </div>`;
}

function entryHTML(p) {
  const hay = esc(postHay(p));
  const href = `/p/${encodeURIComponent(p.id)}/`;
  if (p.pinned) {
    return `<a class="entry pinned" href="${href}" data-cat="${esc(p.cat)}" data-text="${hay}">
  ${infoVisual(p)}
  <div>
    <span class="alertlabel">Latest ${esc(SEV[p.severity] || SEV.info)} · ${fmtDateEn(p.date)}</span>
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.summary)}</p>
  </div>
</a>`;
  }
  return `<a class="entry" href="${href}" data-cat="${esc(p.cat)}" data-text="${hay}">
  ${infoVisual(p)}
  <div class="meta"><i class="cdot" style="background:${catColor(p.cat)}"></i>${fmtDateStack(p.date)}</div>
  <div>
    <div class="catname" style="color:${catColor(p.cat)}">${esc(catLabel(p.cat))}</div>
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.summary)}</p>
  </div>
</a>`;
}

// ---- poori site ki khoj: home aur shabdkosh dono /search.json se ek-doosre ke natije dikhate hain ----
const searchHay = (parts) => parts.join(" ").replace(/\[\^\d+\]/g, " ").replace(/\s+/g, " ").toLowerCase();
// Sampadakiya aur bank karmchari ke lekh khoj me sirf sheershak, saar aur tag se milta hai, taaki "otp" jaisi khoj me madad wale lekh peeche na jaayen.
const postHay = (p) => searchHay([p.title, p.summary, p.cat === "editorial" || p.cat === "staff" || p.khabar ? "" : p.body, (p.tags || []).join(" "), catName(p.cat)]);
const termHay = (t) => searchHay([t.term, t.full, t.fullEn, t.one, (t.aliases || []).join(" ")]);
const XSEARCH_JS = `
var SMX=(function(){
  var data=null,state=0,cbs=[];
  function fire(){var c=cbs;cbs=[];c.forEach(function(f){f();});}
  function load(cb){
    if(cb)cbs.push(cb);
    if(state>1){fire();return;}
    if(state===1)return;
    state=1;
    fetch('/search.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){data=j;state=2;fire();}).catch(function(){state=3;fire();});
  }
  var SYN=[[["ओटीपी", "ओ टी पी"], ["otp"]], [["यूपीआई पिन", "यूपीआई पिन"], ["upi pin"]], [["यूपीआई", "यू पी आई"], ["upi"]], [["पिन"], ["pin"]], [["ईपीएफओ"], ["epfo"]], [["पीएफ", "ईपीएफ"], ["epf"]], [["केवाईसी"], ["kyc"]], [["सिबिल"], ["cibil"]], [["एफआईआर"], ["fir "]], [["आरबीआई"], ["rbi"]], [["एटीएम"], ["atm"]], [["पैन कार्ड", "पैन"], ["pan "]], [["सीवीवी"], ["cvv"]], [["एमडीआर"], ["mdr"]], [["रेपो"], ["repo rate"]], [["सिम"], ["sim "]], [["क्यूआर"], ["qr"]], [["डिजिटल अरेस्ट"], ["digital arrest"]], [["लोन"], ["loan"]], [["नॉमिनी", "नोमिनी"], ["nominee"]], [["paise kat", "paisa kat", "paise cut", "paisa cut", "paise chale", "paisa chala", "paise gaye", "paisa gaya", "पैसे कट", "पैसा कट", "पैसे चले", "पैसा चला", "पैसे गए", "पैसा गया", "money deducted"], ["पैसा कट"]], [["fraud ho", "froud", "thagi", "thugi", "dhokha", "धोखा", "फ्रॉड", "फ़्रॉड"], ["fraud", "ठगी"]], [["otp bata", "otp de diya", "pin bata", "pin de diya", "ओटीपी बता", "पिन बता"], ["otp", "upi pin"]], [["khata", "khaata"], ["खाता", "account"]], [["freeze", "फ्रीज", "फ़्रीज़", "खाता बंद", "account band", "khata band"], ["freeze"]], [["refund", "रिफंड", "रिफ़ंड", "paise wapas", "paisa wapas", "पैसे वापस", "पैसा वापस"], ["refund"]], [["shikayat", "complaint"], ["शिकायत"]], [["bima"], ["बीमा", "insurance"]]];
  // Match these alternatives against the whole query to avoid expanding unrelated English searches.
  var QUERY_ALIASES=[
    [["जीएसटी", "जी एस टी", "gst ka matlab"], "gst"],
    [["एमएसएफ", "एम एस एफ"], "msf"],
    [["एफडी", "एफ डी", "fixd deposit"], "fixed deposit"],
    [["जीडीपी", "जी डी पी"], "gdp"],
    [["एनईएफटी", "एन ई एफ टी"], "neft"],
    [["आरटीजीएस", "आर टी जी एस"], "rtgs"],
    [["क्रेडिट कार्ड"], "credit card"],
    [["डेबिट कार्ड"], "debit card"],
    [["infaltion"], "inflation"],
    [["pasport"], "passport"],
    [["sum asured"], "sum assured"],
    [["mutal fund"], "mutual fund"],
    [["hom loan"], "home loan"],
    [["incom tax"], "income tax"],
    [["digitial arrest"], "digital arrest"],
    [["kyc kya hai"], "kyc"]
  ];
  function vars(v){
    v=String(v||'').trim().toLowerCase().replace(/\\s+/g,' ');
    var out=[v];
    var simple=v.normalize('NFD').replace(/\u093c/g,'').normalize('NFC');
    if(simple!==v)out.push(simple);
    QUERY_ALIASES.forEach(function(s){
      if(s[0].indexOf(simple)>-1&&out.indexOf(s[1])<0)out.unshift(s[1]);
    });
    SYN.forEach(function(s){
      if(s[0].some(function(p){return v.indexOf(p)>-1;}))s[1].forEach(function(t){if(out.indexOf(t)<0)out.push(t);});
    });
    return out;
  }
  function find(v,kind){
    if(!data||v.length<2)return [];
    var out=[],vs=vars(v);
    data.forEach(function(d,i){
      if(d.k!==kind)return;
      var r=9;
      vs.forEach(function(w,j){
        if(d.x.indexOf(w)===-1)return;
        var b=j?4:0,rr=b+3;
        (d.n||[]).forEach(function(n){var q=n===w?0:n.indexOf(w)===0?1:n.indexOf(w)>-1?2:3;if(b+q<rr)rr=b+q;});
        if(rr<r)r=rr;
      });
      if(r<9)out.push([r,i,d]);
    });
    out.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
    return out.map(function(o){return o[2];});
  }
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function fill(box,v,kind,label,max,moreHref,moreText){
    if(!box)return 0;
    var res=find(v,kind);
    box.textContent='';
    if(!res.length){box.hidden=true;return 0;}
    box.appendChild(el('div','listhead',label+' — '+res.length));
    var list=el('div','termlist');
    res.slice(0,max).forEach(function(d){
      var a=el('a','termcard'+(d.k==='t'?'':' xp'));
      a.href=d.u;
      a.appendChild(el('span','k',d.g));
      a.appendChild(el('strong','',d.t));
      a.appendChild(el('span','s',d.s));
      list.appendChild(a);
    });
    box.appendChild(list);
    if(res.length>max&&moreHref){
      var m=el('a','xmore',moreText.replace('#',res.length));
      m.href=moreHref+encodeURIComponent(v);
      box.appendChild(m);
    }
    box.hidden=false;
    return res.length;
  }
  function fromUrl(){var m=/[?&]q=([^&]*)/.exec(location.search);if(!m)return '';try{return decodeURIComponent(m[1].replace(/\\+/g,' ')).trim();}catch(e){return '';}}
  return {load:load,fill:fill,fromUrl:fromUrl,vars:vars,pending:function(){return state<2;}};
})();
`;

function searchIndex(posts, terms, catalog) {
  const md = (s) => plain(String(s || "").replace(/\[\^\d+\]/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*#>`]/g, " "));
  const idx = [];
  terms.forEach((t) => idx.push({
    k: "t", u: `/shabdkosh/${encodeURIComponent(t.id)}/`, t: t.term, s: t.one, g: `Term · ${t.group}`,
    n: [t.term].concat(t.aliases || []).map((n) => String(n).toLowerCase()), x: termHay(t),
  }));
  posts.forEach((p) => idx.push({
    k: "p", u: `/p/${encodeURIComponent(p.id)}/`, t: p.title, s: p.summary, g: `Article · ${catLabel(p.cat)}`, x: postHay(p),
  }));
  // Restore earlier labels in context so searches can span a label and its surrounding text.
  const legacyLabels = {
    "Source Policy": "स्रोत नीति",
    "Privacy Policy": "निजता नीति",
    "About Us": "हमारे बारे में",
    Contact: "संपर्क",
    FAQ: "सवाल-जवाब",
    "By Exam": "परीक्षा के हिसाब से",
    "All Terms by Topic": "विषय के हिसाब से सारे शब्द",
    "Syllabus Match": "Syllabus से मेल",
    "Keep in Mind": "ध्यान रखें",
    "Source Verified": "स्रोत से जाँचा",
  };
  const labelPattern = new RegExp(`\\b(?:${Object.keys(legacyLabels).join("|")})\\b`, "g");
  const page = (slug, title, desc, text, keywords = []) => idx.push({
    k: "s", u: `/${slug}/`, t: title, s: desc, g: "Page", x: searchHay([title, desc, md(text), ...keywords]),
  });
  PAGES.forEach((pg) => {
    const body = [pg.body, pg.body2 || ""].join(" ");
    const keywords = [pg.label, pg.linkLabel].filter(Boolean);
    let legacyBody = body;
    if (pg.slug === "how-to-check") {
      legacyBody = legacyBody.replaceAll("[FAQ](/faq/)", "[अक्सर पूछे सवाल](/faq/)")
        .replaceAll("[Source Policy](/source-policy/)", "[हमारी source policy](/source-policy/)");
      keywords.push("स्रोत नीति", "Help Now");
    }
    legacyBody = legacyBody.replace(labelPattern, (label) => legacyLabels[label]);
    if (legacyBody !== body) keywords.push(pg.title, pg.desc, md(legacyBody));
    page(pg.slug, pg.title, pg.desc, body, keywords);
  });
  HUBS.forEach((h) => page(h.slug, h.title, h.desc, h.lead, [h.label]));
  for (const hub of catalog.hubs) {
    if (hub.count) page(hub.url.slice(1, -1), hub.name, hub.intro, "");
  }
  page("faq", "सवाल-जवाब", "जो सवाल सबसे ज़्यादा आते हैं, उनके सीधे जवाब।", FAQ.map((f) => `${f.q} ${f.a}`).join(" "), ["FAQ"]);
  for (const { slug, title, desc } of toolPages) page(slug, title, desc, "");
  return idx;
}

const LIST_JS = `
(function(){
  var q=document.getElementById('q'), entries=[].slice.call(document.querySelectorAll('.home-post'));
  var chips=[].slice.call(document.querySelectorAll('.cats .chip')), empty=document.getElementById('empty');
  var head=document.getElementById('listhead'), cat='all';
  var xt=document.getElementById('xterms'), xs=document.getElementById('xpages'), more=document.getElementById('home-more');
  function apply(){
    var term=(q.value||'').trim().toLowerCase(), shown=0, vs=SMX.vars(term);
    entries.forEach(function(el){
      var tx=el.getAttribute('data-text');
      var ok=(cat==='all'||el.getAttribute('data-cat')===cat) &&
             (!term||vs.some(function(w){return tx.indexOf(w)!==-1;}));
      el.hidden=!ok; if(ok) shown++;
    });
    var tn=SMX.fill(xt,term,'t','In Shabdkosh',6,'/shabdkosh/?q=','See all # results in Shabdkosh →');
    var sn=SMX.fill(xs,term,'s','More Pages',20);
    var wait=term.length>1&&SMX.pending();
    empty.hidden=shown>0||tn+sn>0||wait;
    var filtering=!!term||cat!=='all';
    if(more){
      more.hidden=!more.querySelector('.home-post:not([hidden])');
      if(filtering&&!more.hidden)more.open=true;
    }
    head.textContent=filtering?'In Articles — '+shown:'';
  }
  function search(){if(SMX.pending())SMX.load(apply);apply();}
  q.addEventListener('input',search);
  q.addEventListener('focus',function(){SMX.load(apply);});
  function jump(){
    var target=document.getElementById('articles');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  q.form.addEventListener('submit',function(e){e.preventDefault();search();jump();});
  [].slice.call(document.querySelectorAll('.popular a[data-q]')).forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();q.value=a.getAttribute('data-q');search();jump();});
  });
  chips.forEach(function(b){
    b.addEventListener('click',function(){
      cat=b.getAttribute('data-cat');
      chips.forEach(function(o){o.setAttribute('aria-pressed',String(o===b));});
      apply();
    });
  });
  var uq=SMX.fromUrl();
  if(uq){q.value=uq;SMX.load(apply);apply();jump();}
})();
`;


const HOME_CSS = `
.wrap{max-width:1274px}
a.skip{min-height:44px}
body{background:#f4f5f0}
main .topband{background:linear-gradient(var(--band) 8%,var(--band-2))}
.topband,.home-main{overflow-wrap:anywhere}
.masthead{padding:16px 0 0;gap:8px}
.masthead .brand{display:flex;min-height:44px}
.masthead .mark{width:50px;height:50px}
.masthead .wordmark{font-size:36px}
.masthead h1{font:500 15px/1.4 var(--sans);margin:5px 0;color:#cdd4db}
.home-search{width:min(58%,560px)}
.home-search form{margin:0;max-width:none}
.home-search input,.home-search button{background:#ffffff12;border:1px solid #ffffff45;color:white;border-radius:10px}
.home-search input::placeholder{color:#bcc5d0}
.home-intro{font-size:14px;margin:6px 0 0;line-height:1.4;color:#cdd4db}
.popular{margin:0;gap:6px}
.popular a{padding:0 4px;background:none;border:0;min-width:44px;justify-content:center;font-size:13px}
#site-menu{display:flex;gap:clamp(16px,2.2vw,34px);overflow-x:auto;margin:0;padding:0 0 6px;border:0;border-bottom:1px solid #ffffff26;border-radius:0;background:none}
#site-menu a{flex:none;display:grid;place-items:center;min-width:44px;padding:0;background:none;font-size:16px;color:#d9dfe5}
#site-menu a:first-child,.story small{color:var(--gold)}
#site-menu a:last-child{color:#ffc1b5;margin-left:auto}
#site-menu a:focus-visible{outline-offset:-2px}
#site-menu a:hover,.story:hover :is(h2,h3),.dictionary a:hover{text-decoration:underline}
.front{display:grid;grid-template-columns:1.75fr 1fr;gap:36px;padding:22px 0 44px}
.story{display:block;text-decoration:none;line-height:1.45;min-width:0}
.story small{display:block;font-size:14px;font-weight:600;margin-bottom:6px}
.story h3{margin:0;font:600 22px/1.42 var(--sans)}
.story img,.book img{display:block;object-fit:cover;width:100%;height:100%}
.headline,.opinion,.book{position:relative;border-radius:14px;overflow:hidden;background:var(--band)}
.headline{display:flex;align-items:end;min-height:clamp(420px,39.5vw,540px);padding:clamp(22px,3vw,40px)}
.headline img,.book img{position:absolute;inset:0}
.headline.compact img{left:auto;width:58%;height:100%;object-position:center}
.headline.compact:after{background:linear-gradient(90deg,var(--band) 43%,#0e1116ed 48%,transparent 76%)}
.headline:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#080d14ef,#080d14bf 60%,transparent 80%)}
.headline div{position:relative;z-index:1;width:59%}
.headline.compact div{width:46%;overflow-wrap:anywhere}
.headline h2{font:400 clamp(32px,3.6vw,48px)/1.3 var(--serif);margin:0;color:white}
.headline h2.long{font-size:clamp(27px,2.75vw,38px)}
.headline p{font-size:18px;margin:12px 0 0;color:#edf1f5}
.side-news{display:grid;grid-auto-rows:1fr}
.brief{display:flex;align-items:center;gap:20px;padding:18px 0}
.brief:first-child{padding-top:0}
.brief+.brief{border-top:1px solid #ffffff26}
.brief img{width:38%;height:auto;aspect-ratio:1.28;flex:none;border-radius:9px}
.brief h3.long{font-size:19px}
.home-sos{background:var(--stamp);color:white;box-shadow:0 0 0 100vmax var(--stamp);clip-path:inset(0 -100vmax)}
.home-sos-card{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 24px;padding:20px 0 8px}
.home-sos h2{font:400 25px/1.35 var(--serif);margin:0 0 4px}
.home-sos p{font-size:14px;line-height:1.45;margin:0}
.home-sos-actions{display:flex;flex-wrap:wrap;gap:9px}
.home-sos a{display:inline-flex;align-items:center;justify-content:center}
.home-sos a:focus-visible{outline-color:white}
.home-sos-actions a{gap:4px;padding:8px 15px;border:1px solid #ffffff85;border-radius:9px;font-weight:600;text-decoration:none}
.home-sos-actions .home-call{background:white;color:var(--stamp)}
.home-sos-source{margin-block:-12px}
.home-sos .home-consumer{text-align:right}
.home-routes{display:grid;grid-template-columns:repeat(6,1fr);gap:1px;margin:34px 0 54px;background:var(--line-soft);border-radius:14px;overflow:hidden;box-shadow:0 18px 32px -20px #13202c44}
.home-routes a{display:block;background:white;padding:24px 20px;text-decoration:none}
.home-routes a:focus-visible{outline-offset:-3px}
.home-routes h3{font:700 19px/1.35 var(--sans);margin:10px 0 2px}
.home-routes small{color:var(--ink-2);font-size:14px}
.useful-head,.dict-name,.dict-links,.dict-links a{display:flex;align-items:center}
.useful-head{justify-content:space-between;gap:8px;margin-bottom:20px}
.useful-head a{display:grid;place-items:center;white-space:nowrap;color:var(--verify);text-decoration:none;font-weight:600}
.useful h2,.dictionary h2{font:400 clamp(28px,2.6vw,36px)/1.3 var(--serif);margin:0}
.useful-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;align-items:start}
.useful-grid img{height:auto;aspect-ratio:1.5;border-radius:14px}
.feature small{margin-top:16px;color:var(--category)}
.feature h3.long{font-size:20px}
.feature.no-photo{padding:26px;background:white;border-radius:14px;border-top:5px solid var(--verify)}
.feature.no-photo small{margin-top:0}
.feature.no-photo p{font-size:17px;line-height:1.65;color:var(--ink-2);margin:18px 0 0}
.opinion{background:var(--verify);color:white}
.opinion img{border-radius:0}
.opinion div{padding:20px 24px}
.opinion small{color:#ffe19a}
.opinion h3{font:400 25px/1.4 var(--serif)}
.dictionary{display:grid;grid-template-columns:43% 1fr;gap:5%;margin:54px 0;padding-top:54px;border-top:1px solid var(--line)}
.dict-name,.dict-links a,.meanings b{color:var(--c-bank);text-decoration:none;font-weight:600}
.dict-name{gap:12px;width:fit-content;margin-bottom:8px}
.dict-name img{width:58px;height:40px}
.dictionary p{font-size:18px;color:var(--ink-2);margin:12px 0 18px}
.dictionary form{padding:5px;max-width:none;background:white;border:1px solid var(--line);border-radius:12px}
.dictionary input{border:0}
.dictionary input::placeholder{color:var(--ink-2)}
.dictionary button{background:var(--band);color:white;border:0;font-weight:600;padding:0 18px}
.meanings{display:grid;grid-template-columns:1fr 1fr;column-gap:32px}
.meanings a{padding:16px 0;border-bottom:1px solid var(--line);color:var(--ink-2);text-decoration:none;line-height:1.5}
.meanings b{display:block;font:400 23px/1.4 var(--serif)}
.dict-links{margin-top:20px;gap:4px 18px;flex-wrap:wrap;font-size:14px}
.dict-links a:first-child{background:var(--gold);color:var(--gold-ink);border-radius:10px;padding:10px 20px;font-size:17px;font-weight:700}
.home-hero{border-top:1px solid var(--line);padding:26px 0 0}
.home-hero .mw-line{color:var(--ink);font:400 clamp(19px,2vw,28px)/1.5 var(--serif)}
.home-hero .mw-note,.home-hero .mw-note button,.home-hero .mw-stop{color:var(--ink);border-color:var(--ink-2)}
.exam-links a:focus-visible,footer a:focus-visible{outline-color:var(--gold)}
.home-hero button:focus-visible{outline-color:var(--verify)}
.home-hero .mw-hero{margin:0}
.home-hero button{min-height:44px;min-width:44px}
.photo-note{font-size:14px;color:var(--on-dark-2)}
@media(scripting:none){.menu-toggle,.home-main .controls,.mw-ctl{display:none}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(max-width:1050px){
  .front{grid-template-columns:1.4fr 1fr;gap:22px}
  .brief{gap:12px}
  .brief h3.long{font-size:17px}
  .home-routes{grid-template-columns:repeat(3,1fr)}
  .useful-grid{gap:20px}
  .headline img{object-position:79% center}
  .headline div{width:74%}
  .headline:after{background:linear-gradient(90deg,#080d14f0,#080d14bf 74%,transparent)}
}
@media(max-width:900px){
  .home-sos .home-consumer{text-align:left}
  .home-sos-actions{margin:8px 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .home-sos-actions a{padding-inline:2px;font-size:14px}
  .meanings{grid-template-columns:1fr}
  .dictionary{grid-template-columns:36% 1fr;gap:24px}
  .book{max-height:500px}
}
@media(min-width:380px) and (max-width:439px){
  .home-sos-actions a{font-size:12px}
}
@media(max-width:379px){
  .home-sos-actions{grid-template-columns:repeat(2,minmax(0,1fr))}
  .home-sos-actions .home-call{grid-column:1/-1}
}
@media(max-width:759px){
  .masthead{flex-wrap:wrap}
  .masthead .wordmark{font-size:clamp(23px,7.5vw,29px)}
  .masthead .mark{width:44px;height:44px}
  .masthead h1{font-size:13px}
  .home-search{width:100%}
  .popular{gap:2px;justify-content:space-between}
  .popular a{font-size:12px;padding:0}
  #site-menu{gap:24px}
  #site-menu.is-open{flex-wrap:wrap;gap:4px 22px}
  #site-menu.is-open a:last-child{margin:0}
  .front,.useful-grid,.dictionary{grid-template-columns:1fr}
  .front{padding:20px 0 26px}
  .headline{min-height:470px;padding:160px 20px 22px}
  .headline img{object-position:10% center}
  .headline div{width:100%}
  .headline h2.long{font-size:clamp(24px,6.9vw,31px)}
  .headline:after{background:linear-gradient(transparent 105px,#090d14c9 160px,#090d14f7 95%)}
  .headline.compact{display:grid;grid-template-rows:1fr 1fr;padding:0}
  .headline.compact img{width:100%;height:58%}
  .headline.compact:after{background:linear-gradient(transparent 30%,#0e1116ed 50%,var(--band) 58%)}
  .headline.compact div{grid-row:2;width:100%;padding:0 20px 22px}
  .headline.no-photo{padding-top:22px;min-height:0}
  .headline p{font-size:16px}
  .brief,.brief:first-child{padding:14px 0;gap:16px;border-top:1px solid #ffffff26}
  .brief img{width:33%;aspect-ratio:1.32}
  .brief h3,.brief h3.long{font-size:17px}
  .side-news{grid-auto-rows:auto}
  .home-sos h2{font-size:22px}
  .home-routes{grid-template-columns:1fr 1fr;margin:22px 0 36px}
  .home-routes a{padding:20px 16px}
  .home-routes h3{font-size:18px}
  .useful-grid{gap:30px}
  .opinion{background:#0a1616}
  .opinion img{aspect-ratio:1.1}
  .opinion:not(.no-photo) div{position:relative;margin-top:-140px;background:linear-gradient(transparent,#0a1616ed 110px,#0a1616);padding-top:108px}
  .dictionary{margin:36px 0;padding-top:36px}
  .book{height:clamp(240px,77vw,390px)}
  .dictionary p{font-size:16px}
}

.home-section{margin-block:32px}
.home-section h2{font:400 clamp(26px,2.6vw,36px)/1.35 var(--serif);margin:0 0 10px;letter-spacing:-.01em}
.home-section h3{font-size:19px;line-height:1.35;margin:0}
.home-section .home-lead{color:var(--ink-2);margin:0 0 12px}
.home-main a{min-height:44px;min-width:44px}
.home-posts,.home-trust,.home-section .economy-cards{display:grid;gap:16px}
.home-trust a{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);text-decoration:none}
.home-posts p,.home-trust p{font-size:15.5px;line-height:1.5;margin:0;color:var(--ink-2)}
.home-posts,.home-trust{grid-template-columns:repeat(3,minmax(0,1fr))}
.home-posts a{display:flex;flex-direction:column;gap:8px;height:100%;padding:16px 18px;border-radius:16px;border-top:6px solid var(--post-category);text-decoration:none}
.home-post a:has(>img){overflow:hidden}
.home-post a>img{flex:none;width:calc(100% + 36px);height:auto;aspect-ratio:16/9;object-fit:cover;margin:-16px -18px 4px}
.home-post-category{color:var(--post-category);font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.home-post-meta{display:flex;gap:6px 10px;align-items:center;flex-wrap:wrap;margin-top:auto;padding-top:6px;font-size:14px;color:var(--ink-2)}
.home-post-verified{background:var(--accent-soft);color:var(--verify);border-radius:999px;padding:2px 10px;font-weight:700}
.home-main .cats{flex-wrap:wrap;overflow:visible}
.home-main .listhead,.home-main .empty,.home-main .termcard .k{color:var(--ink-2)}
.home-main .xmore{display:inline-flex;align-items:center;color:var(--verify);font-weight:700}
.home-article-actions{display:grid;grid-template-columns:8rem minmax(0,1fr);column-gap:8px;align-items:start;margin-top:12px}
.home-more{grid-area:1/1/2/-1;margin:0}
.home-more summary,.home-main #all-news{min-height:44px;margin:0;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--verify);font-size:1rem;font-weight:700;line-height:26px;text-decoration:none}
.home-more summary{width:8rem;white-space:nowrap}
.home-more[open] .home-posts{margin-top:12px}
.home-main #all-news{grid-area:1/2;justify-self:start;white-space:nowrap}
.home-more[hidden] + #all-news,.home-article-actions > #all-news:first-child{grid-column:1/-1}
.home-more summary:hover,.home-main #all-news:hover{border-color:var(--verify);text-decoration:underline}
.staff-block,.money{margin:clamp(44px,7vw,96px) 0}
.staff-block h2,.money h2,.exam-band h2{font:400 clamp(28px,2.6vw,36px)/1.35 var(--serif);margin:0 0 20px}
.staff-grid,.exam-band,.money.with-claim,.home-calculators,.emi-example,.other-tools,.exam-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.staff-grid{gap:44px}
.staff-column .staff-cover{display:flex;align-items:end;position:relative;isolation:isolate;overflow:hidden;border-radius:14px;background:var(--band);color:white;min-height:clamp(340px,32vw,440px)}
.staff-cover img,.exam-band img{position:absolute;inset:0;z-index:-1;width:100%;height:100%;object-fit:cover}
.staff-cover div{width:100%;padding:106px 28px 26px;background:linear-gradient(transparent,#0e1116ea 100px,var(--band))}
.staff-cover h3{font-size:24px}
.staff-link,.staff-more{display:block;padding:15px 2px;line-height:1.5;text-decoration:none;font-size:18px;font-weight:600}
.staff-link{border-bottom:1px solid var(--line-soft)}
.staff-link span{display:inline-block;color:var(--c-insurance);background:#eee8f6;border-radius:20px;font-size:14px;padding:2px 10px;margin-right:8px}
.staff-more,.all-tools{color:var(--verify);font-weight:600}
.staff-column a:hover,.all-tools:hover{text-decoration:underline}
.exam-band{position:relative;isolation:isolate;align-items:center;gap:52px;min-height:450px;color:white;background:var(--band);box-shadow:0 0 0 100vmax var(--band);clip-path:inset(0 -100vmax);padding:52px 0}
.exam-band img{left:auto;right:calc((100% - 100vw)/2);width:62vw;object-position:center 45%;mask-image:linear-gradient(90deg,transparent,#0003 23%,#0009 50%)}
.exam-band strong{color:var(--gold);font-size:14px}
.exam-band p{color:#e1e5ea;font-size:18px;margin:0}
.exam-links a{border:1px solid #ffffff38;border-radius:14px;background:#0e1116e6;color:#e1e5ea;text-decoration:none;padding:20px 24px;line-height:1.45}
.exam-links h3,.other-tools h3{margin:0 0 5px;font:400 25px/1.4 var(--serif);color:white}
.money{margin-top:54px}
.money.with-claim{grid-template-columns:1.25fr 1fr;gap:56px}
.with-claim .home-calculators{grid-template-columns:1fr}
.money img{height:auto;aspect-ratio:1.5;border-radius:14px}
.home-calculators a{display:block;text-decoration:none}
.home-calculators .emi-example{display:grid;gap:0;border-radius:14px;overflow:hidden;background:white;box-shadow:0 12px 22px #15202b12}
.emi-inputs,.emi-result{display:flex;flex-direction:column;justify-content:center;padding:clamp(18px,2.2vw,32px)}
.emi-inputs{gap:20px;color:var(--ink-2)}
.emi-inputs b{float:right;color:var(--ink);font-size:18px}
.emi-inputs div:after{content:"";display:block;clear:both;height:5px;border-radius:6px;background:linear-gradient(90deg,var(--verify) var(--length,42%),var(--line-soft) 0);margin-top:6px}
.emi-inputs div:nth-child(2){--length:35%}
.emi-inputs div:last-child{--length:66%}
.emi-result{color:white;background:var(--verify)}
.emi-result b{font:400 clamp(40px,4.6vw,64px)/1.3 var(--serif)}
.home-calculators small{display:block;line-height:1.5;font-size:15px}
.other-tools a{padding:18px 22px;background:white;border-radius:12px;color:var(--ink-2)}
.other-tools h3{color:var(--ink)}
.home-percent{display:none}
.all-tools{grid-column:1/-1;justify-self:end;text-align:right}
.all-tools h3{font-size:17px;margin:0}
.all-tools small{color:var(--ink-2)}
@media(max-width:1050px){
  .staff-grid,.money.with-claim,.exam-band{gap:24px}
  .staff-cover div{padding:102px 18px 20px}
  .staff-cover h3{font-size:20px}
  .exam-links a,.other-tools a{padding:16px}
  .home-calculators,.money.with-claim{grid-template-columns:1fr}
}
@media(max-width:759px){
  .staff-grid,.exam-band,.emi-example{grid-template-columns:1fr}
  .staff-column .staff-cover{min-height:clamp(330px,85vw,440px)}
  .staff-link,.staff-more{font-size:17px}
  .exam-band{padding:200px 0 36px}
  .exam-band img{width:100vw;height:270px;mask-image:linear-gradient(#000 30%,transparent 84%)}
  .exam-band p{font-size:16px}
  .exam-links a{background:#ffffff14;font-size:15px}
  .exam-links h3,.other-tools h3{font-size:22px}
  .exam-links,.other-tools{gap:10px}
  .money{margin-top:36px}
  .emi-result b{font-size:52px}
}
.home-trust a{border-left:4px solid var(--verify)}
.home-trust p{margin-top:4px}
.home-trust h3{font-size:17px}
.home-section .economy-card{height:100%;padding:14px 16px;border-radius:14px}
.home-section a.home-box{display:block;height:100%;min-height:44px;padding:0;border-radius:14px;overflow:hidden}
.home-box img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
.home-box > div{padding:12px 14px}
.home-section .catalog-links,.home-section .quickpaths{margin:0;gap:12px}
.home-section .catalog-links{grid-template-columns:repeat(4,minmax(0,1fr))}
.home-section .catalog-links > li:last-child:nth-child(4n+3){grid-column:span 2}
.home-section .catalog-links a{text-decoration:none}
.home-section .catalog-links a:is(:hover,:focus){text-decoration:underline;text-underline-offset:3px}
.home-section .catalog-links small{color:var(--ink-2);font-size:14px}
.home-section .quickpaths{grid-template-columns:repeat(5,minmax(0,1fr))}
.home-section .quickpaths a:hover,.home-section .termcard:hover{transform:none}
.home-main a:hover h3{text-decoration:underline;text-underline-offset:3px}
.home-main a:hover{border-color:var(--verify)}
.home-main .home-posts a:hover{border-top-color:var(--post-category)}
.home-sos-actions .home-call:hover{border-color:var(--stamp)}
.home-sos-actions a:hover{text-decoration:underline}
@media(min-width:1051px){
  .fgrid{grid-template-columns:1fr 1fr 2fr 1fr}
  .footer-about .links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .footer-about a{flex-wrap:wrap;gap:0 4px}
}
.headline.no-photo,.staff-column .staff-cover.no-photo{min-height:0;align-self:start}
.headline.no-photo div{width:100%}
.staff-cover.no-photo div{padding:24px}
.home-main{padding-bottom:64px}
.home-main .home-section:last-child{margin-bottom:0}
.footband{margin-top:0}
.footer-contacts .handle{font-size:12px}
.home-main .quickpaths span,.home-main .chip,.home-main .listhead,footer p,.links a{font-size:14px}
@media(max-width:759px){
  .home-main{padding-bottom:40px}
  .home-posts p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
}
footer h2{font:600 13px var(--sans);text-transform:uppercase;color:var(--gold);margin:0 0 9px}
@media(max-width:900px){
  .home-sos-card{grid-template-columns:minmax(0,1fr)}
  .home-section .quickpaths{grid-template-columns:repeat(2,minmax(0,1fr))}
  .home-section .quickpaths > a:last-child:nth-child(odd){grid-column:1/-1}
}
@media(max-width:700px){
  .home-hero .mw-hero{display:grid;grid-template-columns:84px minmax(0,1fr);text-align:start}
  .home-hero .mw-stage{width:84px;height:82px}
  .home-hero .mw-stage>img{width:62px;left:11px;top:7px}
  .home-hero .mw-ctl{justify-content:flex-start}
  .home-hero .mw-line{display:inline-block;margin-top:5px}
  .home-section{margin-block:24px}
  .home-section h2{font-size:26px}
  .home-posts,.home-trust{grid-template-columns:minmax(0,1fr)}
  .home-section .catalog-links{grid-template-columns:repeat(2,minmax(0,1fr))}
  .home-section .catalog-links > li:last-child:nth-child(odd){grid-column:1/-1}
  .home-section .economy-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  footer h2{margin-bottom:3px}
}
@media(max-width:610px){
  #home-groups + .catalog-links a.home-box{padding:0}
  .home-section .quickpaths{grid-template-columns:minmax(0,1fr)}
  .home-section nav a.home-box{display:grid;grid-template-columns:112px minmax(0,1fr);align-items:center}
  nav .home-box img{height:100%;min-height:0}
  .home-box > div{padding:10px}
}
`;

function readingMinutes(post) {
  // Count the published article body, including its embedded content, without citation or section numbers.
  const body = renderBodyWiki(post).html
    .replace(/<[^ >]+ aria-hidden="true">[^<]*<\/[^>]+>/g, "")
    .replace(/<\/(?:h2|small|b|span)>/g, "$& ");
  const words = faqText(body).split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  return Math.max(1, Math.ceil(words.length / 180));
}

const photos = require("./data/home-photos.json");
const photoMap = require("./data/home-photo-map.json");
const writtenPhotos = new Set();

function photoSource(key) {
  const { w, h, sha256, b64 } = photos[key];
  const file = `home-photos/${key}-${sha256.slice(0, 8)}.webp`;
  if (!writtenPhotos.has(file)) {
    write(file, Buffer.from(b64, "base64"));
    writtenPhotos.add(file);
  }
  return `"/${esc(file)}" width="${esc(w)}" height="${esc(h)}"`;
}

// Only explicit assignments may repeat outside the front-page stories.
function postPhoto(post) {
  const entry = photoMap.posts[post.id];
  if (!entry) return "";
  if (!entry.alt?.trim()) throw new Error(`Missing photo alt: ${post.id}`);
  return `<img src=${photoSource(entry.key)} alt="${esc(entry.alt)}" loading="lazy" decoding="async">`;
}

function homeBox(url, content) {
  const entry = photoMap.boxes?.[url];
  if (!entry?.alt?.trim() || !photos[entry.key]) {
    throw new Error(`Missing Home box photo or alt: ${url} (${entry?.key || "unmapped"})`);
  }
  return `<a class="home-box" href="${esc(url)}"><img src=${photoSource(entry.key)} alt="${esc(entry.alt)}" loading="lazy" decoding="async"><div>${content}</div></a>`;
}

function homePostList(posts) {
  return `<ul class="home-posts">${posts.map((post) => `
    <li class="home-post" data-cat="${esc(post.cat)}" data-text="${esc(postHay(post))}">
      <a href="/p/${esc(encodeURIComponent(post.id))}/" style="--post-category:${esc(catColor(post.cat))}">${postPhoto(post)}
        <span class="home-post-category">${esc(catLabel(post.cat))}</span>
        <h3>${esc(post.title)}</h3>
        <p>${esc(post.summary)}</p>
        <div class="home-post-meta"><span class="home-post-verified">✓ स्रोत सहित</span><span>${esc(readingMinutes(post))} मिनट पढ़ाई</span></div>
      </a>
    </li>`).join("")}</ul>`;
}

function homePhotos(stories) {
  const { createHash } = require("node:crypto");
  const map = photoMap;
  const used = new Set();
  const keys = ["lead", "lead-mobile", "bank-queue", "sim", "sansad", "gold", "gaadi",
    "editorial", "shabdkosh", "bank-staff", "insurance-staff", "library", "hospital",
    "student", "ghar-hisab", "phone", "kosh-nishan"];
  for (const key of new Set([...keys, ...Object.keys(photos), ...Object.values(map.categories).flat(),
    ...Object.values(map.posts).map((entry) => entry.key)])) {
    const photo = photos[key];
    const bytes = Buffer.from(photo?.b64 || "", "base64");
    if (!/^[a-z][a-z-]*$/.test(key) || !bytes.length || !Number.isSafeInteger(photo.w) || !Number.isSafeInteger(photo.h) || photo.w < 1 || photo.h < 1 ||
        createHash("sha256").update(bytes).digest("hex") !== photo.sha256) {
      throw new Error(`Missing or invalid Home photo: ${key}`);
    }
  }
  // Reserve only pictured stories. A text-only staff link needs no photo.
  const reserved = new Map();
  for (const post of stories) {
    const entry = post && map.posts[post.id];
    if (!entry) continue;
    const hash = photos[entry.key].sha256;
    if (!reserved.has(hash)) reserved.set(hash, post.id);
    if (entry.key === "lead") reserved.set(photos.phone.sha256, post.id);
  }
  function source(key) {
    used.add(photos[key].sha256);
    if (key === "lead") used.add(photos.phone.sha256);
    return photoSource(key);
  }
  function image(key, alt, main = false) {
    const decorative = key === "kosh-nishan" && alt === "";
    if ((!alt && !decorative) || used.has(photos[key].sha256)) throw new Error(`Missing alt or duplicate Home photo: ${key}`);
    const img = `<img src=${source(key)} alt="${esc(alt)}" ${main ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
    return main && key === "lead"
      ? `<picture><source media="(max-width:759px)" srcset=${source("lead-mobile")}>${img}</picture>` : img;
  }
  function story(post, kind, sectionLabel) {
    const entry = map.posts[post.id];
    const candidates = [entry?.key, ...(map.categories[post.cat] || [])];
    const key = candidates.find(k => {
      if (!k || used.has(photos[k].sha256) || k === "library") return false;
      const owner = reserved.get(photos[k].sha256);
      if (owner) return owner === post.id && k === entry?.key;
      if (k === "editorial") return kind === "opinion";
      if (k === "insurance-staff") return kind === "staff-cover" && post.cat === "insurance";
      return k !== "lead" || !used.has(photos.phone.sha256);
    });
    const main = kind === "headline";
    const art = key ? image(key, key === entry?.key ? entry.alt : map.alt[key], main) : "";
    const label = sectionLabel || (post.cat === "editorial" ? "संपादकीय" : catLabel(post.cat));
    const tag = main ? "h2" : "h3";
    return `<a class="story ${kind}${art ? "" : " no-photo"}${main && key !== "lead" ? " compact" : ""}" href="/p/${esc(encodeURIComponent(post.id))}/">
      ${art}<div><small style="--category:${esc(catColor(post.cat))}">${esc(label)}</small>
      <${tag}${post.title.length > 70 ? ' class="long"' : ""}>${esc(post.title)}</${tag}>
      ${main || (!art && kind === "feature") ? `<p>${esc(firstSentence(post.summary))}</p>` : ""}</div></a>`;
  }
  return { image, story };
}

function firstSentence(text) {
  return text.split(/(?<=[।?!])\s/)[0];
}

function staffColumn(items, story, insurance) {
  const [first, ...others] = items;
  if (!first) throw new Error("Missing Home staff article");
  const label = insurance ? "Insurance Staff" : "Bank Staff";
  return `<div class="staff-column"${insurance ? ' id="home-insurance-staff"' : ""}>
    ${story(first, "staff-cover", label)}
    ${others.map(post => `<a class="staff-link" href="/p/${esc(encodeURIComponent(post.id))}/">${insurance ? '<span>Insurance</span>' : ""}${esc(post.title)}</a>`).join("")}
    ${insurance ? "" : '<a class="staff-more" href="/bank-karmchari/">सभी Bank Staff ख़बरें</a>'}
  </div>`;
}

function homeExams(image) {
  // The exam hub has no individual subject anchors.
  const exams = [
    ["UPSC", "Prelims, Mains GS-II और GS-III"],
    ["SSC", "CGL 2026"],
    ["राज्य PSC", "राज्य लोक सेवा आयोग"],
    ["Banking", "SBI, IBPS और RBI Grade B"],
  ];
  return `<section class="exam-band" aria-labelledby="exam-title">
    ${image("library", "पुस्तकालय में पढ़ते विद्यार्थी")}
    <div><strong>Exams</strong>
      <h2 id="exam-title">UPSC, SSC, राज्य PSC और Banking परीक्षा</h2>
      <p>Economy और Banking वाला हिस्सा। हर syllabus पंक्ति official notification से, हर शब्द का अपना पन्ना।</p>
    </div>
    <div class="exam-links">${exams.map(([name, detail]) =>
      `<a href="/pariksha/"><h3>${esc(name)}</h3>${esc(detail)}</a>`).join("")}</div>
  </section>`;
}

function homeCalculators(calculators, claim, story) {
  const loan = 1000000, rate = 8.5, years = 20;
  const payment = tools.calculate("emi", loan, rate, years * 12).rounded.emi;
  const rupees = amount => esc("₹" + amount.toLocaleString("en-IN"));
  return `<div class="money${claim ? " with-claim" : ""}">
    <section aria-labelledby="home-calculators-title">
      <h2 id="home-calculators-title">EMI का हिसाब</h2>
      <div class="home-calculators">
        <a class="emi-example" href="/tools/emi/">
          <div class="emi-inputs">
            <div>Loan <b>${rupees(loan)}</b></div>
            <div>ब्याज <b>${esc(rate)}% सालाना</b></div>
            <div>समय <b>${esc(years)} साल</b></div>
          </div>
          <div class="emi-result">हर महीने की किस्त<b>${rupees(payment)}</b>
            <small>उदाहरण का हिसाब। असली किस्त bank की शर्तों से तय होगी।</small>
          </div>
        </a>
        <div class="other-tools">${calculators.filter(([id]) => id !== "emi").map(([id, [name, desc]]) => `
          <a href="/tools/${esc(id)}/">${id === "interest" ? '<span class="home-calculator-icon home-percent" aria-hidden="true">%</span>' : ""}<h3>${esc(name)}</h3><small>${esc(desc)}</small></a>`).join("")}
        </div>
        <a href="/tools/" class="all-tools"><h3>All Tools</h3><small>सभी Calculator एक जगह</small></a>
      </div>
    </section>
    ${claim ? `<section aria-labelledby="claim-title"><h2 id="claim-title">बीमा</h2>${story(claim, "feature")}</section>` : ""}
  </div>`;
}

function renderIndex(posts, catalog, economyCards, terms) {
  const latest = posts.slice().sort((a, b) => b.date.localeCompare(a.date));
  const previewCount = 6;
  const remaining = latest.slice(previewCount);
  const chips =
    `<button class="chip" data-cat="all" aria-pressed="true">All</button>` +
    Object.keys(CATS).map((k) => `<button class="chip" data-cat="${esc(k)}" aria-pressed="false">${esc(CATS[k].label)}</button>`).join("");
  const calculators = Object.entries(tools.specs);
  const routes = [
    ["/shabdkosh/", "शब्दकोश", `${TERM_COUNT} शब्द`, "bank", "M20 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14V3M4 19a2 2 0 0 1 2-2h14"],
    ["/tools/", "Tools", `${calculators.length} calculator`, "epfo", "M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M8 6h8M8 11h.1m4 0h.1m4 0h.1M8 15h.1m4 0h.1m4 0v3M8 18h.1m4 0h.1"],
    ["/bank-karmchari/", "Bank कर्मचारी", "विलय, पेंशन, नए नियम", "consumer", "M2 9l10-7 10 7H2m4 3v6m4-6v6m4-6v6m4-6v6M3 21h18"],
    ["#home-insurance-staff", "बीमा कर्मचारी", "LIC, सरकारी कंपनियाँ", "scam", "M2 12a10 10 0 0 1 20 0H2m10 0v7a2.5 2.5 0 0 0 5 0"],
    ["/pariksha/", "परीक्षा", "UPSC, SSC, Banking", "insurance", "M2 8l10-5 10 5-10 5zM6 10v7q6 4 12 0v-7m4-2v7"],
    ["/sampadakiya/", "संपादकीय", "तथ्य और हमारी राय", "editorial", "M3 21l1-5L17 3q4-2 4 3L8 20zM15 5l4 4M13 21h8"],
  ];
  const news = posts.filter((post) => post.khabar === true);
  const lead = news.shift();
  const categories = new Set(lead ? [lead.cat] : []);
  const side = [];
  while (side.length < 3 && news.length) {
    const next = news.findIndex((post) => !categories.has(post.cat));
    const [post] = news.splice(Math.max(0, next), 1);
    categories.add(post.cat);
    side.push(post);
  }
  const editorial = latest.find((post) => post.cat === "editorial");
  const bankStaff = latest.filter(post => post.cat === "staff").slice(0, 4);
  const pay = latest.find(post => post.id === "beema-karmchari-vetan-sanshodhan-2027");
  const insuranceStaff = [pay, ...latest.filter(post => post.cat === "insurance" && post !== pay).slice(0, 2)];
  const shown = new Set([lead, ...side, ...news.slice(0, 2), editorial, ...bankStaff, ...insuranceStaff]);
  const claim = latest.find(post => post.id === "swasthya-bima-claim-kharij-2026" && !shown.has(post));
  const { image, story } = homePhotos([lead, ...side, ...news.slice(0, 2), editorial, bankStaff[0], insuranceStaff[0], claim]);

  const ld = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: SITE.nameEn,
    url: SITE.url,
    description: plain(SITE.tagline),
    inLanguage: "hi-IN",
  };
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    alternateName: SITE.nameEn,
    url: SITE.url,
    logo: LOGO,
    sameAs: [SITE.x, SITE.youtube, SITE.whatsapp].filter(Boolean),
  };

  const hero = `
  <header>
    <div class="masthead">
      <div>
        <a class="brand" href="/"><img class="mark" src="/icons/sm-192.png" alt="" width="48" height="48" loading="lazy" decoding="async"><span class="wordmark">${esc(SITE.name)}</span></a>
        <h1>सही जानकारी। सरल हिंदी। पक्का स्रोत।</h1>
      </div>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-menu"><span>Menu</span></button>
      <div class="home-search">
        ${siteSearch("q", "जैसे CIBIL, OTP, EMI", "शब्द या सवाल लिखिए")}
        <p class="home-intro">Bank, UPI, loan, tax और cyber fraud — ज़रूरी जानकारी का सीधा मतलब, आधिकारिक स्रोतों के साथ।</p>
      <div class="popular">
        <span class="plabel">Popular:</span>
        <a href="/?q=${encodeURIComponent("CIBIL")}#sres" data-q="CIBIL">CIBIL Report</a>
        <a href="/?q=${encodeURIComponent("OTP")}#sres" data-q="OTP">OTP</a>
        <a href="/?q=${encodeURIComponent("डिजिटल अरेस्ट")}#sres" data-q="डिजिटल अरेस्ट">Digital Arrest</a>
        <a href="/?q=${encodeURIComponent("EPFO")}#sres" data-q="EPFO">EPFO</a>
      </div>
      </div>
    </div>
    <nav id="site-menu" class="site-menu" aria-label="Main menu">
      <a href="/" aria-current="page">Home</a><a href="/news/">News</a><a href="/bank-karmchari/">Bank Staff</a><a href="/pariksha/">Exams</a><a href="/shabdkosh/">Shabdkosh</a><a href="/tools/">Tools</a><a href="/#articles">Articles</a><a href="/en/">English</a><a href="/faq/">FAQ</a><a href="/how-to-check/">Help Now</a>
    </nav>
  </header>`;
  const front = lead ? `<section class="front" aria-label="मुख्य ख़बरें">
    ${story(lead, "headline")}
    <div class="side-news">${side.map((post) => story(post, "brief")).join("")}</div>
  </section>` : "";

  return head({
    title: `${SITE.name} | ${SITE.nameEn}`,
    desc: SITE.tagline,
    canonical: SITE.url + "/",
    home: true,
    hero,
    pageCSS: HOME_CSS,
  }) + `
<main id="main">
  <div class="topband"><div class="wrap">${front}</div></div>
  <div class="wrap home-main">
  <section class="home-sos" aria-labelledby="home-sos-title">
    <div class="home-sos-card">
      <div class="home-sos-copy">
        <div>
          <h2 id="home-sos-title">पैसा कट गया या ठगी हुई?</h2>
          <p>Online ठगी है तो तुरंत अपने bank को बताइए, 1930 पर call कीजिए और cybercrime.gov.in पर शिकायत कीजिए। जल्दी शिकायत से पैसा खोजने और वापस पाने की संभावना बढ़ती है, गारंटी नहीं। <a class="home-sos-source" href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301973" target="_blank" rel="noopener">PIB</a></p>
        </div>
      </div>
      <div class="home-sos-actions">
        <a class="home-call" href="tel:1930"> Call <strong>1930</strong></a>
        <a class="home-cyber" href="${esc(HELP_URLS.cyber)}" target="_blank" rel="noopener"> cybercrime.gov.in</a>
        <a href="${esc(HELP_URLS.bank)}" target="_blank" rel="noopener"> RBI शिकायत</a>
      </div>
      <p class="home-rbi">Bank की सेवा से शिकायत? पहले bank में दर्ज कीजिए। जवाब संतोषजनक न हो, या 30 दिन अथवा नियमों में तय इससे ज़्यादा समय में न मिले, तो पात्र मामलों में RBI शिकायत।</p>
      <p class="home-consumer">सामान या सेवा की शिकायत? <a href="${esc(HELP_URLS.consumer)}" target="_blank" rel="noopener">Consumer Helpline</a> <a href="tel:1915">1915</a></p>
    </div>
  </section>
  <section class="home-routes" aria-labelledby="home-routes-title">
    <h2 id="home-routes-title" class="skip">आप क्या ढूँढ रहे हैं?</h2>
    ${routes.map(([href, title, desc, cat, icon]) => `
      <a href="${esc(href)}">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${esc(catColor(cat))}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${esc(icon)}"/></svg>
        <h3>${esc(title)}</h3><small>${esc(desc)}</small>
      </a>`).join("")}
  </section>
  <section class="useful" aria-labelledby="useful-title">
    <div class="useful-head"><h2 id="useful-title">आपके काम की ख़बर</h2><a href="/news/">All News</a></div>
    <div class="useful-grid">
      ${news.slice(0, 2).map((post) => story(post, "feature")).join("")}
      ${editorial ? story(editorial, "opinion") : ""}
    </div>
  </section>
  ${koshBox(terms, image)}
  <section class="staff-block" aria-labelledby="staff-title">
    <h2 id="staff-title">कर्मचारियों के लिए</h2>
    <div class="staff-grid">
      ${staffColumn(bankStaff, story, false)}
      ${staffColumn(insuranceStaff, story, true)}
    </div>
  </section>
  ${homeExams(image)}
  ${homeCalculators(calculators, claim, story)}
  <section class="home-section" aria-labelledby="articles">
    <h2 id="articles" tabindex="-1">ताज़ा जाँचा हुआ</h2>
    <p class="home-lead">हर लेख के नीचे आधिकारिक स्रोत।</p>
    <div class="controls"><div class="cats" role="group" aria-label="Article Categories">${chips}</div></div>
    <div id="sres"><div class="xres" id="xterms" hidden></div></div>
    <p id="listhead" role="status"></p>
    ${homePostList(latest.slice(0, previewCount))}
    <div class="home-article-actions">
      ${remaining.length ? `<details class="home-more" id="home-more">
        <summary>All Articles</summary>
        ${homePostList(remaining)}
      </details>` : ""}
      <a id="all-news" href="/news/">All News →</a>
    </div>
    <div class="xres" id="xpages" hidden></div>
    <p class="empty" id="empty" hidden>No results. Try another spelling or category.</p>
  </section>
  <div class="home-hero">
    <div class="mw mw-hero"${MW ? ` data-mw="/" data-mw-audio="${MW.audio ? "/mw-welcome.mp3" : ""}" data-mw-cues="${esc(MW.cues || "")}"` : ""}>
      <div class="mw-stage"><img src="/sm-mascot.webp" width="240" height="257" alt="Seedha Matlab clock mascot" loading="lazy" decoding="async"></div>
      <div class="mw-side">
        ${MW ? `<div class="mw-ctl"><button type="button" class="mw-play">🔊 Listen</button><button type="button" class="mw-stop" hidden><span aria-hidden="true">⏹</span> Stop</button></div>` : ""}
        <p class="mw-line" lang="hi"><span>नमस्ते!</span> <span>सीधा मतलब पर आपका स्वागत है।</span> <span>पहले जाँचिए,</span> <span>फिर सही कदम उठाइए।</span></p>
        ${MW ? `<p class="mw-note" role="status" hidden></p>` : ""}
      </div>
    </div>
  </div>
  <section class="home-section" aria-labelledby="home-trust-title">
    <h2 id="home-trust-title">भरोसा क्यों करें?</h2>
    <nav class="home-trust" aria-label="Verification and Corrections">
      ${homeBox("/how-we-verify/", "<h3>मूल दस्तावेज़ से</h3><p>RBI, SEBI, NPCI, India Code जैसे आधिकारिक स्रोत से मिलान।</p>")}
      ${homeBox("/shabdkosh/", "<h3>हर शब्द-पन्ने पर तारीख़</h3><p>Source Verified की तारीख़ और Update History खुली।</p>")}
      ${homeBox("/sudhaar/", "<h3>गलती दिखी तो सुधार</h3><p>शब्दकोश के दर्ज बदलाव सुधार सूची में।</p>")}
    </nav>
  </section>
  ${economyCards.length ? `<section class="home-section" aria-labelledby="economy-title">
    <h2 id="economy-title">Economy at a Glance</h2>
    <ul class="economy-cards">${economyCards.map(({ label, value }) => `<li class="economy-card"><strong>${esc(label)}</strong><span>${esc(value)}</span></li>`).join("")}</ul>
  </section>` : ""}
  <section class="home-section" aria-labelledby="home-groups">
    <h2 id="home-groups">Topic Groups</h2>
    ${catalogLinks(catalog.groups.filter(({ count }) => count > 0), true, homeBox)}
  </section>
  <section class="home-section" aria-labelledby="home-help-title">
    <h2 id="home-help-title">Guides &amp; Safety</h2>
    <nav class="quickpaths" aria-label="Guides &amp; Safety">
      ${homeBox("/how-to-check/", "<strong>Got a Suspicious Message?</strong><span>Link, Call या Offer जाँचने का तरीका</span>")}
      ${homeBox("/p/online-fraud-kya-kare/", "<strong>Money Deducted?</strong><span>Bank और Cyber Fraud की शिकायत कैसे करें</span>")}
      ${homeBox("/scam-safety/", "<strong>Cyber Fraud Safety</strong><span>आम Scam पहचानें और सुरक्षित कदम जानें</span>")}
      ${homeBox("/faq/", "<strong>FAQ</strong><span>अक्सर पूछे जाने वाले सवाल</span>")}
      ${homeBox("/pariksha/", "<strong>Exams</strong><span>UPSC, SSC, State PSC and Banking Exam Prep</span>")}
    </nav>
  </section>
  </div>
</main>
${jsonLD(ld)}
${jsonLD(org)}
<script>${XSEARCH_JS}${LIST_JS}</script>${MW ? `
<script src="/mascot-welcome.js" defer></script>` : ""}` + foot(true);
}

/* ---- shabdkosh (dhancha 2) : post page ---- */

const inr = (n) => {
  const r = Math.round(n * 100) / 100;
  const whole = Number.isInteger(r);
  return "₹" + r.toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
};

// Har calculator ka niyam yahin likha hai; panne ka JS isi ko padhta hai.
const CALCS = {
  "upi-mdr": {
    label: "MDR CALCULATOR",
    start: 17700,
    free: 2000,      // is rakam tak MDR shunya
    rate: 0.004,     // 0.4%
    capFrom: 75000,  // is rakam se upar tay seema
    cap: 300,
    payLabel: "You Pay",
    feeLabel: "Estimated Merchant MDR",
    notes: { free: "No MDR up to ₹2,000", rate: "0.4% rate", cap: "₹300 cap applies" },
    fine: "यह NPCI के 15 सितंबर 2026 के FAQ में तय आम दुकान (P2M) की दर से अनुमानित हिसाब है। 22 दिसंबर 2026 की स्थिति में इसे लागू करना टला हुआ है। छोटे दुकानदार (P2PM) पर MDR शून्य है, और रेलवे, बीमा, petrol pump जैसी श्रेणियों में दर अलग है। नतीजा पैसे तक (दशमलव के दो अंक तक) round करके दिखाया गया है।",
  },
};

function calcFee(c, a) {
  if (a <= c.free) return { fee: 0, note: c.notes.free };
  if (a >= c.capFrom) return { fee: c.cap, note: c.notes.cap };
  return { fee: Math.round(a * c.rate * 100) / 100, note: c.notes.rate };
}

// Neele link: jis shabd ka apna panna hai, wo lekh ke beech me apne aap link ban jata hai.
// Ek panne me ek shabd sirf pehli baar, apne hi panne par nahi, aur quote ya doosre link ke andar nahi.
let TERM_LINKS = { re: null, map: {} };
let TERM_COUNT = 0;
let POST_RELATED = {}; // data/post-related.json: lekh id -> "ise bhi padhen" ke lekh
// Homepage ka bada Shabdkosh box: kuch zaroori shabd + poora shabdkosh kholne ka button.
function koshBox(terms, image) {
  function pick(id, meaning) {
    const term = terms.find((item) => item.id === id);
    if (!term) throw new Error(`Missing Home term: ${id}`);
    return `<a href="/shabdkosh/${esc(encodeURIComponent(id))}/">${meaning
      ? `<b>${esc(term.term)}</b>${esc(firstSentence(term.one))}` : esc(term.term)}</a>`;
  }
  return `<section class="dictionary" aria-labelledby="dictionary-title">
    <div class="book">${image("shabdkosh", "मेज़ पर खुला शब्दकोश और चश्मा")}</div>
    <div>
      <a class="dict-name" href="/shabdkosh/">${image("kosh-nishan", "")} शब्दकोश</a>
      <h2 id="dictionary-title">कोई शब्द समझ नहीं आया?</h2>
      <p>बैंक, UPI, क़र्ज़, साइबर ठगी और क़ानून के <b>${esc(TERM_COUNT)} ज़रूरी शब्द</b>, सीधी भाषा में। हर शब्द के नीचे उसका सरकारी या आधिकारिक स्रोत।</p>
      <form class="site-search" role="search" aria-label="शब्दकोश में खोजें" action="/shabdkosh/" method="get">
        <input type="search" name="q" aria-label="शब्द लिखिए" placeholder="शब्द लिखिए, जैसे Repo Rate">
        <button type="submit">Search</button>
      </form>
      <div class="meanings">${["upi-pin", "cibil", "kyc", "emi"].map((id) => pick(id, true)).join("")}</div>
      <div class="dict-links"><a href="/shabdkosh/">Open Full Shabdkosh</a>${["nominee", "fir", "repo-rate"].map((id) => pick(id, false)).join("")}</div>
    </div>
  </section>`;
}
let MW = null; // bolta hua mascot (data/mascot-welcome.json); file na ho to purana mascot
function setTermLinks(terms) {
  const map = {};
  terms.forEach((t) => [t.term].concat(t.aliases || []).forEach((name) => {
    const k = String(name || "").trim().toLowerCase();
    if (k) map[k] = { id: t.id, name: t.term, href: `/shabdkosh/${encodeURIComponent(t.id)}/`, one: t.one };
  }));
  const names = Object.keys(map).sort((a, b) => b.length - a.length)
    .map((n) => esc(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const edge = "A-Za-z0-9\u0900-\u0963\u0966-\u097F";
  TERM_COUNT = terms.length;
  // Shabd ke theek baad "[at]" ya "@" ho to wo email ka hissa hai, link nahi banta.
  TERM_LINKS = { map, re: names.length ? new RegExp(`(?<![${edge}])(${names.join("|")})(?![${edge}])(?!\\[at\\]|@)`, "gi") : null };
}
function termLink(name) {
  return TERM_LINKS.map[String(name || "").trim().toLowerCase()] || null;
}
function autolink(html, ctx) {
  if (!TERM_LINKS.re) return html;
  let skip = 0;
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith("<")) {
      if (/^<(a|em|sup)\b/i.test(part)) skip += 1;
      else if (/^<\/(a|em|sup)>/i.test(part)) skip = Math.max(0, skip - 1);
      return part;
    }
    if (skip) return part;
    return part.replace(TERM_LINKS.re, (m) => {
      const hit = TERM_LINKS.map[m.toLowerCase()];
      if (!hit || hit.id === ctx.self || ctx.seen.has(hit.id)) return m;
      ctx.seen.add(hit.id);
      return `<a class="tl" href="${hit.href}" title="${esc(hit.one)}">${m}</a>`;
    });
  }).join("");
}

function blockHTML(p, spec, il, faq) {
  const [name, arg] = spec.split(/\s+/);
  const need = (v, what) => { if (!v || (Array.isArray(v) && !v.length)) throw new Error(`Post ${p.id}: "::${spec}" ke liye "${what}" nahi mila`); return v; };

  if (name === "flow") {
    const f = need(p.flow, "flow");
    if (!f.nodes || f.nodes.length !== 3 || !f.arrows || f.arrows.length !== 2) throw new Error(`Post ${p.id}: flow me 3 nodes aur 2 arrows chahiye`);
    const node = (n, i) => `<div class="node n${i + 1}">${esc(n.t)}<small>${esc(n.s || "")}</small></div>`;
    const arr = (a) => `<div class="arr"><b>${esc(a.b)}</b><span aria-hidden="true">→</span>${esc(a.s || "")}</div>`;
    return `<div class="flow" role="img" aria-label="${esc(f.nodes.map((n) => n.t).join(" → "))}">${node(f.nodes[0], 0)}${arr(f.arrows[0])}${node(f.nodes[1], 1)}${arr(f.arrows[1])}${node(f.nodes[2], 2)}</div>${f.note ? `<p class="flownote">${esc(f.note)}</p>` : ""}`;
  }

  if (name === "calc") {
    const c = CALCS[arg];
    if (!c) throw new Error(`Post ${p.id}: calculator "${arg}" nahi mila`);
    const r = calcFee(c, c.start);
    return `<div class="calc" data-calc='${esc(JSON.stringify({ free: c.free, rate: c.rate, capFrom: c.capFrom, cap: c.cap, notes: c.notes }))}'>
      <span class="l">${esc(c.label)}</span>
      <label class="in"><span aria-hidden="true">₹</span><input type="text" inputmode="decimal" autocomplete="off" maxlength="15" value="${c.start.toLocaleString("en-IN")}" aria-label="Enter the bill amount in rupees"><span class="hint">Enter the bill amount in rupees</span></label>
      <div class="out" aria-live="polite">
        <div class="o"><small>${esc(c.payLabel)}</small><b data-o="pay">${inr(c.start)}</b></div>
        <div class="o y"><small>${esc(c.feeLabel)}</small><b data-o="fee">${inr(r.fee)}</b></div>
      </div>
      <p class="cnote" data-o="note">${esc(r.note)}</p>
      <p class="cfine">${esc(c.fine)}</p>
    </div>`;
  }

  if (name === "table") {
    const [head, ...rows] = need(p.table, "table");
    const cells = head.map(t => `<th scope="col">${esc(t)}</th>`).join("");
    const body = rows.map(row => `<tr>${row.map(t => `<td>${esc(t)}</td>`).join("")}</tr>`).join("");
    return `<div style="overflow-x:auto"><table class="post-table"><thead><tr>${cells}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  if (name === "myths") {
    return need(p.myths, "myths").map((m) =>
      `<div class="mf"><div class="m"><b class="l">✕ Myth</b>${inline(m.m)}</div><div class="f"><b class="l">✓ Fact</b>${il(m.f)}</div></div>`).join("");
  }

  if (name === "faq") {
    return `<div class="qlist">${need(p.faq, "faq").map((f) => {
      const question = esc(f.q);
      const answer = il(f.a);
      faq.push({ question, answer });
      return `<div class="q"><b>${question}</b><span>${answer}</span></div>`;
    }).join("")}</div>`;
  }

  if (name === "related") {
    // Jis jude shabd ka panna ban chuka hai, wo apne aap link ban jata hai; baaki par "जल्द".
    return `<div class="chips">${need(p.related, "related").map((r) => {
      const href = r.href || (termLink(r.t) || {}).href;
      return href ? `<a href="${esc(href)}">${esc(r.t)}</a>` : `<span class="soon">${esc(r.t)} · Coming Soon</span>`;
    }).join("")}</div>`;
  }

  throw new Error(`Post ${p.id}: anjaan block "::${spec}"`);
}

function renderBodyWiki(p, self = null) {
  // Likha hua FAQ kabhi chhoota na rahe: body me ::faq na ho, to ant me apne-aap.
  const faqTail = p.faq?.length && !/^::\s*faq\s*$/m.test(p.body || "") ? "\n\n## सवाल-जवाब\n\n::faq" : "";
  const lines = (String(p.body || "") + faqTail).split("\n");
  let html = "", list = null, listTag = "<ul>", para = [], n = 0;
  const toc = [];
  const faq = [];
  // noLinks: jin shabdon ka panna is lekh ke vishay par lagu nahi (jaise EPF lekh me bank wala nominee aur passbook), unka apne-aap link nahi banta.
  const ctx = { self, seen: new Set(p.noLinks || []) };
  const il = (s) => autolink(inline(s), ctx);
  const flushPara = () => { if (para.length) { html += `<p>${il(para.join(" "))}</p>`; para = []; } };
  const flushList = () => { if (list) { html += `${listTag}${list}</${listTag.slice(1, 3)}>`; list = null; } };
  const flush = () => { flushPara(); flushList(); };
  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln) { flush(); continue; }
    if (ln.startsWith("## ")) {
      flush();
      // "## Shirshak | chhota naam" -> patti me chhota naam; "| -" -> patti me nahi
      const [t, short] = ln.slice(3).split("|").map((x) => x.trim());
      n += 1;
      if (short !== "-") toc.push({ id: `s${n}`, t: short || t });
      html += `<h2 id="s${n}"><i aria-hidden="true">${n}</i><span>${esc(t)}</span></h2>`;
    }
    else if (ln.startsWith("::")) { flush(); html += blockHTML(p, ln.slice(2).trim(), il, faq); }
    else if (ln.startsWith("> ")) { flush(); html += `<div class="rightbox">${il(ln.slice(2))}</div>`; }
    else if (/^(-|\d{1,2}\.) /.test(ln)) { flushPara(); if (list && listTag !== nextTag(ln, listTag)) flushList(); if (!list) listTag = openTag(ln); list = (list || "") + `<li>${il(ln.replace(LIST_MARK, ""))}</li>`; }
    else { flushList(); para.push(ln); }
  }
  flush();
  return { html, toc, n, faq };
}

// Srot: dastavez, tareekh, aur kaun si baat dastavez ke kis hisse se li gayi (srot -> daava).
function sourceLink(source, label = source.label) {
  const url = srcUrl(source.url);
  let protocol;
  try {
    protocol = new URL(url).protocol;
  } catch {
    return esc(label);
  }
  if (protocol !== "http:" && protocol !== "https:") return esc(label);
  return `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
}

function answerSource(source) {
  const list = [].concat(source || []).filter((s) => s?.label);
  if (!list.length) return "";
  return `<p class="answer-source">Sources: ${list.map((s) => sourceLink(s, s.label.split(" — ")[0] + (/^RBI — Draft/.test(s.label) ? " draft" : ""))).join(" · ")}</p>`;
}

function sourcesHTML(srcs) {
  return `<ol class="srclist">${srcs.map((s, i) => {
    const dates = [s.issued ? `Issued: ${fmtDateEn(s.issued)}` : "", s.effective ? `Effective: ${fmtDateEn(s.effective)}` : ""].filter(Boolean).join(" · ");
    const used = (s.used || []).map((u) => `<li><b>${esc(u.ref)}</b><span>${esc(u.c)}</span></li>`).join("");
    return `<li id="src-${i + 1}">${sourceLink(s)}${dates ? `<span class="srcmeta">${dates}</span>` : ""}${used ? `<span class="srcusedh">Claims and Document References</span><ul class="srcused">${used}</ul>` : ""}</li>`;
  }).join("")}</ol>`;
}

// Sudhar ka itihaas: tareekh ke saath, sabse naya upar.
function historyHTML(no, rows) {
  const items = rows.filter((r) => r && r.d && r.t)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => String(b.r.d).localeCompare(String(a.r.d)) || b.i - a.i)
    .map((x) => x.r);
  if (!items.length) return "";
  return `<h2 id="hist"><i aria-hidden="true">${no}</i><span>Update History</span></h2>
    <ul class="histlist">${items.map((r) => `<li><time datetime="${esc(r.d)}">${fmtDateLine(r.d)}</time><span>${inline(r.t)}</span></li>`).join("")}</ul>`;
}

const SELFCHECK = (what) => `<aside class="selfcheck"><b>Double-check Yourself</b>यह ${what} ऊपर दिए स्रोतों से जाँचकर लिखा गया है। फिर भी कोई फ़ैसला लेने से पहले स्रोत खोलकर एक बार ख़ुद देख लीजिए। नियम बदलते रहते हैं, और चूक हमसे भी हो सकती है।</aside>`;
const PDF_BTN = `<button class="btn pdf-btn" type="button">PDF / Print</button>`;
const PDF_STATUS = `<span class="pdf-status" role="status" aria-live="polite"></span>`;
const PDF_JS = `(function(){var ps=document.querySelectorAll('.pdf-btn'),ts=document.querySelectorAll('.pdf-status');[].forEach.call(ps,function(p){p.addEventListener('click',function(){[].forEach.call(ts,function(t){t.textContent="Print dialog में 'Save as PDF' चुनिए। अगर dialog न खुले, तो यह page Chrome या Safari में खोलकर फिर कोशिश कीजिए।";});setTimeout(function(){window.print();},60);});});})();`;
const printUrl = (url, checked) => `<p class="printurl">Page: ${esc(url)} · Last Verified: ${fmtDateEn(checked)}<br>छपी हुई copy पुरानी हो सकती है। Latest version site पर देख लीजिए।</p>`;

const CALC_JS = `(function(){var boxes=document.querySelectorAll('.calc[data-calc]');[].forEach.call(boxes,function(box){var c=JSON.parse(box.getAttribute('data-calc')),inp=box.querySelector('input'),pay=box.querySelector('[data-o=pay]'),fee=box.querySelector('[data-o=fee]'),note=box.querySelector('[data-o=note]');function f(n){var r=Math.round(n*100)/100,w=r===Math.floor(r);return '₹'+r.toLocaleString('en-IN',{minimumFractionDigits:w?0:2,maximumFractionDigits:2});}function show(p,m,t,bad){pay.textContent=p;fee.textContent=m;note.textContent=t;if(bad){box.classList.add('bad');}else{box.classList.remove('bad');}}function run(){var raw=inp.value,v=raw.replace(/[ ,]/g,'').replace(/[०-९]/g,function(d){return String(d.charCodeAt(0)-2406);});if(!v){show('—','—','Enter an amount');return;}if(!/^[0-9]{1,9}([.][0-9]{0,2})?$/.test(v)){show('—','—',v.indexOf('-')>=0?'Amount cannot be negative.':/^[0-9]{10,}([.][0-9]*)?$/.test(v)?'Enter an amount up to 99,99,99,999.99.':'Enter an amount with up to two decimal places, such as 2000 or 2000.50.',1);return;}var parts=v.split('.'),fmt=Number(parts[0]).toLocaleString('en-IN')+(parts.length>1?'.'+parts[1]:'');if(fmt!==raw){inp.value=fmt;}var a=Number(v),paise=Math.round(a*100),m,t;if(a<=c.free){m=0;t=c.notes.free;}else if(a>=c.capFrom){m=c.cap;t=c.notes.cap;}else{m=Math.round(Number((paise*c.rate).toFixed(6)))/100;t=c.notes.rate;}show(f(paise/100),f(m),t);}inp.addEventListener('input',run);});})();`;

const tools = require("./tools.cjs");
const toolPages = ["", ...Object.keys(tools.specs)].map(id => ({
  id, slug: id ? `tools/${id}` : "tools",
  title: id ? tools.specs[id][0] + " Calculator" : "Tools",
  desc: id ? tools.specs[id][1] : "रकम, सालाना दर और अवधि डालकर हिसाब लगाइए।",
}));
const channelBox = `<a class="termcard" href="${esc(SITE.whatsapp)}" target="_blank" rel="noopener">Daily updates on WhatsApp — Follow the channel</a>`;
// "आगे पढ़िए": ek bada card + zyada se zyada teen chhote card. Sab link site ke apne data se.
const nextTool = (term) => {
  const id = Object.keys(tools.related).find(key => tools.related[key].includes(term));
  return id ? { href: `/tools/${id}/`, k: "हिसाब लगाइए", t: `${tools.specs[id][0]} Calculator`, s: plain(tools.specs[id][1]), go: "Calculator खोलिए" } : null;
};
const nextTerm = (hit, k) => ({ href: hit.href, k, t: hit.name, s: "" }); // sirf naam: arth apne panne par poori shart ke saath hai
const nextPost = (post, k) => ({ href: `/p/${encodeURIComponent(post.id)}/`, k, t: plain(post.title), s: "" });
const relatedTerms = (list, self) => [...new Map((list || []).map((r) => termLink(r.t)).filter((hit) => hit && hit.id !== self).map((hit) => [hit.id, hit])).values()];
function nextReadHTML(items, more = []) {
  const list = [...new Map(items.filter(Boolean).map((item) => [item.href, item])).values()].slice(0, 4);
  if (!list.length) return "";
  const [main, ...rest] = list;
  // Chhote card me sirf naam: kata hua arth nahi. Baaki chune hue lekh neeche seedhe link.
  const extra = [...new Map(more.map((item) => [item.href, item])).values()].filter((item) => !list.some((card) => card.href === item.href));
  return `<section class="nextread" aria-labelledby="nextread"><h2 id="nextread">आगे पढ़िए</h2>
      <a class="nr-main" href="${esc(main.href)}"><small>${esc(main.k)}</small><b>${esc(main.t)}</b>${main.s ? `<span>${esc(main.s)}</span>` : ""}<i>${esc(main.go || "अभी पढ़िए")} →</i></a>${rest.length ? `
      <div class="nr-list">${rest.map((item) => `<a href="${esc(item.href)}"><small>${esc(item.k)}</small><b>${esc(item.t)}</b></a>`).join("")}</div>` : ""}${extra.length ? `
      <div class="nr-more"><small>और लेख</small>${extra.map((item) => `<a href="${esc(item.href)}">${esc(item.t)}</a>`).join("")}</div>` : ""}
    </section>`;
}

function renderPost(p, all) {
  const hub = hubOf(p.cat);
  const url = `${SITE.url}/p/${encodeURIComponent(p.id)}/`;
  const english = POSTS_EN.find((e) => e.hi === p.id);
  const points = CARDS[p.id]?.points || [];
  const srcs = p.sources || [];
  const tags = (p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
  // "Ise bhi padhen": pehle data/post-related.json ki chuni hui list. Jis lekh ki list nahi hai,
  // uske liye usi category ke lekh, is lekh ke theek baad se — taaki har panne par wahi 3 na dikhen.
  const picked = (POST_RELATED[p.id] || []).map((id) => all.find((o) => o.id === id)).filter((o) => o && o.id !== p.id);
  const sameCat = all.filter((o) => o.cat === p.cat);
  const at = sameCat.findIndex((o) => o.id === p.id);
  const rotated = sameCat.slice(at + 1).concat(sameCat.slice(0, Math.max(at, 0))).filter((o) => o.id !== p.id);
  const fill = rotated.concat(all.filter((o) => o.id !== p.id && o.cat !== p.cat));
  const others = [...new Set(picked.concat(fill))].slice(0, 4);
  const checked = p.verified || p.date;
  const published = isCalendarDate(p.date) ? p.date : undefined;
  const modified = latestDate([p.date, p.verified]);

  const photo = postPhoto(p);
  const body = renderBodyWiki(p);
  const srcNo = body.n + 1;
  // Lekh: pehla juda lekh, doosra juda lekh, phir do shabd (chuni soochi, warna lekh me pehle aaye shabd); kam hon to aur lekh.
  const inBody = [...body.html.matchAll(/href="\/shabdkosh\/([^"\/]+)\/"/g)].map((m) => Object.values(TERM_LINKS.map).find((hit) => hit.id === decodeURIComponent(m[1])));
  const words = relatedTerms((p.related || []).concat(inBody.filter(Boolean).map((hit) => ({ t: hit.name })))).slice(0, 2);
  const next = [others[0] && nextPost(others[0], "अगला ज़रूरी लेख"), others[1] && nextPost(others[1], "और लेख"), ...words.map((hit) => nextTerm(hit, "शब्द समझिए")), ...others.slice(2).map((o) => nextPost(o, "और लेख"))];
  const toc = body.toc.concat(srcs.length ? [{ id: "src", t: "Sources" }] : []);
  const tocHTML = toc.length >= 3
    ? `<nav class="toc" aria-label="On this page">${toc.map((s) => `<a href="#${s.id}">${esc(s.id === "src" ? s.t : s.t.split(" — ")[0])}</a>`).join("")}</nav>`
    : "";

  const tiles = (p.facts && p.facts.length)
    ? `<div class="facts">${p.facts.map((f) => `<div class="fact${f.good ? " g" : ""}"><span class="k">${esc(f.k)}</span><span class="v">${esc(f.v)}</span><span class="s">${esc(f.s || "")}</span></div>`).join("")}</div>`
    : (points.length
      ? `<div class="facts steps" aria-label="What to Do Now">${points.slice(0, 3).map((pt, i) => `<div class="fact${i === 0 ? " g" : ""}"><span class="k">What to Do Now · ${i + 1}</span><span class="v">${esc(pt)}</span></div>`).join("")}</div>`
      : "");

  const ld = {
    "@context": "https://schema.org",
    "@type": p.cat === "editorial" ? "OpinionNewsArticle" : "Article",
    headline: plain(p.title),
    description: plain(p.summary),
    datePublished: published,
    dateModified: modified,
    inLanguage: "hi-IN",
    articleSection: catName(p.cat),
    mainEntityOfPage: url,
    image: `${SITE.url}/post-og/${encodeURIComponent(p.id)}.png`,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url, logo: { "@type": "ImageObject", url: LOGO } },
    author: { "@type": "Organization", name: SITE.name },
  };
  // Panne par dikhne wale breadcrumb jaisa; aakhri hissa (category) ka apna panna nahi, isliye uska URL nahi.
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", name: SITE.name, item: `${SITE.url}/` },
      ...(hub ? [{ "@type": "ListItem", name: plain(hub.title), item: `${SITE.url}/${hub.slug}/` }] : []),
      { "@type": "ListItem", name: catName(p.cat) },
    ].map((it, i) => ({ ...it, position: i + 1 })),
  };

  const chitra = p.chitra ? require("./chitra.cjs")(require(`./data/chitra/${p.chitra}.json`)) : null;
  const hero = `<header class="arthero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">${esc(SITE.name)}</a> <span>›</span> ${hub ? `<a href="/${hub.slug}/">${esc(hub.label)}</a> <span>›</span> ` : ""}<span>${esc(catLabel(p.cat))}</span></nav>
  <div class="kindrow"><span class="kind">${esc(catLabel(p.cat))} · ${esc(SEV[p.severity] || SEV.info)}</span><span class="verified">✓ Source Verified · ${fmtDateEn(checked)}</span><button class="pdf-top pdf-btn" type="button">PDF / Print</button>${PDF_STATUS}</div>
  ${english ? langSwitch(p.id, english.id, "hi") : ""}<h1>${esc(p.title)}</h1>
  <div class="one"><span class="l"><img src="/sm-mascot.webp" width="240" height="257" alt="">In One Line${chitra?.quick || ""}</span><p>${esc(p.one || p.summary)}</p></div>
  ${answerSource(p.oneSources ? p.oneSources.map((n) => srcs[n - 1]) : srcs[0])}
</header>`;

  return head({
    title: `${plain(p.title)} — ${SITE.name}`,
    desc: p.summary,
    seoTitle: p.seoTitle,
    seoDesc: p.seoDesc,
    canonical: url,
    type: "article",
    published,
    modified,
    ogImage: `${SITE.url}/post-og/${encodeURIComponent(p.id)}.png`,
    alternates: english ? langAlternates(p.id, english.id) : [],
    hero,
    pageCSS: (chitra?.css || "") + (photo ? "article>figure{max-width:760px;margin:18px 0 20px}@media(min-width:760px){article>figure{margin-top:28px}}article>figure>img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:14px}" : ""),
  }) + `
<main id="main">
  <article>
    ${chitra?.html || ""}${photo ? `<figure>${photo}<figcaption style="font-size:13px;margin-top:6px">${esc("तस्वीर प्रतीकात्मक है, AI से बनी")}</figcaption></figure>` : ""}${tiles}
    ${tocHTML}
    <div class="prose wk">${body.html}
    ${srcs.length ? `<h2 id="src"><i aria-hidden="true">${srcNo}</i><span>Sources — Check Yourself</span></h2>
    ${sourcesHTML(srcs)}` : ""}
    ${historyHTML(srcNo + (srcs.length ? 1 : 0), [{ d: p.date, t: "प्रकाशित" }].concat(checked !== p.date ? [{ d: checked, t: "स्रोत से आख़िरी जाँच" }] : [], p.history || []))}
    </div>
    ${tags ? `<div class="tagrow">${tags}</div>` : ""}
    ${nextReadHTML(next, others.map((o) => nextPost(o, "और लेख")))}
    ${SELFCHECK("लेख")}
    <div class="postfoot">
      <a class="btn wa" href="${esc(waText(shareText(p, url, "whatsapp")))}" target="_blank" rel="noopener">Share on WhatsApp</a>
      <button class="btn copy-msg" type="button" data-text="${esc(shareText(p, url, "copy"))}">Copy Message</button>
      ${PDF_BTN}
      <button class="btn copy-link" type="button" data-url="${esc(url)}">Copy Link</button><span class="copy-status" role="status" aria-live="polite"></span>
      <a class="btn" href="mailto:${esc(SITE.email)}?subject=${encodeURIComponent(`Seedha Matlab correction: ${p.title}`)}">Found an Error? Report It</a>
      ${hub ? `<a class="btn" href="/${hub.slug}/">All articles in ${esc(hub.label)}</a>` : ""}
      <a class="btn" href="/">More Articles</a>
      ${PDF_STATUS}
    </div>
    <p class="verline">Published: ${fmtDateEn(p.date)}${checked !== p.date ? ` · Last Verified: ${fmtDateEn(checked)}` : ""}<br>
    यह सामान्य जानकारी है, कानूनी या वित्तीय सलाह नहीं।</p>
    ${channelBox}
    ${printUrl(url, checked)}
  </article>
</main>
<script>(function(){var b=document.querySelector('.copy-link'),s=document.querySelector('.copy-status');if(!b)return;b.addEventListener('click',async function(){try{await navigator.clipboard.writeText(b.getAttribute('data-url'));s.textContent='Link copied';}catch(e){s.textContent='Could not copy — please copy manually';}});})();</script>
<script>${COPY_JS}</script>
<script>${PDF_JS}</script>
${body.html.includes('class="calc"') ? `<script>${CALC_JS}</script>` : ""}
${jsonLD(crumbs)}
${jsonLD(ld)}
${faqJSONLD(body.faq)}` + foot();
}

/* ------------------------------------------------------- English hissa: data/posts-en.json -> /en/ */
let POSTS_EN = [];
const EN_CATS = { staff: "Bank Staff", bank: "Banking", insurance: "Insurance", invest: "Markets", world: "World Economy" };
const enURL = (id) => `${SITE.url}/en/p/${encodeURIComponent(id)}/`;
const langAlternates = (hi, en) => [
  { lang: "hi", url: `${SITE.url}/p/${encodeURIComponent(hi)}/` },
  { lang: "en", url: enURL(en) },
  { lang: "x-default", url: `${SITE.url}/p/${encodeURIComponent(hi)}/` },
];
const langSwitch = (hi, en, now) => `<nav class="crumbs langs" aria-label="Language">${now === "hi" ? `<span aria-current="true" lang="hi">हिंदी</span>` : `<a href="/p/${encodeURIComponent(hi)}/" lang="hi" hreflang="hi">हिंदी</a>`} <span aria-hidden="true">|</span> ${now === "en" ? `<span aria-current="true" lang="en">English</span>` : `<a href="/en/p/${encodeURIComponent(en)}/" lang="en" hreflang="en">English</a>`}</nav>`;

function checkEn(p, posts) {
  const bad = (m) => { throw new Error(`posts-en.json ${p.id}: ${m}`); };
  if (!/^[a-z0-9-]+$/.test(p.id || "")) bad("id");
  if (!p.title || !p.summary || !p.one || !p.body) bad("title, summary, one ya body nahi");
  if (!EN_CATS[p.cat]) bad(`cat ${p.cat}`);
  if (!isCalendarDate(p.date) || (p.verified && !isCalendarDate(p.verified))) bad("tareekh");
  if (!p.sources?.length || p.sources.some((s) => !s.label || !/^https?:\/\//.test(s.url || ""))) bad("srot");
  if (p.hi && !posts.some((o) => o.id === p.hi)) bad(`hindi lekh nahi mila: ${p.hi}`);
  if (p.hi && POSTS_EN.filter((o) => o.hi === p.hi).length > 1) bad(`ek hi hindi lekh se do english lekh: ${p.hi}`);
  // English panne par Devanagari na rahe.
  if (/[\u0900-\u097F]/.test(JSON.stringify(p))) bad("Devanagari akshar");
  for (const m of JSON.stringify(p).matchAll(/\[\^(\d+)\]/g)) if (+m[1] < 1 || +m[1] > p.sources.length) bad(`footnote ${m[1]}`);
}

function renderEnBody(p) {
  let n = 0;
  const toc = [];
  const html = renderBody(p.body).replace(/<h2>(.*?)<\/h2>/g, (_m, t) => {
    n += 1;
    toc.push({ id: `s${n}`, t });
    return `<h2 id="s${n}"><i aria-hidden="true">${n}</i><span>${t}</span></h2>`;
  });
  return { html, toc, n };
}

function renderEnPost(p, all) {
  const url = enURL(p.id);
  const checked = p.verified || p.date;
  const modified = latestDate([p.date, p.verified]);
  const body = renderEnBody(p);
  const others = all.filter((o) => o.id !== p.id).slice(0, 3);
  const rows = [{ d: p.date, t: "Published" }].concat(p.history || []).sort((a, b) => b.d.localeCompare(a.d));
  const share = [p.title, p.share || p.one, `${url}?utm_source=whatsapp&utm_medium=share`].join("\n\n");
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: p.title,
    description: p.summary,
    datePublished: p.date,
    dateModified: modified,
    inLanguage: "en-IN",
    articleSection: EN_CATS[p.cat],
    mainEntityOfPage: url,
    image: `${SITE.url}/og.png`,
    publisher: { "@type": "Organization", name: SITE.nameEn, url: SITE.url, logo: { "@type": "ImageObject", url: LOGO } },
    author: { "@type": "Organization", name: SITE.nameEn },
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.nameEn, item: `${SITE.url}/` },
      { "@type": "ListItem", position: 2, name: "English", item: `${SITE.url}/en/` },
      { "@type": "ListItem", position: 3, name: EN_CATS[p.cat] },
    ],
  };
  const hero = `<header class="arthero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">${esc(SITE.nameEn)}</a> <span>›</span> <a href="/en/">English</a> <span>›</span> <span>${esc(EN_CATS[p.cat])}</span></nav>
  <div class="kindrow"><span class="kind">${esc(EN_CATS[p.cat])} · Info</span><span class="verified">✓ Source Verified · ${fmtDateEn(checked)}</span></div>
  ${p.hi ? langSwitch(p.hi, p.id, "en") : ""}<h1>${esc(p.title)}</h1>
  <div class="one"><span class="l"><img src="/sm-mascot.webp" width="240" height="257" alt="">In One Line</span><p>${esc(p.one)}</p></div>
  ${answerSource(p.sources[0])}
</header>`;
  return head({
    title: `${p.title} | ${SITE.nameEn}`, desc: p.summary, canonical: url, type: "article", published: p.date, modified,
    hero, lang: "en", alternates: p.hi ? langAlternates(p.hi, p.id) : [],
  }) + `
<main id="main">
  <article>
    ${p.facts?.length ? `<div class="facts">${p.facts.map((f) => `<div class="fact"><span class="k">${esc(f.k)}</span><span class="v">${esc(f.v)}</span><span class="s">${esc(f.s || "")}</span></div>`).join("")}</div>` : ""}
    <nav class="toc" aria-label="On this page">${body.toc.concat([{ id: "src", t: "Sources" }]).map((s) => `<a href="#${s.id}">${s.t}</a>`).join("")}</nav>
    <div class="prose wk">${body.html}
    <h2 id="src"><i aria-hidden="true">${body.n + 1}</i><span>Sources: Check Yourself</span></h2>
    ${sourcesHTML(p.sources)}
    <h2 id="hist"><i aria-hidden="true">${body.n + 2}</i><span>Update History</span></h2>
    <ul class="histlist">${rows.map((r) => `<li><time datetime="${esc(r.d)}">${fmtDateEn(r.d)}</time><span>${inline(r.t)}</span></li>`).join("")}</ul>
    </div>
    ${others.length ? `<section class="nextread" aria-labelledby="nextread"><h2 id="nextread">Read Next</h2><div class="nr-list">${others.map((o) => `<a href="/en/p/${encodeURIComponent(o.id)}/"><small>${esc(EN_CATS[o.cat])}</small><b>${esc(o.title)}</b></a>`).join("")}</div></section>` : ""}
    <aside class="selfcheck"><b>Double-check Yourself</b>This article was checked against the sources above. Open them before you make a decision. Rules change, and we can make mistakes too.</aside>
    <div class="postfoot">
      <a class="btn wa" href="${esc(waText(share))}" target="_blank" rel="noopener">Share on WhatsApp</a>
      <a class="btn" href="mailto:${esc(SITE.email)}?subject=${encodeURIComponent(`Seedha Matlab correction: ${p.title}`)}">Found an Error? Report It</a>
      <a class="btn" href="/en/">All English Articles</a>
    </div>
    <p class="verline">Published: ${fmtDateEn(p.date)}${checked !== p.date ? ` · Last Verified: ${fmtDateEn(checked)}` : ""}</p>
    ${channelBox}
  </article>
</main>
${jsonLD(crumbs)}
${jsonLD(ld)}` + foot(false, "en");
}

function renderEnIndex(all) {
  const desc = "Banking, insurance and market updates in plain English, each checked against the official source.";
  return head({ title: `English: Banking, Insurance and Market Updates | ${SITE.nameEn}`, desc, canonical: `${SITE.url}/en/`, lang: "en" }) + `<main id="main"><a class="back" href="/">← Home</a>
  <article><h1>Seedha Matlab in English</h1><p class="standfirst">${desc}</p>
  ${all.map((p) => `<a class="termcard" href="/en/p/${encodeURIComponent(p.id)}/"><b>${esc(p.title)}</b><br>${esc(EN_CATS[p.cat])} · ${fmtDateEn(p.date)}</a>`).join("\n  ")}
  </article></main>` + foot(false, "en");
}

/* ---- shabdkosh: shabd ke panne (data/terms.json) ---- */

function termParts(t) {
  const body = renderBodyWiki(t, t.id);
  const srcs = t.sources || [];
  const toc = body.toc.concat(srcs.length ? [{ id: "src", t: "Sources" }] : []);
  return { body, srcs, toc, srcNo: body.n + 1 };
}

const catalogHome = { name: SITE.name, url: "/" };

// B1 stores group slugs without display names.
const catalogGroupNames = {
  "economics-foundations": "अर्थशास्त्र की बुनियाद",
  "indian-economy": "भारतीय अर्थव्यवस्था",
  "banking-money-payments": "बैंकिंग, पैसा और भुगतान",
  "budget-tax-law": "बजट, कर और कानून",
  "investment-personal-finance": "निवेश और व्यक्तिगत वित्त",
  "global-economy": "वैश्विक अर्थव्यवस्था",
  "sectors-development": "अर्थव्यवस्था के क्षेत्र और विकास",
  "consumer-cyber-safety": "उपभोक्ता और साइबर सुरक्षा",
};

const termURL = (term) => `/shabdkosh/${encodeURIComponent(term.id)}/`;

function loadCatalog(terms) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, "catalog", `${name}.json`), "utf8"));
  const termByURL = new Map(terms.map((term) => [termURL(term), term]));
  const categoryByTermURL = new Map();
  const categories = read("categories").map((category) => ({
    ...category,
    name: category.name_hi,
    url: `/shabdkosh/category/${category.slug}/`,
    topicsByModule: new Map(category.modules.map((module) => [module, []])),
    count: 0,
  }));
  const categoryById = new Map(categories.map((category) => [category.cat_id, category]));
  for (const topic of read("topics")) {
    if (topic.status !== "EXISTING") continue;
    const category = categoryById.get(topic.cat_id);
    const term = termByURL.get(topic.canonical_url);
    if (!term || !category || categoryByTermURL.has(topic.canonical_url)) {
      throw new Error(`Invalid EXISTING catalog entry: ${topic.topic_id}`);
    }
    categoryByTermURL.set(topic.canonical_url, category);
    if (!category.topicsByModule.has(topic.module)) category.topicsByModule.set(topic.module, []);
    category.topicsByModule.get(topic.module).push({ name: term.term, url: topic.canonical_url });
    category.count++;
  }
  for (const term of terms) {
    if (!categoryByTermURL.has(termURL(term))) throw new Error(`Term missing from catalog: ${term.id}`);
  }

  const groups = read("groups").map(({ slug, cat_ids }) => {
    const group = {
      name: catalogGroupNames[slug],
      url: `/shabdkosh/group/${slug}/`,
      categories: cat_ids.map((id) => categoryById.get(id)),
    };
    if (!group.name) throw new Error(`Missing catalog group name: ${slug}`);
    group.intro = group.categories.map((category) => category.name).join(" · ");
    group.count = group.categories.reduce((count, category) => count + category.count, 0);
    for (const category of group.categories) category.group = group;
    return group;
  });
  for (const category of categories) {
    category.intro = category.count > 0
      ? `${category.name}: ${category.count} शब्द, आसान हिंदी में।`
      : `${category.name}: शब्द जल्द जुड़ेंगे।`;
    category.prerequisites = category.prerequisite_cat_ids.map((id) => categoryById.get(id));
  }
  return { groups, hubs: [...groups, ...categories], categoryByTermURL };
}

function breadcrumbHTML(trail) {
  return `<nav class="crumbs" aria-label="Breadcrumb">${trail.map(({ name, url }, i) =>
    i === trail.length - 1
      ? `<span aria-current="page">${esc(name)}</span>`
      : url ? `<a href="${esc(url)}">${esc(name)}</a>` : `<span>${esc(name)}</span>`
  ).join(' <span aria-hidden="true">›</span> ')}</nav>`;
}

function breadcrumbJSONLD(trail) {
  return jsonLD({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, url }, i) =>
      ({ "@type": "ListItem", position: i + 1, name, item: SITE.url + url })),
  });
}

function pageJSONLD(type, name, url) {
  return jsonLD({ "@context": "https://schema.org", "@type": type, name, url, inLanguage: "hi-IN" });
}

// These pages show a back link and H1 instead of a breadcrumb nav.
function backLinkJSONLD(type, name, url, parent) {
  return pageJSONLD(type, name, SITE.url + url) + breadcrumbJSONLD([parent, { name, url }]);
}

function newsArticles(posts) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  const domains = ["rbi.org.in", "npci.org.in", "cert-in.org.in", "sansad.in", "bseindia.com"]; // bseindia.com: stock exchange par companies ki aadhikarik soochna (SEBI LODR Regulation 30)
  // Both /news/ and the sitemap call this filter. Log each rejected post once.
  newsArticles.logged ??= new WeakSet();
  return posts.filter((post) => {
    function skip(reason) {
      if (!newsArticles.logged.has(post)) {
        console.warn(`news: chhoda ${post.id} — ${reason}`);
        newsArticles.logged.add(post);
      }
      return false;
    }

    if (post.cat === "editorial") return false; // sampadakiya khabar nahi hai; uska apna panna /sampadakiya/ hai
    const source = post.sources?.[0];
    if (typeof source?.label !== "string" || !source.label.trim()) return skip("source label khaali");
    let url;
    try {
      url = new URL(source.url);
    } catch {
      return skip("galat source URL");
    }
    if (url.protocol !== "https:") return skip("source URL HTTPS nahi hai");
    if (url.username || url.password) return skip("source URL mein username ya password");
    const host = url.hostname.toLowerCase();
    if (!host.endsWith(".gov.in") && !host.endsWith(".nic.in") && !host.endsWith(".gov") &&
        url.href !== "https://www.ibps.in/wp-content/uploads/Corrigendum-CRP-CSA_XVI_23.12.2026.pdf" && // IBPS CRP-CSA-XVI, 23 Dec 2026
        url.href !== "https://nsearchives.nseindia.in/corporate/BANDHANBNK_28122026233042_SE_Disclosure_CyberAttack_28122026_sd.pdf" && // Bandhan Bank, 28 Dec 2026
        url.href !== "https://aisbof.org/rece/CIRCULAR%20NO-120-2026.pdf" && // AISBOF Circular 120, UFBU letter 2026/14
        !domains.some((domain) => host === domain || host.endsWith("." + domain))) {
      return skip("domain official nahi hai");
    }
    if (!isCalendarDate(post.verified)) return skip("galat verified tareekh");
    if (post.verified > today) return skip("verified tareekh bhavishya mein hai");
    return true;
  });
}

// Khabar jis dastavej par hai, sirf wahi srot "main": true. Bina nishaan wale lekh me taareekh
// nahi dikhti. Galat nishaan ya khaali `issued` par build ruk jata hai, chahe lekh News me dikhe ya nahi.
function mainSource(post) {
  const marked = (post.sources || []).filter((s) => s.main !== undefined);
  if (!marked.length) return null;
  const [s] = marked;
  if (marked.length > 1 || s.main !== true || s !== post.sources[0]) throw new Error(`Post ${post.id}: mukhya srot ek hi, aur soochi me pehla hona chahiye`);
  if (!isCalendarDate(s.issued) || !isCalendarDate(post.verified) || s.issued > post.verified) throw new Error(`Post ${post.id}: mukhya srot ki issued taareekh galat`);
  return s;
}

function renderNews(posts) {
  const questions = new Map();
  for (const post of posts) {
    const source = mainSource(post);
    const question = source?.url?.match(/annex\/\d+\/A[SU]\d+/i)?.[0].toUpperCase();
    if (!question || (typeof post.sameSourceOk === "string" && post.sameSourceOk.trim())) continue;
    if (questions.has(question)) {
      throw new Error(`Duplicate Sansad question ${question}: ${questions.get(question)}, ${post.id}. Alag khabar ho to sameSourceOk me karan likhen.`);
    }
    questions.set(question, post.id);
  }
  const name = "ताज़ा खबर";
  const desc = "यहाँ सिर्फ़ वे लेख हैं जिनके आधिकारिक स्रोत जाँचे गए हैं। नई खबरें जाँच के बाद ही जुड़ती हैं।";
  const url = "/news/";
  const canonical = SITE.url + url;
  const trail = [{ name: SITE.name, url: "/" }, { name, url }];
  const articles = newsArticles(posts).sort((a, b) => b.date.localeCompare(a.date))
    .map((post) => ({ post, source: post.sources[0], url: `/p/${encodeURIComponent(post.id)}/` }));
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: desc,
    url: canonical,
    inLanguage: "hi-IN",
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      itemListElement: articles.map(({ url }, i) =>
        ({ "@type": "ListItem", position: i + 1, url: SITE.url + url })),
    },
  };

  return head({
    title: `${name} — सत्यापित आर्थिक और बैंकिंग खबरें | ${SITE.name}`,
    desc,
    canonical,
    pageCSS: `
#news-list .economy-card:has(>img){min-width:0}
#news-list .economy-card>img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:8px}
@media(min-width:760px){
  #news-list .economy-card:has(>img){display:grid;grid-template-columns:minmax(0,1fr) 200px;column-gap:18px}
  #news-list .economy-card>img{grid-column:2;grid-row:1/span 7;height:112px;align-self:start}
  #news-list .economy-card>img+a{padding-top:0}
}
#news-list .news-source{color:var(--ink-2);font-size:.9rem}
${articles.length ? "#news-list .news-source" : ".news-empty"} a{display:inline-block;min-height:44px;max-width:100%;vertical-align:middle;background:transparent;border:0;padding:10px 0;font-size:1rem;overflow-wrap:anywhere}
`,
  }) + `
<main id="main" aria-labelledby="news-title">
  ${breadcrumbHTML([trail[0], { name: "News", url }])}
  <h1 id="news-title">News</h1>
  <p class="standfirst">${esc(desc)}</p>
  ${articles.length === 0
    ? `<p class="news-empty">अभी यहाँ दिखाने लायक कोई सत्यापित खबर नहीं है। तब तक <a href="/shabdkosh/">शब्दकोश</a> में बैंकिंग और पैसों से जुड़े शब्द पढ़ें।</p>`
    : `<ul id="news-list" class="home-posts home-section">
    ${articles.map(({ post, source, url }) => `<li class="economy-card">${postPhoto(post)}
      <a href="${esc(url)}"><strong>${esc(post.title)}</strong></a>
      <time datetime="${esc(post.date)}">Published: ${fmtDateEn(post.date)}</time>
      <span>${esc(catLabel(post.cat))}</span>
      <p>${esc(post.summary)}</p>
      <p class="news-source">Sources: <a href="${esc(source.url)}">${esc(source.label)}</a></p>${mainSource(post) ? `
      <time class="news-issued" datetime="${esc(source.issued)}">Source Issued · ${fmtDateEn(source.issued)}</time>` : ""}
      <time datetime="${esc(post.verified)}">✓ Source Verified · ${fmtDateEn(post.verified)}</time>
    </li>`).join("\n    ")}
  </ul>`}
</main>
${jsonLD(ld)}
${breadcrumbJSONLD(trail)}` + foot();
}

function catalogLinks(items, showCount = false, renderLink = (url, content) => `<a href="${esc(url)}">${content}</a>`) {
  return `<ul class="catalog-links">${items.map(({ name, url, count }) => {
    if (count === 0) return `<li><span class="catalog-pending">${esc(name)}<small>Coming Soon</small></span></li>`;
    const content = esc(name) + (showCount ? `<small>${count} topics ready</small>` : "");
    return `<li>${renderLink(url, content)}</li>`;
  }).join("")}</ul>`;
}

function renderCatalogHub(hub) {
  const items = hub.categories
    ? hub.categories.filter(({ count }) => count !== 0)
    : [...hub.topicsByModule.values()].flat();
  const collection = hub.categories || hub.count ? pageJSONLD("CollectionPage", hub.name, SITE.url + hub.url) : "";
  const itemList = items.length ? jsonLD({
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map(({ url }, i) =>
      ({ "@type": "ListItem", position: i + 1, url: SITE.url + url })),
  }) : "";
  const parent = hub.group;
  const trail = [catalogHome, ...(parent ? [parent.count ? parent : { name: parent.name }] : []), hub];
  const hero = `<header class="arthero">
    ${breadcrumbHTML(trail)}
    <h1 class="term idx">${esc(hub.name)}</h1>
    ${hub.group ? `<p class="full">${esc(hub.intro)}</p>` : ""}
  </header>`;
  const content = hub.categories
    ? `<section class="catalog-section"><h2>Categories</h2>${catalogLinks(hub.categories, true)}</section>`
    : [...hub.topicsByModule].filter(([, topics]) => topics.length).map(([name, topics]) =>
      `<section class="catalog-section"><h2>${esc(name === "मौजूदा शब्द-पृष्ठ" ? "Available Terms" : name)}</h2>${catalogLinks(topics)}</section>`
    ).join("");
  return head({
    title: `${hub.name}${hub.categories ? ": सभी विषय" : ""} — शब्दकोश | ${SITE.name}`,
    desc: hub.intro,
    canonical: SITE.url + hub.url,
    noindex: hub.count === 0 ? "noindex,follow" : false,
    hero,
  }) + `
<main id="main">
  ${content}
  ${hub.count ? "" : "<p>No topics ready on this page yet.</p>"}
  ${hub.prerequisites?.length ? `<section class="catalog-section"><h2>Start with these Categories</h2>${catalogLinks(hub.prerequisites)}</section>` : ""}
  <p><a href="/shabdkosh/#catalog-groups">All Topic Groups</a></p>
</main>
${collection}${itemList}${hub.count ? breadcrumbJSONLD(trail) : ""}` + foot();
}

const CORRECTION_CSS = `
.correction-note{margin:14px 0;padding:12px 14px;border:1px solid #D5C396;border-radius:8px;background:#FFF8E7;color:#23211C;overflow-wrap:anywhere}
.correction-note h2{margin:0;font-size:1.125rem;line-height:1.4}
.correction-note p{margin:6px 0}
.correction-note ul{margin:0;padding-inline-start:1.25em}
.correction-note a{color:#174F82;text-decoration:underline}
`;

function correctionHTML({ date, text, sources }) {
  const formattedDate = fmtDateEn(date);
  return `
  <aside class="correction-note" role="note" aria-labelledby="correction-note-title">
    <h2 id="correction-note-title">Correction Notice — ${esc(formattedDate)}</h2>
    <p>${esc(text)}</p>
    <ul>
      ${sources.map(({ label, url }) => `<li><a href="${esc(url)}">${esc(label)}</a></li>`).join("\n      ")}
    </ul>
  </aside>`;
}

function renderTerm(t, posts, category) {
  const url = `${SITE.url}/shabdkosh/${encodeURIComponent(t.id)}/`;
  const { body, srcs, toc, srcNo } = termParts(t);
  const art = t.article ? posts.find((p) => p.id === t.article) : null;
  if (t.article && !art) throw new Error(`Term ${t.id}: lekh "${t.article}" nahi mila`);
  const checked = t.verified || t.created;
  const shareTitle = `${t.term} का मतलब: ${t.one}`;

  const term = {
    "@type": "DefinedTerm",
    name: t.term,
    alternateName: t.fullEn || undefined,
    description: plain(t.one),
    url,
    inDefinedTermSet: `${SITE.url}/shabdkosh/`,
  };
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url,
    inLanguage: "hi-IN",
    datePublished: latestDate([t.created]),
    dateModified: latestDate([modifiedDate(t), CONTENT_DATES[t.id]]),
    mainEntity: term,
  };
  const trail = [catalogHome, category.group, category, { name: t.term, url: termURL(t) }];
  const hero = `<header class="arthero">
  ${breadcrumbHTML(trail)}
  <div class="kindrow"><span class="kind">Term · ${esc(t.group)}</span><span class="verified">✓ Source Verified · ${fmtDateEn(checked)}</span><button class="pdf-top pdf-btn" type="button">PDF / Print</button>${PDF_STATUS}</div>
  <h1 class="term${String(t.term).length > 10 ? " long" : ""}">${esc(t.term)}</h1>
  <p class="full">${esc(t.full)}</p>
  <div class="one"><span class="l"><img src="/sm-mascot.webp" width="240" height="257" alt="">In One Line</span><p>${esc(t.one)}</p></div>${t.correction ? correctionHTML(t.correction) : ""}
  ${answerSource(srcs[0])}
</header>`;

  const base = String(t.term).replace(/\s*\([^()]*\)\s*$/, "").trim() || t.term;
  // Shabd: juda lekh (ho to), phir calculator (ho to), phir jude shabd. Lekh na ho to calculator hi bada card (malik ka manzoor namoona).
  const next = [art && nextPost(art, "इससे जुड़ा लेख"), nextTool(t.id), ...relatedTerms(t.related, t.id).map((hit) => nextTerm(hit, "अगला शब्द"))];

  return head({
    title: `${base} meaning in Hindi — ${t.term} का मतलब क्या है? | ${SITE.name}`,
    desc: `${base} meaning in Hindi: ${t.one}`,
    seoTitle: t.seoTitle,
    seoDesc: t.seoDesc,
    canonical: url,
    type: "article",
    published: t.created,
    hero,
    pageCSS: t.correction ? CORRECTION_CSS : "",
  }) + `
<main id="main">
  <article>
    <div class="facts">${(t.facts || []).map((f) => `<div class="fact${f.good ? " g" : ""}"><span class="k">${esc(f.k)}</span><span class="v">${esc(f.v)}</span><span class="s">${esc(f.s || "")}</span></div>`).join("")}</div>
    <nav class="toc" aria-label="On this page">${toc.map((s) => `<a href="#${s.id}">${esc(s.t)}</a>`).join("")}</nav>
    <div class="prose wk">${body.html}
    ${art ? `<p class="fullart">Full Article: <a href="/p/${encodeURIComponent(art.id)}/">${esc(t.articleLabel || art.title)}</a></p>` : ""}
    <h2 id="src"><i aria-hidden="true">${srcNo}</i><span>Sources</span></h2>
    ${sourcesHTML(srcs)}
    ${historyHTML(srcNo + 1, (t.history && t.history.length) ? t.history : [{ d: t.created, t: "पन्ना बना" }])}
    </div>
    ${nextReadHTML(next)}
    ${SELFCHECK("पन्ना")}
    <div class="postfoot">
      <a class="btn wa" href="${esc(waShare(shareTitle, url))}" target="_blank" rel="noopener">Share on WhatsApp</a>
      ${PDF_BTN}
      <button class="btn copy-link" type="button" data-url="${esc(url)}">Copy Link</button><span class="copy-status" role="status" aria-live="polite"></span>
      <a class="btn" href="mailto:${esc(SITE.email)}?subject=${encodeURIComponent(`Seedha Matlab correction: ${t.term}`)}">Found an Error? Report It</a>
      ${PDF_STATUS}
    </div>
    <p class="verline">Page Created: ${fmtDateEn(t.created)} · Last Verified: ${fmtDateEn(checked)}<br>
    यह सामान्य जानकारी है, कानूनी या वित्तीय सलाह नहीं।</p>
    ${channelBox}
    ${printUrl(url, checked)}
  </article>
</main>
<script>(function(){var b=document.querySelector('.copy-link'),s=document.querySelector('.copy-status');if(!b)return;b.addEventListener('click',async function(){try{await navigator.clipboard.writeText(b.getAttribute('data-url'));s.textContent='Link copied';}catch(e){s.textContent='Could not copy — please copy manually';}});})();</script>
<script>${PDF_JS}</script>
${body.html.includes('class="calc"') ? `<script>${CALC_JS}</script>` : ""}
${breadcrumbJSONLD(trail)}
${jsonLD(ld)}
${faqJSONLD(body.faq)}` + foot();
}

const TERM_LIST_JS = `(function(){var q=document.getElementById('tq');if(!q)return;var cards=[].slice.call(document.querySelectorAll('.termcard')),groups=[].slice.call(document.querySelectorAll('.azgroup')),empty=document.getElementById('tempty'),count=document.getElementById('tcount'),bar=document.querySelector('.azbar'),xp=document.getElementById('xposts'),xs=document.getElementById('xpages');function run(){var v=q.value.trim().toLowerCase(),n=0,vs=SMX.vars(v);cards.forEach(function(c){var tx=c.getAttribute('data-text'),ok=!v||vs.some(function(w){return tx.indexOf(w)>-1;});c.hidden=!ok;if(ok)n++;});groups.forEach(function(g){g.hidden=!g.querySelector('.termcard:not([hidden])');});empty.hidden=n>0;bar.hidden=!!v;count.textContent=v?('Results: '+n):('Total terms: '+cards.length);SMX.fill(xp,v,'p','In Articles',6,'/?q=','See all # articles →');SMX.fill(xs,v,'s','More Pages',20);}q.addEventListener('input',function(){if(SMX.pending())SMX.load(run);run();});q.addEventListener('focus',function(){SMX.load(run);});var uq=SMX.fromUrl();if(uq){q.value=uq;SMX.load(run);run();}})();`;

function renderTermIndex(terms, catalog) {
  const url = `${SITE.url}/shabdkosh/`;
  const key = (t) => String(t.sort || t.term).trim();
  const letterOf = (t) => { const c = key(t).charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : /[0-9]/.test(c) ? "0–9" : "अ"; };
  const list = terms.slice().sort((a, b) => key(a).localeCompare(key(b), "en", { sensitivity: "base" }));
  const groups = {};
  list.forEach((t) => { const L = letterOf(t); (groups[L] = groups[L] || []).push(t); });
  const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const idOf = (L) => (L === "अ" ? "az-hi" : L === "0–9" ? "az-09" : `az-${L}`);
  const bar = (groups["0–9"] ? ["0–9"] : []).concat(AZ, groups["अ"] ? ["अ"] : []).map((L) => groups[L] ? `<a href="#${idOf(L)}">${L}</a>` : `<span aria-hidden="true">${L}</span>`).join("");
  const card = (t) => `<a class="termcard" href="/shabdkosh/${encodeURIComponent(t.id)}/" data-text="${esc(termHay(t))}">
    <span class="k">Term · ${esc(t.group)}</span>
    <strong>${esc(t.term)}</strong>
    <span class="s">${esc(t.one)}</span>
  </a>`;
  const hero = `<header class="arthero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">${esc(SITE.name)}</a> <span>›</span> <span>Shabdkosh</span></nav>
  <h1 class="term idx">Money Shabdkosh</h1>
  <p class="full">पैसे से जुड़े शब्द, सीधी भाषा में। हर पन्ने के नीचे सरकारी स्रोत।</p>
  <div class="herosearch" role="search">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
    <label for="tq" class="skip">Search a term</label>
    <input id="tq" type="search" placeholder="Search a term, e.g. MDR" autocomplete="off">
  </div>
</header>`;
  return head({
    title: `पैसे का शब्दकोश — ${SITE.name}`,
    desc: "पैसे से जुड़े शब्द, सीधी भाषा में। हर पन्ने के नीचे सरकारी स्रोत।",
    canonical: url,
    hero,
  }) + `
<main id="main">
  <section class="catalog-section" id="catalog-groups">
    <h2>Topic Groups</h2>
    ${catalogLinks(catalog.groups.filter(({ count }) => count > 0), true)}
  </section>
  <nav class="azbar" aria-label="A to Z">${bar}</nav>
  <p class="azcount" id="tcount" role="status" aria-live="polite">Total terms: ${list.length}</p>
  ${["0–9"].concat(AZ, ["अ"]).filter((L) => groups[L]).map((L) => `<section class="azgroup" id="${idOf(L)}" aria-label="${L}">
    <h2 class="azletter">${L}</h2>
    <div class="termlist">${groups[L].map(card).join("")}</div>
  </section>`).join("")}
  <p class="empty" id="tempty" hidden>No term found in Shabdkosh. Try another spelling. <a href="mailto:${esc(SITE.email)}?subject=${encodeURIComponent("Seedha Matlab: yeh shabd jodiye")}">Suggest a term</a></p>
  <div class="xres" id="xposts" hidden></div>
  <div class="xres" id="xpages" hidden></div>
</main>
<script>${XSEARCH_JS}${TERM_LIST_JS}</script>${pageJSONLD("DefinedTermSet", "Money Shabdkosh", url)}${breadcrumbJSONLD([
    { name: SITE.name, url: "/" }, { name: "Shabdkosh", url: "/shabdkosh/" },
  ])}` + foot();
}
const trustPageLink = ({ slug, linkLabel }) => `<a href="/${slug}/">${esc(linkLabel)}</a>`;
const TRUST_LINK_CSS = `
.trust-links{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:24px}
.trust-links a,.trust-page .prose a,.trust-page .back,.trust-page .postfoot a{display:inline-flex;align-items:center;min-width:44px;min-height:44px;max-width:100%;vertical-align:middle}
`;

function renderPage({ slug, title, label = title, desc, body, cards, body2, pageCSS = "" }) {
  const type = { about: "AboutPage", contact: "ContactPage", pariksha: "CollectionPage", sudhaar: "CollectionPage" }[slug] || "WebPage";
  const trustPage = slug === HOW_WE_VERIFY.slug || slug === CORRECTIONS.slug;
  const related = slug === "about" || slug === "source-policy";
  return head({
    title: `${title} — ${SITE.name}`,
    desc: trustPage ? `${title} — ${desc}` : desc,
    canonical: `${SITE.url}/${slug}/`,
    pageCSS: (related || trustPage ? TRUST_LINK_CSS : "") + pageCSS,
  }) + `
<main id="main"${trustPage ? ' class="trust-page"' : ""}>
  <a class="back" href="/">← All Articles</a>
  <article>
    <header>
      <h1>${esc(label)}</h1>
      <p class="standfirst">${esc(desc)}</p>
    </header>${body ? `\n    <div class="prose">${renderBody(body)}</div>` : ""}${cards ? `\n    ${cards}` : ""}${body2 ? `\n    <div class="prose">${renderBody(body2)}</div>` : ""}${related ? `
    <nav class="prose trust-links" aria-label="Verification and Corrections">${trustPageLink(HOW_WE_VERIFY)}${trustPageLink(CORRECTIONS)}</nav>` : ""}
    <div class="postfoot"><a class="btn" href="/">All Articles</a></div>
  </article>
</main>${backLinkJSONLD(type, label, `/${slug}/`, { name: "All Articles", url: "/" })}` + foot();
}

const ABOUT = {
  slug: "about",
  title: "हमारे बारे में", label: "About Us",
  desc: "सीधा मतलब क्या काम करता है, क्या नहीं करता, नाम क्यों नहीं लिखता और गलती दिखे तो कैसे बताएँ।",
  body: `## यह डेस्क क्या करता है

अभी हमारा मुख्य काम है संदिग्ध WhatsApp/SMS संदेश, लिंक, कॉल और ऑफ़र की जाँच आसान बनाना। हर लेख में साफ़ verdict, तुरंत करने वाला कदम और आधिकारिक स्रोत मिलेगा।

पुराने लेखों में बैंकिंग अधिकार, उपभोक्ता, बीमा और EPFO से जुड़ी जानकारी भी है। इस शुरुआती दौर में हमारा नया content मुख्यतः scam alert और धोखाधड़ी के बाद तुरंत उठाए जाने वाले कदमों पर होगा।

**साइबर स्कैम** — संदिग्ध बात की पहचान, स्रोत से जाँच और अगला सुरक्षित कदम।

## यह डेस्क क्या नहीं करता

- **डर नहीं बेचता।** घबराहट फैलाकर क्लिक बटोरना आसान है, पर उससे किसी का बचाव नहीं होता।
- **सलाहकार नहीं है।** यहाँ जो है वह सामान्य जानकारी है — कानूनी या वित्तीय सलाह नहीं। अपने मामले में आधिकारिक स्रोत या पेशेवर से पुष्टि कीजिए।
- **अभी कुछ बेचता नहीं।** इस समय साइट पर कोई विज्ञापन, प्रायोजित पोस्ट या बैंक/बीमा का रेफरल लिंक नहीं है। आगे अगर साइट चलाने का खर्च निकालने के लिए विज्ञापन जोड़े गए, तो वह इसी पन्ने पर और [Privacy Policy](/privacy/) में साफ़ लिखा जाएगा — चुपचाप नहीं। और किसी भी पैसे वाले रिश्ते से यहाँ लिखी बात नहीं बदलेगी।

## नाम क्यों नहीं

यह डेस्क बिना नाम के चलता है, और यह जान-बूझकर है। मक़सद यह है कि आप बात को उसके **स्रोत** से परखें, लिखने वाले के नाम या पद से नहीं। इसीलिए हर पोस्ट के नीचे सरकारी लिंक रहता है — ताकि आप हम पर भरोसा किए बिना भी खुद जाँच सकें।

यहाँ किसी संस्था की अंदरूनी जानकारी नहीं आती। जो कुछ लिखा जाता है, वह सार्वजनिक रूप से उपलब्ध आधिकारिक दस्तावेज़ों से आता है। पूरा तरीका [Source Policy](/source-policy/) में दर्ज है।

## कुछ कहना हो

कोई तथ्य गलत लगे तो X पर @seedhamatlab को सार्वजनिक reply में बताइए। निजी जानकारी साझा न करें। सुधार की नीति भी Source Policy वाले पन्ने पर लिखी है।`,
};

const SOURCE_POLICY = {
  slug: "source-policy",
  title: "स्रोत नीति", label: "Source Policy",
  desc: "हर पोस्ट के नीचे आधिकारिक स्रोत का लिंक क्यों रहता है, कौन से स्रोत इस्तेमाल होते हैं, और गलती होने पर क्या किया जाता है।",
  body: `## बुनियादी नियम

**हर पोस्ट के नीचे कम से कम एक आधिकारिक स्रोत का लिंक रहेगा।** अगर किसी बात का स्रोत नहीं मिलता, तो वह बात यहाँ नहीं लिखी जाती — चाहे वह कितनी भी सही लगती हो।

यही इस डेस्क की पूरी बात है। आपको हम पर भरोसा करने की ज़रूरत नहीं — लिंक खोलिए और खुद देख लीजिए।

## कौन से स्रोत

पहली पसंद हमेशा मूल दस्तावेज़ होता है — सर्कुलर, अधिसूचना, मास्टर डायरेक्शन, या विभाग का अपना पोर्टल:

- **RBI** — बैंकिंग नियम, ग्राहक संरक्षण, शिकायत व्यवस्था
- **IRDAI** — बीमा से जुड़े नियम
- **EPFO** — PF, पेंशन, नामांकन
- **I4C / cybercrime.gov.in** — साइबर अपराध और हेल्पलाइन 1930
- **राष्ट्रीय उपभोक्ता हेल्पलाइन (1915) और e-Jagriti** — उपभोक्ता शिकायत और आयोग में दाखिला
- संसद, मंत्रालय और न्यायालय के दस्तावेज़, जहाँ लागू हों

समाचार रिपोर्ट को स्रोत नहीं माना जाता। अगर कोई खबर किसी नियम की बात करती है, तो हम उस नियम का मूल दस्तावेज़ ढूँढते हैं और उसी को लिंक करते हैं।

## क्या यहाँ कभी नहीं आएगा

- किसी बैंक, कंपनी या संस्था की **अंदरूनी या गोपनीय जानकारी**
- किसी **व्यक्ति या ग्राहक** से जुड़ी कोई जानकारी
- अफ़वाह, "सुना है", या फ़ॉरवर्ड मैसेज — बिना मूल दस्तावेज़ के
- कोई विज्ञापन, प्रायोजित सामग्री या रेफरल लिंक — अभी इनमें से कुछ भी साइट पर नहीं है। आगे कभी जोड़ा गया तो [About Us](/about/) और [Privacy Policy](/privacy/) में पहले लिखा जाएगा, और वह कभी तय नहीं करेगा कि यहाँ क्या सही बताया जाए

## नियम बदलते रहते हैं

हर पोस्ट पर तारीख़ दर्ज है। नियम उसके बाद बदल सकता है — इसलिए अपने मामले में हमेशा स्रोत वाला लिंक खोलकर ताज़ा स्थिति देख लीजिए। यहाँ जो है वह सामान्य जानकारी है, कानूनी या वित्तीय सलाह नहीं।

## गलती हो जाए तो

गलती हो सकती है। अगर कोई तथ्य गलत मिले, तो:

- सुधार **उसी पोस्ट में** किया जाएगा, चुपचाप हटाया नहीं जाएगा
- अगर बात का मतलब ही बदल जाता हो, तो पोस्ट में साफ़ लिखा जाएगा कि क्या सुधरा
- बताने के लिए X पर @seedhamatlab को सार्वजनिक reply दें; निजी जानकारी साझा न करें

भरोसा इसी से बनता है कि गलती मानी जाए, छुपाई न जाए।`,
};

const HOW_WE_VERIFY = {
  slug: "how-we-verify",
  title: "हम कैसे जाँचते हैं",
  linkLabel: "How We Verify",
  desc: "जानकारी छापने से पहले उसकी जाँच कैसे होती है और बाद के बदलाव कहाँ दर्ज होते हैं।",
  body: `## मूल दस्तावेज़ से मिलान

सरकारी नियम और अधिकार की बात के लिए पहली पसंद RBI, SEBI, IRDAI, EPFO, NPCI, PIB या India Code जैसे संबंधित स्रोत का मूल दस्तावेज़ है; कहीं-कहीं विभाग का आधिकारिक पोर्टल भी स्रोत होता है। मिलाते समय देखते हैं कि कौन-सा संस्करण और संशोधन लागू है।

किसी App या सेवा की सुविधा के बारे में जानकारी उसके संचालक के आधिकारिक पन्ने या सरकारी advisory से मिलाते हैं। उससे जुड़े सरकारी नियमों के लिए संबंधित नियामक का मूल दस्तावेज़ देखते हैं। समाचार report को स्रोत नहीं मानते। [Source Policy](/source-policy/) में स्रोत चुनने का तरीका है।

## छापने से पहले

किसी बदलाव को प्रकाशित करने से पहले, उसे तैयार करने वाले से अलग जाँच कराई जाती है। इसमें ज़रूरत के अनुसार Software और AI की मदद ली जाती है। प्रकाशन का अंतिम निर्णय इंसान द्वारा तय नियमों और अनुमति के अनुसार होता है। पर्याप्त पुष्टि न मिलने पर जानकारी प्रकाशित नहीं की जाती।

## छपने के बाद

हर शब्द-पन्ने पर Source Verified में दर्ज तारीख़ देखिए। बाद की दर्ज जाँच और बदलाव Update History में देख सकते हैं। शब्दकोश के दर्ज बदलाव [सुधार सूची](/sudhaar/) में भी दिखते हैं।

RBI या किसी सरकारी स्रोत का दस्तावेज़ बदलने का पता चलने पर उससे जुड़े पन्ने को फिर मिलाते हैं। नियम बदल सकते हैं, इसलिए कोई फ़ैसला लेने से पहले मूल स्रोत की ताज़ा स्थिति भी देखिए।

## Calculator का हिसाब

[Tools](/tools/) के हर कैलकुलेटर में हिसाब का तरीका और उसका स्रोत दिया है। ब्याज, किस्त और निवेश के नतीजे अनुमान हैं। इनमें पहले से भरे आँकड़े और दर सिर्फ़ उदाहरण हैं। अपने आँकड़े और दर खुद डालिए। PMJJBY और PMSBY का प्रीमियम और कवर योजना के नियमों में तय है।

## गलती दिखे तो

[Contact](/contact/) पन्ने पर दिए तरीके से बताइए। जिस बात में गलती दिखी, उसका स्रोत साथ भेज सकें तो भेजिए। अपनी निजी या गोपनीय जानकारी साझा न करें।

यह डेस्क बिना नाम के चलता है। वजह [About Us](/about/) में है।`,
};

const CORRECTIONS = {
  slug: "sudhaar",
  title: "सुधार सूची (Corrections log)",
  linkLabel: "Corrections",
  desc: "शब्दकोश के बदलावों की सुधार सूची। हर दर्ज बदलाव यहाँ खुला दिखता है, नई तारीख़ पहले।",
  pageCSS: `
.corrections{max-width:72ch;overflow-wrap:anywhere}
.corrections h2{margin:26px 0 6px}
.corrections .histlist{padding:0}
.corrections .histlist li{display:block;padding-bottom:12px}
.corrections .histlist li:before{top:22px}
.correction-byline{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px}
.corrections .histlist time{min-width:0}
.corrections .histlist p{margin:0}
`,
};

function renderCorrections(historyTerms, termsById) {
  const entries = [];
  const seen = new Set();
  for (const { id, history = [] } of historyTerms) {
    const term = termsById.get(id);
    if (!term) throw new Error(`Corrections: unknown term id ${id}`);
    for (const { d, t } of history) {
      if (!isCalendarDate(d) || typeof t !== "string" || !t.trim()) {
        throw new Error(`Term ${id}: invalid history entry`);
      }
      const text = t.trim();
      const key = JSON.stringify([id, d, text]);
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({ d, t: text, term });
    }
  }
  entries.sort((a, b) => b.d.localeCompare(a.d) || a.term.term.localeCompare(b.term.term, "en") ||
    a.term.id.localeCompare(b.term.id, "en"));
  const months = new Map();
  for (const entry of entries) {
    const month = entry.d.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(entry);
  }
  const monthLabel = new Intl.DateTimeFormat("hi-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  return `<div class="prose corrections">${[...months].map(([month, rows]) => `
    <section aria-labelledby="month-${month}">
      <h2 id="month-${month}">${monthLabel.format(new Date(`${month}-01`))}</h2>
      <ul class="histlist">${rows.map(({ d, t, term }) => `
        <li>
          <div class="correction-byline"><time datetime="${d}">${fmtDateLine(d)}</time><a href="${termURL(term)}">${esc(term.term)}</a></div>
          <p>${esc(t)}</p>
        </li>`).join("")}
      </ul>
    </section>`).join("")}
    </div>`;
}

const HOW_TO_CHECK = {
  slug: "how-to-check",
  title: "संदिग्ध message या link मिला? ऐसे check करें",
  desc: "किस पर भरोसा करें, कौन-सा link न खोलें और fraud होने पर कहाँ report करें—एक सरल decision guide।",
  body: `## 1. रुकें और पहचानें

Message में account बंद होने का डर, refund का लालच, तुरंत payment की माँग या APK install करने को कहा गया है? Link खोलकर सत्यापन शुरू न करें। Number, logo या पुरानी chat अपने आप प्रमाण नहीं हैं। उदाहरण: [बिजली KYC APK](/p/electricity-kyc-apk/) और [boss का payment message](/p/boss-whatsapp-payment/)।

## 2. दूसरे रास्ते से verify करें

जिस संस्था का नाम लिया गया है, उसकी **official website या app** खुद खोलें। Customer-care number वहीं से लें; search में ऊपर दिखा ad प्रमाण नहीं है। व्यक्ति के नाम से payment instruction आया हो तो पहले से ज्ञात number पर **अलग call** करके पुष्टि करें। [Fake customer care की guide](/p/fake-customer-care/)।

## 3. अपने अगले कदम का रास्ता चुनें

- **सिर्फ संदिग्ध call/message:** Sanchar Saathi के [Chakshu](https://sancharsaathi.gov.in/sfc/) या I4C के [Report Suspect](https://cybercrime.gov.in/cyber_suspect) में उपयुक्त जानकारी report करें। [इन रास्तों का फर्क](/p/report-suspect/)।
- **पैसा कट गया (वित्तीय साइबर ठगी):** अपने bank को official helpline/app से तुरंत बताएं; 1930 पर call करें या [cybercrime.gov.in](https://cybercrime.gov.in) पर शिकायत करें। कोई recovery की guarantee नहीं है।
- **दूसरा cybercrime (पैसा नहीं गया):** [cybercrime.gov.in](https://cybercrime.gov.in) पर शिकायत करें।
- **Screen-sharing access दी थी:** Sharing बंद करें, permissions हटाएँ और bank से account की सुरक्षा जाँच कराएँ। [तुरंत करने वाले कदम](/p/screen-share-containment/)।

## और जानें

[UPI refund में PIN का नियम](/p/upi-pin-refund/) · [FAQ](/faq/) · [Source Policy](/source-policy/)।

स्रोत: [CERT-In screen-sharing advisory](https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2020-0003&pageid=PUBVLNOTES02), [I4C National Cyber Crime Reporting Portal](https://cybercrime.gov.in), [DoT Chakshu](https://sancharsaathi.gov.in/sfc/)। आख़िरी जाँच: 23 सितम्बर 2026।`,
};

const CONTACT = {
  slug: "contact",
  title: "संपर्क", label: "Contact",
  desc: "सुधार बताने, सवाल भेजने या किसी संदिग्ध message की जाँच माँगने के लिए सीधा रास्ता।",
  body: `## कहाँ लिखें

**ईमेल — ${SITE.email}**
सबसे भरोसेमंद रास्ता। सुधार, सवाल या किसी संदिग्ध message की जाँच — सब यहीं भेजिए।

**X — [@seedhamatlab](${SITE.x})**
सार्वजनिक reply में तथ्य की गलती बताइए। यही सबसे तेज़ है।

${SITE.whatsapp ? `**WhatsApp Channel — [जुड़िए](${SITE.whatsapp})**\nनए alert सीधे मिलेंगे।` : ""}

${SITE.youtube ? `**YouTube — [@seedhamatlab](${SITE.youtube})**\nछोटे वीडियो में स्कैम और नियमों की सीधी जानकारी।` : ""}

## किस बात के लिए लिखें

- **कोई तथ्य गलत लगे** — यही सबसे ज़रूरी है। स्रोत का लिंक साथ भेजिए तो सुधार जल्दी होगा
- **कोई संदिग्ध message, link या call** मिला हो जिसकी जाँच यहाँ नहीं है
- **कोई सवाल** जो [FAQ](/faq/) पन्ने पर नहीं मिला

## लिखने से पहले यह ज़रूर पढ़िए

- **यह कोई सरकारी, बैंक, पुलिस या नियामक कार्यालय नहीं है।** यहाँ लिखने से कोई शिकायत दर्ज नहीं होती
- **अपनी निजी जानकारी मत भेजिए** — खाता संख्या, कार्ड नंबर, OTP, PIN, पासवर्ड, आधार या कोई भी दस्तावेज़। इनकी यहाँ कभी ज़रूरत नहीं पड़ेगी, और कोई माँगे तो वह धोखा है
- **किसी एक केस की कानूनी या वित्तीय सलाह यहाँ नहीं मिलती।** यहाँ जो है वह सामान्य जानकारी है

## अगर अभी धोखाधड़ी हुई है

ईमेल का इंतज़ार मत कीजिए। **1930** पर कॉल कीजिए या **[cybercrime.gov.in](https://cybercrime.gov.in)** पर report दर्ज कीजिए, और अपने बैंक को उसके आधिकारिक नंबर से तुरंत बताइए। पूरा तरीका [यहाँ](/p/online-fraud-kya-kare/) है।

## जवाब के बारे में सच

यह डेस्क एक छोटी सी कोशिश है। हर संदेश का जवाब देना हमेशा संभव नहीं होता, और कोई तय समय-सीमा नहीं है। पर **तथ्य की गलती बताने वाला हर संदेश पढ़ा जाता है** — और गलती मिलने पर सुधार उसी पोस्ट में किया जाता है, चुपचाप नहीं। तरीका [Source Policy](/source-policy/) में लिखा है।`,
};

const PRIVACY = {
  slug: "privacy",
  title: "निजता नीति", label: "Privacy Policy",
  desc: "यह साइट आपसे क्या नहीं माँगती, क्या अपने आप दर्ज होता है, और कौन-सी बाहरी सेवाएँ इस्तेमाल होती हैं।",
  updated: "2026-12-22",
  body: `**आख़िरी बदलाव:** 22 दिसंबर 2026

## सबसे पहले, छोटा जवाब

**इस साइट पर जानकारी पढ़ने के लिए आपको नाम, email, फ़ोन नंबर या कोई और निजी जानकारी देने की ज़रूरत नहीं है।** यहाँ न कोई खाता बनता है, न login है। साइट के इस्तेमाल से जुड़ी कुछ जानकारी अपने आप दर्ज होती है, जैसा नीचे बताया गया है।

## क्या अपने आप दर्ज होता है

### पढ़ने की गिनती — दो सेवाएँ

1. Cloudflare Web Analytics — इससे कुल visits, कौन-सा पन्ना कितनी बार खुला, पन्ना खुलने की गति, देश, device, browser और पाठक किस साइट से आए, इसका कुल हिसाब मिलता है। Cloudflare के अनुसार उसकी यह सेवा पाठकों की पहचान के लिए **cookie इस्तेमाल नहीं करती**। हमें इससे यह नहीं दिखता कि आप कौन हैं। [Cloudflare की Privacy Policy](https://www.cloudflare.com/privacypolicy/)
2. Google Analytics 4 (GA4) — 22 दिसंबर 2026 से। इससे मोटे तौर पर पता चलता है कि कितने पाठक दोबारा लौटे, किस पन्ने पर कितनी देर रुके और किस रास्ते (Google, Bing, WhatsApp, सीधे) से आए। इसके लिए GA4 आपके browser में _ga और _ga_<ID> नाम की cookie रख सकता है। Google के अनुसार इनकी default अवधि 2 साल है; browser की अपनी सीमा से यह कम भी हो सकती है। इन्हें आप कभी भी मिटा सकते हैं।
- क्या जाता है: खोले गए पन्ने का नाम और पता (URL), समय, cookie वाली पहचान संख्या, पन्ने पर बिताया अंदाज़न समय, scroll, बाहर के link पर click और उस link का पता, form शुरू या submit करने की सूचना (इसमें form या button का नाम और form का पता भी हो सकता है), अंदाज़न शहर/देश, भाषा, device, screen, browser और आने का रास्ता। अंदाज़न शहर/देश निकालने के लिए IP पता इस्तेमाल होता है, पर Google के अनुसार GA4 उसे न दर्ज करता है, न रखता है।
- क्या नहीं भेजते: हम आपका नाम, email, फ़ोन नंबर या Search box और Calculator में लिखी बात GA4 को जानबूझकर नहीं भेजते। जिस पन्ने के पते (URL) में search का शब्द हो (q, s, search, query या keyword), उस पर GA4 को चलने से रोका गया है। फिर भी Search box या Calculator में निजी जानकारी मत लिखिए।
- कितने दिन: GA4 में event और user data रखने की हमारी setting 2 महीने है (सबसे कम विकल्प)। जब GA4 उसी पहचान से जुड़ी नई गतिविधि दर्ज करता है, तो user data की 2 महीने की अवधि फिर से शुरू होती है। पुराने events की अवधि अपनी मूल तारीख से चलती रहती है। अवधि पूरी होने पर Google उसे अपनी मासिक प्रक्रिया में हटाता है। कुल गिनती (जैसे "इस हफ़्ते कितने पाठक") उसके बाद भी रह सकती है।
- किसलिए: साइट को बेहतर बनाने के लिए — कौन-सी जानकारी काम की है, कौन-सा पन्ना अधूरा छूटता है। हम इसे विज्ञापन के लिए इस्तेमाल नहीं करते; Google Signals और ad personalisation बंद हैं, और कोई Google Ads खाता नहीं जुड़ा है।
- मना कैसे करें: GA4 की गिनती रोकने के लिए Google का आधिकारिक [Google Analytics Opt-out Browser Add-on](https://tools.google.com/dlpage/gaoptout) लगा सकते हैं, अगर वह आपके browser में चलता हो। Cookie मिटाने, बंद करने या private/incognito window में पढ़ने से पहचान सीमित होती है, पर गिनती पूरी तरह बंद होने की गारंटी नहीं है। यह add-on Cloudflare की गिनती नहीं रोकता। GA4 रोकने पर भी साइट वैसे ही पढ़ी जा सकती है।
- Google इस जानकारी का क्या करता है: [Google का आधिकारिक पन्ना](https://policies.google.com/technologies/partner-sites) पढ़िए।

**Server logs.** साइट Cloudflare पर है। साइट दिखाने और उसकी सुरक्षा के लिए Cloudflare IP पता, browser और request से जुड़ी तकनीकी जानकारी process कर सकता है। हम इन logs को अलग से इकट्ठा नहीं करते।

## बाहरी सेवाएँ — यह भी जान लीजिए

**Google Fonts.** पन्ने के अक्षर Google के fonts server से आते हैं। पन्ना खुलते समय आपका browser Google से ये fonts माँगता है, तो आपका IP पता और request से जुड़ी तकनीकी जानकारी Google तक पहुँचती है।

**बाहर के लिंक.** हमारे लेखों में आधिकारिक स्रोत के लिंक रहते हैं (RBI, EPFO, cybercrime.gov.in वग़ैरह)। उन पर जाने के बाद उनकी अपनी नीति लागू होती है, हमारी नहीं।

## ईमेल

आप हमें [ईमेल](/contact/) करते हैं तो आपका पता और संदेश हमें मिलता है। इसका इस्तेमाल जवाब देने और बताई गई गलती जाँचने के लिए होता है। हम आपकी जानकारी बेचते नहीं हैं। email पहुँचाने वाली सेवाएँ इसे अपने नियमों के अनुसार process करती हैं।

**कृपया ईमेल में भी अपनी निजी जानकारी मत भेजिए** — खाता संख्या, कार्ड नंबर, OTP, PIN, पासवर्ड या आधार। इनकी कभी ज़रूरत नहीं पड़ेगी।

## जो यहाँ नहीं है

- कोई विज्ञापन network नहीं
- विज्ञापन के लिए कोई tracking pixel, retargeting या advertising cookie नहीं
- कोई newsletter sign-up या mailing list नहीं
- आपकी जानकारी किसी को बेची नहीं जाती

## भारतीय कानून

डिजिटल वैयक्तिक डेटा संरक्षण अधिनियम, 2023 और DPDP Rules, 2025 के प्रावधान अलग-अलग चरणों में लागू हो रहे हैं। हम लागू नियमों का पालन करने और पाठकों की जानकारी सुरक्षित रखने का प्रयास करते हैं। निजता से जुड़ा सवाल, शिकायत या अपनी जानकारी हटाने का अनुरोध ${SITE.email} पर भेजिए।

## आगे अगर कुछ बदले

अगर कभी साइट चलाने का खर्च निकालने के लिए विज्ञापन या कोई और सेवा जोड़ी गई, तो **पहले यह पन्ना बदला जाएगा** — और [About Us](/about/) पन्ने पर भी साफ़ लिखा जाएगा। चुपचाप नहीं।

कोई सवाल हो तो [Contact](/contact/) कीजिए।`,
};

const DISCLAIMER = {
  slug: "disclaimer",
  title: "ज़रूरी सूचना", label: "Disclaimer",
  desc: "यह डेस्क क्या है और क्या नहीं — किस बात पर भरोसा कीजिए, और कहाँ अपने स्रोत से पुष्टि ज़रूरी है।",
  body: `## यह कोई आधिकारिक संस्था नहीं है

**सीधा मतलब एक स्वतंत्र जन-जागरूकता डेस्क है।** यह कोई सरकारी विभाग, बैंक, पुलिस, अदालत या नियामक (RBI, IRDAI, EPFO, SEBI) **नहीं** है, न ही इनसे किसी तरह जुड़ा है। यहाँ न कोई शिकायत दर्ज होती है, न कोई मामला आगे बढ़ता है।

## यह सामान्य जानकारी है, सलाह नहीं

यहाँ जो लिखा है वह आम लोगों के लिए सरल भाषा में समझाई गई सार्वजनिक जानकारी है। यह **कानूनी, वित्तीय, बीमा या कर सलाह नहीं है**, और आपके अपने मामले को देखकर नहीं लिखी गई। कोई बड़ा फ़ैसला लेने से पहले आधिकारिक स्रोत या योग्य पेशेवर से पुष्टि कीजिए।

## नियम बदलते रहते हैं

हर पोस्ट पर तारीख़ दर्ज है और नीचे आधिकारिक स्रोत का लिंक रहता है। नियम उसके बाद बदल सकता है। **स्रोत वाला लिंक खोलकर ताज़ा स्थिति देख लेना आपकी सुरक्षा है** — यही इस डेस्क का पूरा तरीका है।

## गलती हो सकती है

पूरी कोशिश के बाद भी गलती हो सकती है। गलती मिलने पर सुधार **उसी पोस्ट में** किया जाता है, चुपचाप हटाया नहीं जाता। कुछ गलत दिखे तो ज़रूर [बताइए](/contact/) — तरीका [Source Policy](/source-policy/) में है।

इस जानकारी के आधार पर लिए गए फ़ैसलों और उनके नतीजों की ज़िम्मेदारी पाठक की अपनी है।

## बाहर के लिंक

सरकारी और आधिकारिक लिंक सुविधा के लिए दिए जाते हैं। उन पन्नों की सामग्री उनकी अपनी है और वे बिना बताए बदल सकते हैं।

## आपात स्थिति में

अगर अभी धोखाधड़ी हुई है, तो यह पन्ना पढ़ते रहने का समय नहीं है — **1930** पर कॉल कीजिए या **[cybercrime.gov.in](https://cybercrime.gov.in)** पर report कीजिए, और बैंक को उसके आधिकारिक नंबर से तुरंत बताइए।`,
};

/* ------------------------------------------------------- pariksha (exam) hub */
/* Sirf Economy / Banking / Finance wala hissa. Har syllabus pankti official notification se; har shabd link build ke samay jaancha jaata hai. */
const PK_T = (ids) => ids.map((id) => `[${TERM_TITLE[id] || id}](/shabdkosh/${id}/)`).join(" · ");
const TERM_TITLE = {};
const PK_GROUPS = [
  { h: "अर्थव्यवस्था के पैमाने: GDP और महँगाई", tag: "UPSC Prelims · GS-III · IBPS / SBI", ids: ["mospi", "gdp", "gva", "iip", "plfs", "inflation", "cpi", "wpi", "money-supply", "basis-point", "balance-of-payments", "current-account-deficit", "fdi-fpi", "exchange-rate", "human-development-index", "liberalisation", "national-income", "globalisation", "external-debt"] },
  { h: "मौद्रिक नीति, RBI और बैंकिंग ढाँचा", tag: "UPSC GS-III · IBPS / SBI", ids: ["monetary-policy", "rbi", "rbi-act", "mpc", "repo-rate", "bank-rate", "msf", "sdf", "reverse-repo", "laf", "omo", "call-money", "government-securities", "treasury-bill", "certificate-of-deposit", "commercial-paper", "crr", "slr", "ndtl", "eblr", "mclr", "banking-regulation-act", "bank-nationalisation", "commercial-bank", "co-operative-bank", "regional-rural-bank", "small-finance-bank", "payments-bank", "local-area-bank", "nbfc", "dicgc", "exim-bank", "nhb", "nabfid"] },
  { h: "क़र्ज़, NPA और वसूली", tag: "UPSC GS-III · IBPS / SBI", ids: ["npa", "sarfaesi", "ibc", "ibbi", "arc", "capital-adequacy-ratio", "credit-risk", "wilful-defaulter", "collateral", "term-loan", "cash-credit", "overdraft", "personal-loan", "home-loan", "gold-loan", "kfs", "penal-charges", "digital-lending", "credit-bureau", "cibil"] },
  { h: "समावेशी विकास और वित्तीय समावेशन", tag: "UPSC Prelims · GS-II · GS-III", ids: ["inclusive-growth", "demographic-dividend", "multidimensional-poverty", "poverty-line", "pds", "food-security", "buffer-stock", "financial-inclusion", "lead-bank-scheme", "dbt", "msp", "priority-sector-lending", "kisan-credit-card", "nabard", "sidbi", "pmjdy", "bsbd", "small-account", "business-correspondent", "mudra-loan", "stand-up-india", "msme", "microfinance", "nbfc-mfi", "self-help-group", "joint-liability-group", "pm-kisan", "pmfby", "apy", "pmjjby", "pmsby", "nps", "sukanya-samriddhi", "small-savings-schemes", "aadhaar-seeding", "aeps", "digisaathi"] },
  { h: "सरकारी बजट और कर", tag: "UPSC GS-III", ids: ["union-budget", "economic-survey", "fiscal-deficit", "revenue-deficit", "finance-commission", "niti-aayog", "direct-indirect-tax", "gst", "income-tax", "capital-gains", "income-tax-act-2025", "tax-regime", "standard-deduction", "tds", "itr", "ais", "form-16", "capital-receipts", "revenue-receipts", "revenue-expenditure", "primary-deficit", "disinvestment", "divisible-pool", "frbm-act", "fiscal-policy", "subsidy", "agricultural-income", "public-debt", "customs-duty"] },
  { h: "नियामक और शिकायत संस्थाएँ", tag: "UPSC GS-II", ids: ["rbi", "irdai", "uidai", "npci", "trai", "cert-in", "i4c", "dicgc", "sebi", "pfrda", "sebi-scores", "rbi-ombudsman", "internal-ombudsman", "pngrb"] },
  { h: "Digital भुगतान", tag: "IBPS · SBI", ids: ["upi", "upi-lite", "cbdc", "neft", "rtgs", "settlement", "imps", "nach", "aeps", "rupay", "pss-act", "payment-aggregator", "account-aggregator", "fastag", "wallet", "zero-liability"] },
  { h: "Cyber security और money-laundering", tag: "UPSC GS-III", ids: ["cert-in", "i4c", "1930", "cybercrime-gov-in", "pmla", "fiu-ind", "fatf", "cfcfrms", "mule-account", "suspect-registry", "kyc", "ckycr", "v-cip", "enforcement-directorate", "dri", "fugitive-economic-offender"] },
  { h: "निवेश", tag: "UPSC GS-III (आंशिक)", ids: ["sebi", "bond", "equity-share", "listed-company", "market-capitalisation", "mutual-fund", "sip", "aif", "venture-capital", "hedge-fund", "fno", "investment-adviser", "esg", "pension-fund", "sovereign-gold-bond", "sensex-nifty", "ipo", "credit-rating-agency", "brsr", "money-market", "capital-market", "corporate-governance"] },
];
const PK_PSC = [
  ["आंध्र प्रदेश", "https://psc.ap.gov.in/"], ["अरुणाचल प्रदेश", "https://appsc.gov.in/"], ["असम", "https://apsc.nic.in/"],
  ["बिहार", "https://bpsc.bihar.gov.in/"], ["छत्तीसगढ़", "https://psc.cg.gov.in/"], ["गोवा", "https://gpsc.goa.gov.in/"],
  ["गुजरात", "https://gpsc.gujarat.gov.in/"], ["हरियाणा", "https://hpsc.gov.in/"], ["हिमाचल प्रदेश", "https://hppsc.hp.gov.in/"],
  ["जम्मू-कश्मीर", "https://jkpsc.nic.in/"], ["झारखंड", "https://www.jpsc.gov.in/"], ["कर्नाटक", "https://kpsc.karnataka.gov.in/"],
  ["केरल", "https://www.keralapsc.gov.in/"], ["मध्य प्रदेश", "https://mppsc.mp.gov.in/"], ["महाराष्ट्र", "https://mpsc.gov.in/"],
  ["मणिपुर", "https://mpscmanipur.gov.in/"], ["मेघालय", "https://mpsc.meghalaya.gov.in/"], ["मिज़ोरम", "https://mpsc.mizoram.gov.in/"],
  ["नागालैंड", "https://npsc.nagaland.gov.in/"], ["ओडिशा", "https://www.opsc.gov.in/"], ["पंजाब", "https://www.ppsc.gov.in/"],
  ["राजस्थान", "https://rpsc.rajasthan.gov.in/"], ["सिक्किम", "https://spsc.sikkim.gov.in/"], ["तमिलनाडु", "https://www.tnpsc.gov.in/"],
  ["तेलंगाना", "https://www.tgpsc.gov.in/"], ["त्रिपुरा", "https://tpsc.tripura.gov.in/"], ["उत्तर प्रदेश", "https://uppsc.up.nic.in/"],
  ["उत्तराखंड", "https://psc.uk.gov.in/"], ["पश्चिम बंगाल", "https://psc.wb.gov.in/"],
];
const PK_EXAMS = [
  { c: "upsc", eb: "UPSC · Civil Services", h: "UPSC सिविल सेवा परीक्षा", sub: "Prelims और Mains (GS-II, GS-III) में Economy से जुड़ी official पंक्तियाँ, और उनसे जुड़े शब्द।",
    lines: [
      { h: "Prelims · General Studies Paper I (पन्ना 32)", q: "Economic and Social Development-Sustainable Development, Poverty, Inclusion, Demographics, Social Sector Initiatives, etc.", ids: ["multidimensional-poverty", "poverty-line", "inclusive-growth", "demographic-dividend", "gdp", "gva", "inflation", "cpi", "plfs", "financial-inclusion", "dbt", "pmjdy", "self-help-group", "apy", "nps", "pmjjby", "pmsby", "stand-up-india"] },
      { h: "Mains · GS-II (पन्ना 34–35)", q: "Statutory, regulatory and various quasi-judicial bodies", ids: ["rbi", "sebi", "irdai", "pfrda", "ibbi", "uidai", "trai", "nabard", "sidbi", "finance-commission", "pngrb", "coir-board", "national-automotive-board"] },
      { h: "Mains · GS-II (पन्ना 34–35)", q: "Welfare schemes for vulnerable sections of the population by the Centre and States...", ids: ["pmjdy", "dbt", "pm-kisan", "apy", "pmjjby", "pmsby", "sukanya-samriddhi", "mudra-loan"] },
      { h: "Mains · GS-III (पन्ना 35)", q: "Indian Economy and issues relating to planning, mobilization, of resources, growth, development and employment.", ids: ["mospi", "niti-aayog", "gdp", "gva", "iip", "plfs", "monetary-policy", "money-supply", "repo-rate", "inflation", "wpi", "balance-of-payments", "current-account-deficit", "fdi-fpi", "bank-nationalisation"] },
      { h: "Mains · GS-III (पन्ना 35)", q: "Inclusive growth and issues arising from it.", ids: ["inclusive-growth", "financial-inclusion", "priority-sector-lending", "lead-bank-scheme", "kisan-credit-card", "mudra-loan", "stand-up-india", "msme", "microfinance", "nbfc-mfi", "self-help-group", "joint-liability-group", "business-correspondent"] },
      { h: "Mains · GS-III (पन्ना 35)", q: "Government Budgeting.", ids: ["union-budget", "revenue-receipts", "revenue-expenditure", "capital-receipts", "fiscal-deficit", "revenue-deficit", "primary-deficit", "disinvestment", "divisible-pool", "frbm-act", "fiscal-policy", "subsidy", "finance-commission", "direct-indirect-tax", "gst", "income-tax", "agricultural-income", "government-securities", "treasury-bill", "public-debt"] },
      { h: "Mains · GS-III (पन्ना 35)", q: "Issues related to direct and indirect farm subsidies and minimum support prices...", ids: ["subsidy", "msp", "pds", "buffer-stock", "food-security", "pm-kisan", "pmfby", "kisan-credit-card", "nabard"] },
      { h: "Mains · GS-III (पन्ना 35)", q: "Investment models.", ids: ["ppp", "fdi-fpi", "bond", "equity-share", "listed-company", "market-capitalisation", "aif", "venture-capital", "hedge-fund", "fno", "investment-adviser", "esg", "sovereign-gold-bond", "ipo", "sensex-nifty", "mutual-fund", "sebi", "brsr"] },
      { h: "Mains · GS-III (पन्ना 36)", q: "...basics of cyber security; money-laundering and its prevention.", ids: ["pmla", "enforcement-directorate", "fugitive-economic-offender", "fiu-ind", "fatf", "cert-in", "i4c", "kyc", "mule-account"] },
    ],
    src: ["UPSC — CSE 2026 Notification (Notice No. 05/2026-CSE, 04.02.2026)", "https://www.upsc.gov.in/sites/default/files/Notif-CSP-2026-Engl-060226Rev.pdf"] },
  { c: "psc", eb: "State PSC · सभी राज्य", h: "राज्य लोक सेवा आयोग", sub: "हर राज्य का syllabus अलग है और बदलता रहता है, इसलिए यहाँ किसी राज्य के syllabus पर कोई दावा नहीं है। अपनी परीक्षा का syllabus अपने आयोग की official website पर मिलाइए।",
    lines: [
      { h: "अर्थव्यवस्था और banking के बुनियादी शब्द (हमारी सूची)", ids: ["gdp", "inflation", "union-budget", "fiscal-deficit", "gst", "rbi", "monetary-policy", "financial-inclusion", "msp", "nabard", "regional-rural-bank", "pmjdy", "dbt", "finance-commission", "niti-aayog", "pm-kisan", "self-help-group"] },
    ],
    psc: true,
    src: ["UPSC — State Public Service Commissions (सूची)", "https://www.upsc.gov.in/external-links/state-public-service-commissions"] },
  { c: "ssc", eb: "SSC · Combined Graduate Level", h: "SSC CGL 2026", sub: "Staff Selection Commission की Combined Graduate Level Examination, 2026 (notice 21.05.2026)। Tier-I और Tier-II में General Awareness; Tier-II का Paper-III (General Studies – Finance and Economics) सिर्फ़ Assistant Audit Officer / Assistant Accounts Officer के लिए shortlisted उम्मीदवारों का है।",
    lines: [
      { h: "Tier-I · General Awareness (notice पन्ना 30–31)", q: "...India and its neighboring countries especially pertaining History, Culture, Geography, Economic Scene, General Policy & Scientific Research.", ids: ["gdp", "inflation", "union-budget", "rbi", "repo-rate", "gst", "upi", "pmjdy"] },
      { h: "Tier-II · Paper-III, Part B: Economics and Governance (पन्ना 35)", q: "Finance Commission - Role and functions.", ids: ["finance-commission"] },
      { h: "Paper-III · Indian Economy (पन्ना 36)", q: "National Income of India-Concepts of national income, Different methods of measuring national income. ... Poverty and unemployment...", ids: ["gdp", "gva", "mospi", "plfs", "national-income", "poverty-line"] },
      { h: "Paper-III · Economic Reforms in India (पन्ना 36)", q: "Economic reforms since 1991; Liberalisation, Privatisation, Globalisation and Disinvestment.", ids: ["liberalisation", "globalisation", "fdi-fpi", "balance-of-payments"] },
      { h: "Paper-III · Money and Banking (पन्ना 36)", q: "Monetary/ Fiscal policy- Role and functions of Reserve Bank of India; functions of commercial Banks/RRB/Payment Banks. ... Budget and Fiscal deficits and Balance of payments. ... Fiscal Responsibility and Budget Management Act, 2003.", ids: ["monetary-policy", "rbi", "commercial-bank", "regional-rural-bank", "payments-bank", "union-budget", "fiscal-deficit", "revenue-deficit", "balance-of-payments"] },
    ],
    src: ["SSC — Notice: Combined Graduate Level Examination, 2026 (F. No. HQ-C11018/1/2026-C-1, 21.05.2026)", "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2025.pdf"] },
  { c: "rbi", eb: "RBI · Grade B (DR) · General", h: "RBI Grade B अधिकारी", sub: "Officers in Grade ‘B’ (DR) – General cadre, Panel Year 2026: Phase-I में General Awareness, English, Quantitative Aptitude और Reasoning; Phase-II में Paper-I (Economic and Social Issues), Paper-II (English) और Paper-III (General Finance and Management)। नीचे Phase-II की Economy / Banking वाली official पंक्तियाँ हैं।",
    lines: [
      { h: "Phase-II · Paper-I: Economic and Social Issues (विज्ञापन पन्ना 36)", q: "Growth and Development – Measurement of growth: National Income and per capita income – Poverty Alleviation and Employment Generation in India...", ids: ["gdp", "gva", "mospi", "plfs", "iip", "national-income", "poverty-line"] },
      { h: "Paper-I: Economic and Social Issues (पन्ना 36)", q: "...Monetary and Fiscal Policy since reforms of 1991 – Priorities and recommendations of Economic Survey and Union Budget – Indian Money and Financial Markets: Linkages with the economy – Role of Indian banks and Reserve Bank in the development process - Public Finance...", ids: ["monetary-policy", "repo-rate", "money-supply", "rbi", "bank-nationalisation", "union-budget", "fiscal-deficit", "revenue-deficit", "finance-commission", "direct-indirect-tax", "economic-survey", "public-debt"] },
      { h: "Paper-I: Economic and Social Issues (पन्ना 36)", q: "Globalization – Opening up of the Indian Economy – Balance of Payments, Export-Import Policy – International Economic Institutions...", ids: ["globalisation", "balance-of-payments", "current-account-deficit", "foreign-exchange-reserves", "fdi-fpi", "fatf", "world-bank", "ida", "middle-income-country", "wto", "foreign-trade-policy", "exchange-rate"] },
      { h: "Paper-III: General Finance and Management · Financial System (पन्ना 36–37)", q: "Functions of Reserve Bank of India ... Banking System in India – Structure and Developments, Financial Institutions – SIDBI, EXIM Bank, NABARD, NHB, NaBFID etc. ... Non-Banking System ... Developments in Digital Payments", ids: ["rbi", "rbi-act", "commercial-bank", "regional-rural-bank", "small-finance-bank", "payments-bank", "sidbi", "nabard", "exim-bank", "nhb", "nabfid", "nbfc", "nbfc-mfi", "upi", "cbdc", "neft", "rtgs"] },
      { h: "Paper-III · Financial Markets (पन्ना 37)", q: "Primary and Secondary Markets (Forex, Money, Bond, Equity, etc.), functions, instruments, recent developments.", ids: ["money-market", "capital-market", "call-money", "treasury-bill", "certificate-of-deposit", "commercial-paper", "government-securities", "bond", "ipo", "sensex-nifty", "sebi", "credit-rating-agency"] },
      { h: "Paper-III · General Topics (पन्ना 37)", q: "Financial Risk Management ... Financial Inclusion ... The Union Budget – Concepts, approach and broad trends ... Inflation: Definition, trends, estimates, consequences and remedies (control): WPI- CPI - components and trends...", ids: ["capital-adequacy-ratio", "npa", "credit-risk", "financial-inclusion", "pmjdy", "priority-sector-lending", "lead-bank-scheme", "union-budget", "inflation", "wpi", "cpi"] },
    ],
    src: ["RBI Services Board — Advt. No. RBISB/DA/01/2026-27 (29.04.2026), Appendix-II", "https://opportunities.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=4997"] },
  { c: "rbi", eb: "RBI · Grade B (DR) · DEPR / DSIM", h: "RBI Grade B: DEPR और DSIM", sub: "DEPR (Department of Economic and Policy Research) में Economics और DSIM (Department of Statistics and Information Management) में Statistics की post-graduate स्तर की पढ़ाई पूछी जाती है। नीचे सिर्फ़ वे पंक्तियाँ हैं, जिनसे शब्दकोश के पन्ने सीधे जुड़ते हैं।",
    lines: [
      { h: "DEPR · Phase-I Paper-I (विज्ञापन पन्ना 41)", q: "Current developments in Indian Economy (Growth, inflation, poverty, unemployment, financial sector developments, external sector developments, fiscal developments, agriculture, industry, infrastructure, and services)", ids: ["gdp", "inflation", "cpi", "plfs", "iip", "fiscal-deficit", "union-budget", "balance-of-payments", "msp"] },
      { h: "DEPR · Phase-II Paper-II (पन्ना 42)", q: "Monetary Policy in India: Evolution, Functions of the Reserve Bank of India, Monetary-Fiscal coordination, Inflation targeting, Operating framework of Monetary Policy, Current trends", ids: ["monetary-policy", "mpc", "rbi", "rbi-act", "repo-rate", "laf", "sdf", "msf", "call-money", "omo"] },
      { h: "DEPR · Phase-II Paper-II (पन्ना 42)", q: "Banking and financial sector development in India: Banks and other constituents of Indian financial markets and related developments, Current trends", ids: ["commercial-bank", "nbfc", "sebi", "government-securities", "treasury-bill", "certificate-of-deposit", "commercial-paper"] },
      { h: "DEPR · Phase-II Paper-II (पन्ना 42)", q: "External sector developments in India: Exchange rate management, external debt, Balance of payments, Current trends", ids: ["balance-of-payments", "current-account-deficit", "fdi-fpi", "external-debt"] },
      { h: "DSIM · Paper-I और II (पन्ना 45)", q: "Definition and construction of index numbers, Standard index numbers; ... Basics of macroeconomics and national accounts.", ids: ["cpi", "wpi", "iip", "gdp", "gva", "mospi", "national-income"] },
    ],
    src: ["RBI Services Board — Advt. No. RBISB/DA/01/2026-27 (29.04.2026), Appendix-III", "https://opportunities.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=4997"] },
  { c: "sbi", eb: "SBI · Probationary Officer", h: "SBI PO", sub: "State Bank of India की Probationary Officer भर्ती 2026-27।",
    lines: [
      { h: "Main परीक्षा का test (विज्ञापन पन्ना 7)", q: "General Awareness / Economy/ Banking Knowledge", ids: ["rbi", "monetary-policy", "repo-rate", "crr", "slr", "npa", "sarfaesi", "ibc", "capital-adequacy-ratio", "priority-sector-lending", "kisan-credit-card", "nabard", "sidbi", "dicgc", "kyc", "upi", "neft", "rtgs", "imps", "cbdc", "certificate-of-deposit", "commercial-paper", "treasury-bill", "bank-nationalisation", "gdp", "inflation", "union-budget", "gst"] },
    ],
    src: ["SBI — Advt. No. CRPD/PO/2026-27/09", "https://sbi.bank.in/documents/77530/57941/18062026_1_Detailed_Adv.2026.pdf/1f1a9532-8a2f-6e59-08a0-616d62a497b1"] },
  { c: "sbi", eb: "SBI · Junior Associate (Clerk)", h: "SBI Clerk (Junior Associates)", sub: "State Bank of India की Junior Associates (Customer Support & Sales) भर्ती, Advt. No. CRPD/CR/2026-27/17।",
    lines: [
      { h: "Main परीक्षा का test (विज्ञापन पन्ना 5)", q: "General/ Financial Awareness", ids: ["rbi", "repo-rate", "crr", "slr", "npa", "kyc", "dicgc", "upi", "neft", "rtgs", "imps", "atm", "debit-card", "cheque", "pmjdy", "mudra-loan", "kisan-credit-card", "inflation", "gdp", "union-budget"] },
    ],
    src: ["SBI — Advt. No. CRPD/CR/2026-27/17 (Junior Associates)", "https://sbi.bank.in/webfiles/uploads/files_2627/08/JA_2026_Detailed_Advt_Eng.pdf"] },
  { c: "ibps", eb: "IBPS · PO/MT", h: "IBPS PO/MT (CRP-XVI)", sub: "IBPS की Probationary Officer / Management Trainee भर्ती, notification 30.06.2026।",
    lines: [
      { h: "Main परीक्षा का test (notification पन्ना 15)", q: "General/ Economy/ Banking Awareness / Digital/ Financial Awareness including RBI circulars", ids: ["rbi", "monetary-policy", "repo-rate", "basis-point", "npa", "capital-adequacy-ratio", "priority-sector-lending", "lead-bank-scheme", "regional-rural-bank", "small-finance-bank", "payments-bank", "nbfc-mfi", "call-money", "certificate-of-deposit", "commercial-paper", "gdp", "inflation", "fiscal-deficit"] },
      { h: "उसी test का Digital / Financial हिस्सा", ids: ["upi", "upi-lite", "cbdc", "neft", "rtgs", "imps", "nach", "aeps", "rupay", "account-aggregator", "zero-liability", "rbi-ombudsman", "kyc", "v-cip"] },
    ],
    src: ["IBPS — CRP PO/MT-XVI Notification (30.06.2026)", "https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf"] },
  { c: "ibps", eb: "IBPS · CSA (Clerk)", h: "IBPS Clerk (CRP CSA-XVI)", sub: "IBPS की Customer Service Associates भर्ती (सरकारी banks, vacancies 2027-28); online registration 01.08.2026 से 21.08.2026।",
    lines: [
      { h: "Main परीक्षा का test (notification पन्ना 17)", q: "General/ Financial Awareness", ids: ["rbi", "repo-rate", "crr", "slr", "npa", "kyc", "dicgc", "regional-rural-bank", "small-finance-bank", "payments-bank", "upi", "neft", "rtgs", "imps", "nach", "aeps", "rupay", "pmjdy", "apy", "pmjjby", "pmsby"] },
    ],
    src: ["IBPS — Notification CRP CSA-XVI", "https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf"] },
];
const PK_CHIPS = (ids) => `<ul>${ids.map((id) => `<li><a href="/shabdkosh/${id}/">${esc(TERM_TITLE[id] || id)}</a></li>`).join("")}</ul>`;
const PARIKSHA = {
  slug: "pariksha",
  title: "परीक्षा के लिए: Economy और Banking", label: "Exams",
  desc: "UPSC, SSC, राज्य PSC और Banking परीक्षाओं के Economy / Banking हिस्से से जुड़े शब्द — हर syllabus पंक्ति official notification से, हर शब्द का अपना पन्ना।",
  body: `## यह पन्ना किसके लिए

यह पन्ना उन विद्यार्थियों के लिए है, जो UPSC, SSC, राज्य लोक सेवा आयोग या Banking परीक्षाओं के **Economy और Banking** हिस्से की तैयारी कर रहे हैं। नीचे हर परीक्षा का अपना box है: उसमें official syllabus की पंक्ति (मूल अंग्रेज़ी में, पन्ना नंबर के साथ), और उससे जुड़े शब्दकोश के पन्ने। हर शब्द-पन्ने पर RBI, सरकार या संबंधित संस्था का मूल स्रोत दिया है।

यह coaching नहीं है, और हम परीक्षा में आने वाले सवालों का अनुमान नहीं लगाते। Syllabus हर साल बदल सकता है — अपनी परीक्षा का ताज़ा notification आयोग या संस्था की official website पर ज़रूर देखिए।

## By Exam`,
  get cards() {
    return `<div class="exgrid">${PK_EXAMS.map((e) => `<section class="excard" data-c="${e.c}" aria-label="${esc(e.h)}">
<span class="ex-eb">${esc(e.eb)}</span>
<h3>${esc(e.h)}</h3>
<p class="ex-sub">${esc(e.sub)}</p>
${e.note ? `<p class="ex-note">${esc(e.note)}</p>` : ""}${e.lines.map((l) => `<div class="ex-line"><h4>${esc(l.h)}</h4>${l.q ? `<q lang="en">${esc(l.q)}</q>` : ""}${PK_CHIPS(l.ids)}</div>`).join("")}${PYQ.filter((p) => p.exam === e.c).map((p) => `<div class="ex-pyq"><h4>Past Questions (PYQ) with Answers and Explanations</h4><a href="/pariksha/pyq/${p.slug}/">${esc(p.short)} →</a></div>`).join("")}
${e.psc ? `<details><summary>Official websites of all ${PK_PSC.length} State Public Service Commissions</summary><ul>${PK_PSC.map(([st, u]) => `<li><a href="${esc(u)}" rel="noopener" target="_blank">${esc(st)}</a></li>`).join("")}</ul></details>` : ""}
<small class="ex-src">Sources: <a href="${esc(e.src[1])}" rel="noopener" target="_blank">${esc(e.src[0])}</a> · Verified 17 Oct 2026</small>
</section>`).join("\n")}</div>`;
  },
  get body2() {
    return `## All Terms by Topic

${PK_GROUPS.map((g) => `### ${g.h}\n\n**Syllabus Match:** ${g.tag}\n\n${PK_T(g.ids)}`).join("\n\n")}

## Keep in Mind

- हर box में syllabus की पंक्ति ऊपर लिखे official notification से ली गई है, 17 अक्टूबर 2026 को जाँची गई।
- शब्दों को किसी परीक्षा या topic के box में रखना हमारी अपनी व्यवस्था है, आयोग या संस्था की नहीं।
- राज्य लोक सेवा आयोगों की सूची UPSC के पन्ने से ली गई है; हर link खोलकर जाँचा गया, और जहाँ आयोग की site सुरक्षित (https) पते पर खुलती है, वही पता दिया है। कर्नाटक का UPSC सूची वाला पुराना पता नहीं खुला, इसलिए वहाँ आयोग की मौजूदा official site दी है।
- नियम और दरें बदलती रहती हैं; हर शब्द-पन्ने पर "Source Verified" की तारीख़ देखिए।`;
  },
};

const PAGES = [ABOUT, SOURCE_POLICY, HOW_TO_CHECK, CONTACT, PRIVACY, DISCLAIMER, PARIKSHA, HOW_WE_VERIFY, CORRECTIONS];

/* ---- PYQ: data/pyq.json -> /pariksha/pyq/<slug>/ ---- */
let PYQ = [];
function checkPYQ(p) {
  const n = p.sources.length, used = new Set();
  const scan = (x) => String(x || "").replace(/\[\^(\d+)\]/g, (_m, d) => { const k = +d; if (k < 1 || k > n) throw new Error(`PYQ ${p.slug}: [^${k}] ka srot nahi`); used.add(k); return ""; });
  (p.intro || []).forEach(scan);
  p.qs.forEach((q) => {
    if (!/^[abcd]$/.test(q.a) || q.o.length !== 4) throw new Error(`PYQ ${p.slug} Q${q.n}: uttar/vikalp galat`);
    if (p.key && p.key.ans && p.key.ans[q.n - 1] !== q.a.toUpperCase()) throw new Error(`PYQ ${p.slug} Q${q.n}: answer key se mel nahi`);
    q.ex.forEach(scan); scan(q.chg);
  });
  for (let k = 1; k <= n; k++) if (!used.has(k)) throw new Error(`PYQ ${p.slug}: srot [${k}] kahin istemal nahi`);
}
function renderPYQ(p) {
  const qs = p.qs.map((q) => {
    const ctx = { self: null, seen: new Set() };
    const il = (x) => autolink(inline(x), ctx);
    const L = "abcd";
    return `<section class="pyq" id="q${q.n}" aria-label="Question ${q.n}">
<div class="pyq-h"><span class="pyq-n">Question ${q.n}</span><span class="pyq-t">${esc(q.topic)}</span></div>
<div class="pyq-q" lang="en">${q.q.map((l) => l.startsWith("  ") ? `<p class="pyq-l">${il(l.trim())}</p>` : `<p>${il(l)}</p>`).join("")}<ol class="pyq-o" type="a">${q.o.map((o) => `<li>${inline(o)}</li>`).join("")}</ol></div>
<details class="pyq-a"><summary>View Answer &amp; Explanation</summary>
<p class="pyq-ans">Correct Answer (UPSC Official Answer Key): <strong>(${q.a}) ${inline(q.o[L.indexOf(q.a)])}</strong></p>
${q.ex.map((x) => `<p>${il(x)}</p>`).join("")}${q.chg ? `<p class="pyq-chg"><strong>What Changed After the Exam:</strong> ${il(q.chg)}</p>` : ""}
</details>
</section>`;
  }).join("\n");
  return head({ title: `${p.title} — ${SITE.name}`, desc: p.desc, canonical: `${SITE.url}/pariksha/pyq/${p.slug}/` }) + `
<main id="main">
  <a class="back" href="/pariksha/">← Exams</a>
  <article>
    <header>
      <h1>${esc(p.title)}</h1>
      <p class="standfirst">${esc(p.desc)}</p>
    </header>
    <div class="pyqmeta">
      <span>Question Paper: <a href="${esc(p.paper.url)}" target="_blank" rel="noopener">${esc(p.paper.label)} ↗</a></span>
      <span>Answer: <a href="${esc(p.key.url)}" target="_blank" rel="noopener">${esc(p.key.label)} ↗</a></span>
      <span>${esc(p.credit)}</span>
    </div>
    <div class="prose">${(p.intro || []).map((x) => `<p>${inline(x)}</p>`).join("")}</div>
    <ul class="pyqnav" aria-label="Jump to a question">${p.qs.map((q) => `<li><a href="#q${q.n}">${q.n}</a></li>`).join("")}</ul>
    ${qs}
    <div class="prose"><h2>Sources</h2></div>
    ${sourcesHTML(p.sources)}
    <div class="prose"><p>हर स्रोत ${esc(p.checkedText)} को खोलकर जाँचा गया। नीला शब्द दबाइए, उसका अपना आसान पन्ना खुलेगा।</p></div>
    <div class="postfoot"><a class="btn" href="/pariksha/">Exams</a></div>
  </article>
</main>${backLinkJSONLD("WebPage", p.title, `/pariksha/pyq/${p.slug}/`, { name: "Exams", url: "/pariksha/" })}` + foot();
}

/* ------------------------------------------------------------------ hubs */

const HUBS = [
  {
    slug: "scam-safety",
    title: "संदिग्ध message और साइबर स्कैम", label: "Suspicious Messages & Scams",
    desc: "WhatsApp/SMS पर आए संदिग्ध message, link, call और APK — पहचान, जाँच और fraud के बाद का पहला कदम। हर लेख में आधिकारिक स्रोत।",
    lead: "यहाँ वे सारे लेख एक जगह हैं जो संदिग्ध संदेश पहचानने, उसे स्रोत से जाँचने और धोखाधड़ी हो जाने पर तुरंत उठाए जाने वाले कदमों पर हैं।",
    cats: ["scam"],
    first: ["online-fraud-kya-kare"],
  },
  {
    slug: "paise-ke-adhikar",
    title: "आपके पैसे पर आपके अधिकार", label: "Your Money Rights",
    desc: "बैंक, बीमा, निवेश, EPFO और उपभोक्ता नियम — नुकसान होने पर आपका हक़ क्या है, समय-सीमा क्या है और शिकायत कहाँ होती है।",
    lead: "नियम आपके पक्ष में तब काम करते हैं जब आप उन्हें समय पर इस्तेमाल करें। इन लेखों में संबंधित नियम, आधिकारिक स्रोत और जहाँ लागू हो, समय-सीमा और शिकायत का रास्ता दिया गया है।",
    cats: ["bank", "insurance", "epfo", "consumer", "invest"],
    first: [],
  },
  {
    slug: "sampadakiya",
    title: "संपादकीय", label: "Editorial",
    desc: "आर्थिक विषयों पर Seedha Matlab का संपादकीय। तथ्य, विश्लेषण और राय अलग-अलग, हर तथ्य के साथ आधिकारिक स्रोत।",
    lead: "यहाँ किसी एक आर्थिक विषय को गहराई से समझाया जाता है। हर संपादकीय में तथ्य, विश्लेषण और हमारी राय अलग-अलग लिखे होते हैं, और तथ्य आधिकारिक दस्तावेज़ों से लिए जाते हैं। हम किसी राजनीतिक दल, सरकार, bank या कंपनी का प्रचार नहीं करते और निवेश की सलाह नहीं देते। गलती मिलने पर सुधार उसी पन्ने की Update History में लिखा जाता है।",
    cats: ["editorial"],
    first: [],
  },
  {
    slug: "bank-karmchari",
    title: "बैंक कर्मचारी", label: "Bank Staff",
    desc: "देश के हर बैंक के कर्मचारियों के लिए: नया नियम क्या है, शाखा के काम में क्या बदला और मूल आदेश कहाँ है। हर खबर आधिकारिक दस्तावेज़ से।",
    lead: "देश के हर बैंक के कर्मचारी के लिए: नया नियम क्या है, शाखा के काम में क्या बदला और मूल आदेश कहाँ है।",
    cats: ["staff"],
    first: [],
    staff: true,
  },
];

const hubOf = (cat) => HUBS.find((h) => h.cats.includes(cat));

function hubPosts(hub, posts) {
  const inHub = posts.filter((p) => hub.cats.includes(p.cat));
  const lead = hub.first.map((id) => inHub.find((p) => p.id === id)).filter(Boolean);
  const rest = inHub.filter((p) => !lead.includes(p));
  return [...lead, ...rest];
}

const STAFF_TOPICS = { rbi: "RBI: निर्देश और सलाह", pension: "Pension", vetan: "वेतन और DA", adalat: "अदालत के आदेश", sarkar: "सरकार के फ़ैसले" };
const STAFF_CSS = `
.bk-hero{background:linear-gradient(125deg,#0B1B3F,#0E1116 62%,#0E3B37);color:#F4F5F2;border-radius:22px;padding:26px 24px 22px;margin:10px 0 16px}
.bk-hero h1{font-family:var(--sans);font-weight:800;font-size:clamp(32px,6vw,46px);line-height:1.15;margin:0 0 8px;color:#fff}
.bk-hero p{margin:0 0 16px;font-size:18px;line-height:1.6;max-width:52ch;color:#DCE2E8}
.bk-who{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0;padding:0}.bk-who li{font-size:14px;border:1px solid #3B4A68;border-radius:99px;padding:4px 12px;color:#E9B949}
.bk-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}.bk-tabs button{font:600 15px/1.3 var(--sans);min-height:44px;padding:8px 16px;border-radius:99px;background:var(--surface);border:1px solid var(--line);color:var(--ink);cursor:pointer}
.bk-tabs button[aria-pressed=true]{background:var(--verify);border-color:var(--verify);color:#fff}
.bk-card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:20px;margin:0 0 16px;box-shadow:0 10px 26px rgba(21,32,43,.06)}
.bk-top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}.bk-tag{background:#1F4FA6;color:#fff;font-weight:700;font-size:14px;border-radius:6px;padding:4px 10px}.bk-dt{font-weight:700;color:var(--stamp);font-size:15px}
.bk-card h2{font-family:var(--sans);font-weight:800;font-size:clamp(21px,3.6vw,25px);line-height:1.38;margin:13px 0 13px;text-wrap:balance}.bk-card h2 a{color:var(--ink);text-decoration:none}.bk-card h2 a:hover{text-decoration:underline;text-underline-offset:4px}
.bk-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px;margin:0}.bk-g div{background:var(--accent-soft);border-radius:12px;padding:12px 14px;min-width:0}.bk-g dt{font-size:14px;color:var(--verify);font-weight:700}.bk-g dd{margin:2px 0 0;font-size:17px;font-weight:700;line-height:1.42;overflow-wrap:anywhere}.bk-g small{display:block;font-size:14px;font-weight:400;color:var(--ink-2)}
.bk-act{display:flex;flex-wrap:wrap;gap:10px;margin-top:15px;align-items:center}.bk-act a,.bk-act button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;padding:10px 17px;font:700 16px/1.3 var(--sans);text-decoration:none;cursor:pointer}
.bk-wa{background:#0B7A3E;color:#fff}.bk-act .copy-msg{background:transparent;border:1.5px solid var(--ink-3);color:var(--ink)}.bk-act .bk-read{color:#1F4FA6;padding-inline:4px}
.bk-sec h2{font-family:var(--sans);font-weight:800;font-size:23px;line-height:1.35;margin:26px 0 10px}
.bk-tw{overflow-x:auto;border-radius:14px;border:1px solid var(--line)}.bk-tw table{width:100%;border-collapse:collapse;background:var(--surface);font-size:16px}.bk-tw th{background:#0E1116;color:#fff;text-align:left;padding:10px 14px;font-weight:600;font-size:14px}.bk-tw td{padding:12px 14px;border-top:1px solid var(--line-soft);line-height:1.5}.bk-tw td:first-child{font-weight:700;color:var(--stamp)}
.bk-tools{display:flex;flex-wrap:wrap;gap:10px}.bk-tools a{display:inline-flex;align-items:center;min-height:44px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 18px;font-weight:700;color:var(--ink);text-decoration:none}
.bk-rule{background:#F6EED9;border-left:4px solid var(--gold);border-radius:0 12px 12px 0;padding:14px 16px;margin:22px 0;font-size:16px;line-height:1.65}.bk-rule b{display:block}
@media(max-width:640px){.bk-hero{padding:22px 18px}.bk-act a,.bk-act button{flex:1 1 auto}.bk-tw th,.bk-tw td{padding:10px}}
`;
const STAFF_JS = `(function(){var b=document.querySelectorAll('.bk-tabs button'),c=document.querySelectorAll('.bk-card');[].forEach.call(b,function(x){x.addEventListener('click',function(){[].forEach.call(b,function(y){y.setAttribute('aria-pressed',String(y===x));});var t=x.getAttribute('data-t');[].forEach.call(c,function(k){k.hidden=!!t&&k.getAttribute('data-t')!==t;});});});})();`;
function staffCard(p) {
  const s = p.staff, url = `${SITE.url}/p/${encodeURIComponent(p.id)}/`, href = `/p/${encodeURIComponent(p.id)}/`;
  return `<article class="bk-card" data-t="${esc(s.t)}">
    <div class="bk-top"><span class="bk-tag">${esc(s.k)}</span><time class="bk-dt" datetime="${esc(s.d)}">${esc(s.dl)}: ${esc(s.d2)}</time></div>
    <h2><a href="${esc(href)}">${esc(p.title)}</a></h2>
    <dl class="bk-g"><div><dt>मुख्य बात</dt><dd>${esc(s.c)}</dd></div><div><dt>किसके लिए</dt><dd>${esc(s.w)}<small>${esc(s.w2)}</small></dd></div><div><dt>मूल आदेश</dt><dd>${esc(s.o)}<small>${esc(s.o2)}</small></dd></div></dl>
    <div class="bk-act"><a class="bk-wa" href="${esc(waText(shareText(p, url, "whatsapp")))}" target="_blank" rel="noopener">WhatsApp पर भेजें</a><button class="copy-msg" type="button" data-text="${esc(shareText(p, url, "copy"))}">Copy करें</button><a class="bk-read" href="${esc(href)}">पूरी खबर →</a>${s.cust ? `<a class="bk-read" href="${esc(s.cust)}">Commercial bank के ग्राहकों के लिए पन्ना →</a>` : ""}<span class="copy-status" role="status" aria-live="polite"></span></div>
  </article>`;
}
function renderStaffHub(hub, posts) {
  const list = hubPosts(hub, posts);
  const url = `${SITE.url}/${hub.slug}/`;
  const trail = [{ name: SITE.name, url: "/" }, { name: hub.label, url: `/${hub.slug}/` }];
  const topics = Object.keys(STAFF_TOPICS).filter((t) => list.some((p) => p.staff.t === t));
  const dates = [...list].sort((a, b) => a.staff.d.localeCompare(b.staff.d));
  return head({ title: `${plain(hub.title)} — ${SITE.name}`, desc: hub.desc, canonical: url, pageCSS: STAFF_CSS }) + `
<main id="main">
  ${breadcrumbHTML(trail)}
  <header class="bk-hero">
    <h1>${esc(hub.title)}</h1>
    <p>${esc(hub.lead)}</p>
    <ul class="bk-who" aria-label="किनके लिए">${["सरकारी", "निजी", "ग्रामीण", "सहकारी", "Small Finance", "Payments Bank", "Local Area Bank", "सेवानिवृत्त"].map((x) => `<li>${x}</li>`).join("")}</ul>
  </header>
  <div class="bk-tabs" role="group" aria-label="विषय चुनिए"><button type="button" aria-pressed="true" data-t="">सभी</button>${topics.map((t) => `<button type="button" aria-pressed="false" data-t="${t}">${STAFF_TOPICS[t]}</button>`).join("")}</div>
  ${list.map(staffCard).join("\n  ")}
  <section class="bk-sec"><h2>तारीख़ के हिसाब से</h2>
    <div class="bk-tw"><table><thead><tr><th scope="col">तारीख़</th><th scope="col">क्या है</th><th scope="col">किसके काम का</th></tr></thead><tbody>${dates.map((p) => `<tr><td>${esc(p.staff.d2)}</td><td><a href="/p/${encodeURIComponent(p.id)}/">${esc(p.staff.m)}</a></td><td>${esc(p.staff.f)}</td></tr>`).join("")}</tbody></table></div>
  </section>
  <section class="bk-sec"><h2>रोज़ के काम के calculator</h2><div class="bk-tools">${Object.keys(tools.specs).map((id) => `<a href="/tools/${id}/">${esc(tools.specs[id][0])}</a>`).join("")}</div></section>
  <p class="bk-rule"><b>हमारा नियम</b>यहाँ सिर्फ़ सार्वजनिक मूल आदेश से लिखी खबरें आती हैं। किसी बैंक के अंदरूनी circular नहीं छापते और किसी संगठन या प्रबंधन का पक्ष नहीं लेते। अपने बैंक का निर्देश हमेशा देखिए।</p>
  <div class="hublinks"><div class="listhead">Other Topics</div><div class="links">
      ${HUBS.filter((h) => h.slug !== hub.slug).map((h) => `<a href="/${h.slug}/">${esc(h.label)}</a>`).join("\n      ")}
      <a href="/faq/">FAQ</a>
  </div></div>
</main>
<script>${COPY_JS}</script>
<script>${STAFF_JS}</script>
${pageJSONLD("CollectionPage", plain(hub.title), url)}
${breadcrumbJSONLD(trail)}` + foot();
}

function renderHub(hub, posts) {
  if (hub.staff) return renderStaffHub(hub, posts);
  const list = hubPosts(hub, posts);
  const others = HUBS.filter((h) => h.slug !== hub.slug);
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: `${SITE.url}/` },
      { "@type": "ListItem", position: 2, name: plain(hub.title), item: `${SITE.url}/${hub.slug}/` },
    ],
  };
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: plain(hub.title),
    description: plain(hub.desc),
    url: `${SITE.url}/${hub.slug}/`,
    inLanguage: "hi-IN",
  };

  return head({
    title: `${plain(hub.title)} — ${SITE.name}`,
    desc: hub.desc,
    canonical: `${SITE.url}/${hub.slug}/`,
  }) + `
<main id="main">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">${esc(SITE.name)}</a> <span>›</span> <span>${esc(hub.label)}</span></nav>
  <article>
    <header>
      <h1>${esc(hub.label)}</h1>
      <p class="standfirst">${esc(hub.lead)}</p>
    </header>
  </article>
  <div class="listhead">${list.length} articles</div>
  ${list.map(entryHTML).join("\n")}
  <div class="hublinks">
    <div class="listhead">Other Topics</div>
    <div class="links">
      ${others.map((h) => `<a href="/${h.slug}/">${esc(h.label)}</a>`).join("\n      ")}
      <a href="/faq/">FAQ</a>
    </div>
  </div>
</main>
${jsonLD(crumbs)}
${jsonLD(ld)}` + foot();
}

/* ------------------------------------------------------------- सवाल-जवाब */

const FAQ = [
  {
    q: "फ़ोन पर कोई कहे कि आप “डिजिटल अरेस्ट” में हैं — क्या करूँ?",
    a: "कॉल काट दीजिए। भारत के किसी भी कानून में “डिजिटल अरेस्ट” नाम की कोई चीज़ नहीं है, और कोई भी जाँच एजेंसी वीडियो कॉल पर गिरफ़्तार नहीं करती। पैसा भेज चुके हों तो तुरंत **1930** पर कॉल कीजिए और **cybercrime.gov.in** पर शिकायत दर्ज कीजिए। पूरा तरीका [इस पोस्ट](/p/digital-arrest/) में है।",
  },
  {
    q: "खाते से बिना बताए पैसा कट गया — कितनी देर में बैंक को बताना चाहिए?",
    a: "जितनी जल्दी हो सके — देरी का सीधा असर आपकी देनदारी पर पड़ता है। RBI के ग्राहक-देनदारी नियम में समय-सीमा के हिसाब से देनदारी तय होती है, और यह भी देखा जाता है कि चूक किसकी थी। चूक bank की हो, तो आपकी देनदारी शून्य है, चाहे आपने बताया हो या नहीं। चूक किसी तीसरे पक्ष की हो, तो समय पर बताने पर आपकी देनदारी शून्य होती है। 31 दिसंबर 2026 तक के लेनदेन में यह समय bank का संदेश मिलने से **3 कार्यदिवस** है। 1 जनवरी 2027 या उसके बाद के लेनदेन में यह लेनदेन की तारीख़ से **5 calendar दिन** है, जिसमें छुट्टियाँ भी गिनी जाती हैं। बैंक को लिखित में सूचित कीजिए और पावती लीजिए। शर्तें और अपवाद [इस पोस्ट](/p/golden-hour-3-din/) में दर्ज हैं।",
  },
  {
    q: "बीमा पॉलिसी गलत बताकर बेच दी गई — वापस हो सकती है?",
    a: "कम से कम एक साल की **जीवन या नई व्यक्तिगत स्वास्थ्य बीमा पॉलिसी** पर दस्तावेज़ (इलेक्ट्रॉनिक भी) मिलने से **30 दिन** का फ़्री-लुक समय है। कोई दावा न किया हो तो कारण बताकर रद्द करने का अनुरोध दें — यह अनुरोध 30 दिन के भीतर बीमा कंपनी को मिल जाना चाहिए। रिफंड से सिर्फ़ कवर की अवधि का आनुपातिक जोखिम प्रीमियम, प्रस्तावक की मेडिकल जाँच पर कंपनी का वास्तविक ख़र्च (अगर हुआ हो) और स्टांप शुल्क कट सकते हैं; लिंक्ड पॉलिसी में यूनिटें रद्द होने की तारीख़ की NAV पर वापस ख़रीदी जाती हैं। बीमा कंपनी को अनुरोध मिलने से 7 दिन के भीतर रद्दीकरण निपटाना और पैसा लौटाना होता है। [विस्तार से](/p/free-look-30-din/)।",
  },
  {
    q: "EPF में नॉमिनेशन नहीं भरा है तो क्या होगा?",
    a: "पैसा डूबता नहीं। सदस्य की मृत्यु पर वैध nomination न हो, तो PF की रक़म परिवार के पात्र सदस्यों को बराबर हिस्सों में मिलती है। ऐसा कोई सदस्य न हो, तो क़ानूनन हक़दार को मिलती है। Nominee जोड़ने के लिए सदस्य पोर्टल पर **e-nomination** भर सकते हैं। [तरीका यहाँ](/p/epf-e-nomination/)।",
  },
  {
    q: "सामान या सेवा खराब निकली — शिकायत कहाँ करूँ?",
    a: "**राष्ट्रीय उपभोक्ता हेल्पलाइन 1915** पर शिकायत करके मदद ले सकते हैं। उपभोक्ता आयोग में **e-Jagriti** पोर्टल से ऑनलाइन शिकायत भी दाखिल कर सकते हैं। सामान या सेवा के लिए चुकाई गई रक़म ₹5 लाख तक हो, तो शिकायत की फ़ीस नहीं लगती। शिकायत का कारण बनने की तारीख़ से सामान्य समय-सीमा दो साल है। [पूरा तरीका](/p/consumer-1915/)।",
  },
  {
    q: "WhatsApp पर आया कोई मैसेज या लिंक असली है या नकली — कैसे पहचानूँ?",
    a: "तीन बातें लगभग हमेशा काम करती हैं: **जल्दबाज़ी** (“24 घंटे में खाता बंद”), **डर या लालच**, और **लिंक पर जाकर जानकारी माँगना**। कोई भी सरकारी विभाग या बैंक OTP, PIN या पूरा कार्ड नंबर नहीं माँगता। शक हो तो मैसेज के लिंक पर मत जाइए — संस्था का आधिकारिक पता खुद टाइप करके खोलिए।",
  },
  {
    q: "Google/Search में दिखा customer-care number dial करूँ?",
    a: "पहले कंपनी की **official website या app** पर वही number check करें। CERT-In ने search results के customer-support numbers और अनजान screen-sharing apps से सावधान किया है। [Decision guide](/p/fake-customer-care/)। स्रोत: CERT-In advisory CIAD-2020-0003; जाँच 23 Sep 2026।",
  },
  {
    q: "Customer care वाला screen-sharing app install करवाना चाहता है — क्या करूँ?",
    a: "Call काट दें और remote-access permission न दें। CERT-In के अनुसार ऐसी access से device की activity देखी जा सकती है। अगर पहले ही access दे चुके हैं, app/permission हटाकर अपने bank को official channel से तुरंत बताएं; पैसा गया हो तो **1930** पर report करें। [पूरी बात](/p/fake-customer-care/)। स्रोत: CERT-In, I4C; जाँच 23 Sep 2026।",
  },
  {
    q: "Refund receive करने के लिए UPI PIN डालना पड़ेगा?",
    a: "**नहीं।** NPCI के अनुसार QR scan और UPI PIN payment **करने** के लिए हैं, पैसा receive करने के लिए नहीं। PIN माँगने वाला refund flow रोकें और अपने UPI app में amount/payee देखें। [समझें](/p/upi-pin-refund/)। स्रोत: NPCI Fraud Awareness; जाँच 23 Sep 2026।",
  },
  {
    q: "किसी ने payment का screenshot भेजा है — पैसे आ गए मान लूँ?",
    a: "Screenshot से पुष्टि न करें। अपने **bank/UPI app की transaction history** में credit देखकर ही सामान या सेवा दें। अगर सामने वाला ‘पहले QR scan करके PIN डालें’ कहे, रुकें। [UPI guide](/p/upi-pin-refund/)। स्रोत: NPCI Fraud Awareness; जाँच 23 Sep 2026।",
  },
  {
    q: "बिजली KYC update के नाम पर APK आया है — खोलूँ?",
    a: "**मत खोलिए।** DoT ने electricity KYC के नाम पर SMS/WhatsApp से malicious APK भेजने का pattern दर्ज किया है। Bill या connection अपने provider की official site/app से जाँचें। [क्या करें](/p/electricity-kyc-apk/)। स्रोत: DoT/PIB, 17 Jun 2024; जाँच 23 Sep 2026।",
  },
  {
    q: "संदिग्ध WhatsApp/SMS message report कहाँ करूँ अगर पैसा नहीं गया?",
    a: "DoT के **[Sanchar Saathi Chakshu](https://sancharsaathi.gov.in/sfc)** पर suspected fraud communication report कर सकते हैं। वित्तीय साइबर ठगी हुई है तो तुरंत **1930** पर call करें या [cybercrime.gov.in](https://cybercrime.gov.in) पर शिकायत दर्ज करें। गैर-वित्तीय साइबर अपराध की शिकायत [cybercrime.gov.in](https://cybercrime.gov.in) पर दर्ज करें। स्रोत: DoT, I4C; जाँच 23 Sep 2026।",
  },
  {
    q: "1930 पर call करने से पैसे वापस आना पक्का है?",
    a: "**नहीं**, recovery की guarantee नहीं है। यह financial cyber fraud की तत्काल reporting का official रास्ता है। साथ में bank को भी तुरंत बताएं, complaint number और transaction proof संभालें। स्रोत: [I4C portal](https://cybercrime.gov.in); जाँच 23 Sep 2026।",
  },
  {
    q: "Boss/रिश्तेदार के असली WhatsApp से urgent payment कहें तो?",
    a: "फिर भी **पहले से ज्ञात number पर अलग call** करके पुष्टि करें। I4C ने WhatsApp session takeover और boss impersonation का pattern बताया है। अनजान ZIP/EXE attachment न खोलें। [पूरी guide](/p/boss-whatsapp-payment/)। स्रोत: I4C/PIB, 22 Jun 2026; जाँच 23 Sep 2026।",
  },
  {
    q: "WhatsApp Web में अनजान linked device दिखे तो?",
    a: "WhatsApp में **Settings > Linked devices** खोलकर अनजान session log out करें; उस account से आए payment instructions की अलग से पुष्टि करें। I4C ने linked sessions नियमित जाँचने को कहा है। [संदर्भ](/p/boss-whatsapp-payment/)। स्रोत: I4C/PIB, 22 Jun 2026; जाँच 23 Sep 2026।",
  },
  {
    q: "Bank की शिकायत पर RBI CMS कब जा सकता हूँ?",
    a: "Bank का जवाब संतोषजनक न हो, या **30 दिन** में जवाब न मिले, तो पात्रता के अनुसार [RBI CMS](https://cms.rbi.org.in) पर शिकायत कर सकते हैं। RBI, NPCI या card network के नियमों में उस मामले के लिए 30 दिन से ज़्यादा समय तय हो, तो वही समय लागू होगा। RBI Ombudsman के पास शिकायत **90 दिन** के अंदर करनी होती है; ये 90 दिन उस समय-सीमा के पूरे होने से, या bank के आख़िरी जवाब से गिने जाते हैं, जो भी बाद में हो। बैंक में की गई पहली शिकायत और जवाब का record रखें। [समझें](/p/golden-hour-3-din/)। स्रोत: RBI — Integrated Ombudsman Scheme, 2026 के FAQ (सवाल 17); जाँच 9 Oct 2026।",
  },
  {
    q: "Video like करने के बाद पैसे deposit करने को कहें तो?",
    a: "रुकें। I4C की advisory के अनुसार task scam में शुरुआती commission के बाद ज़्यादा कमाई के नाम पर पैसा जमा करवाया जाता है। Unknown account में transfer न करें। [Task scam guide](/p/task-job-scam/)। स्रोत: I4C/MHA, 6 Dec 2023; जाँच 23 Sep 2026।",
  },
  {
    q: "TRAI के नाम पर SIM बंद करने की धमकी मिले तो?",
    a: "Call काटकर अपने telecom operator के **official channel** से जाँचें। TRAI ने कहा है कि उसके नाम पर number disconnect करने की ऐसी धमकी संभावित fraud है। [विस्तार से](/p/trai-sim-threat/)। स्रोत: TRAI/DoT, 6 Jun 2024; जाँच 23 Sep 2026।",
  },
  {
    q: "Traffic e-challan का SMS आया—कहाँ जाँचूँ?",
    a: "SMS के link पर भुगतान न करें। Browser में [official eChallan portal](https://echallan.parivahan.gov.in/) खुद खोलकर challan details देखें। Mismatch होने पर संबंधित traffic office से पुष्टि करें। [Guide](/p/fake-echallan/)। स्रोत: MoRTH और MHA; जाँच 23 Sep 2026।",
  },
  {
    q: "संदिग्ध URL report कर दिया—क्या fraud complaint भी दर्ज हो गई?",
    a: "**नहीं।** I4C का [Report Suspect](https://cybercrime.gov.in/cyber_suspect) suspected URL/number जैसे identifiers दर्ज करता है। वित्तीय साइबर ठगी हुई है तो bank को तुरंत बताएं और **1930** पर call करें या [cybercrime.gov.in](https://cybercrime.gov.in) पर औपचारिक शिकायत दर्ज करें। गैर-वित्तीय साइबर अपराध की शिकायत [cybercrime.gov.in](https://cybercrime.gov.in) पर दर्ज करें। [दोनों रास्ते](/p/report-suspect/)। स्रोत: I4C portal; जाँच 23 Sep 2026।",
  },
  {
    q: "Screen share app install कर ली थी—क्या सिर्फ uninstall काफ़ी है?",
    a: "Access/session बंद करें और permissions हटाएं; **सिर्फ uninstall को पूरी सुरक्षा न मानें**। Bank को official route से बताएं, account activity जाँचें और पैसा कटा हो तो 1930 पर report करें। [Action guide](/p/screen-share-containment/)। स्रोत: CERT-In, I4C; जाँच 23 Sep 2026।",
  },
  {
    q: "मेरे नाम पर कितनी SIM हैं, कहाँ दिखेंगी?",
    a: "DoT के [Sanchar Saathi](https://sancharsaathi.gov.in/) में **Know Mobile Connections in Your Name** खोलें। Official site पर verification के बाद connections देखें और जो आपका नहीं है उसे portal के जरिए report करें। [Step-by-step](/p/sim-connections-check/)। स्रोत: DoT; जाँच 23 Sep 2026।",
  },
  {
    q: "यह डेस्क कौन चलाता है?",
    a: "यह डेस्क बिना नाम के चलता है — ताकि आप बात को उसके **स्रोत** से परखें, लिखने वाले के नाम से नहीं। इसीलिए हर पोस्ट के नीचे सरकारी लिंक रहता है। वजह और तरीका [हमारे बारे में](/about/) और [स्रोत नीति](/source-policy/) में लिखा है।",
  },
  {
    q: "मेरा सवाल यहाँ नहीं है — कहाँ पूछूँ?",
    a: "X पर @seedhamatlab को सार्वजनिक reply में सवाल या सुधार बताइए। निजी जानकारी, मोबाइल नंबर या दस्तावेज़ न भेजें। यहाँ सामान्य जानकारी मिलती है, व्यक्तिगत कानूनी या वित्तीय सलाह नहीं।",
  },
];

function renderFAQ() {
  const faq = FAQ.map((f) => ({ question: esc(f.q), answer: inline(f.a) }));
  const items = faq.map(({ question, answer }) =>
    `    <details>
      <summary>${question}</summary>
      <div class="ans">${answer
        .replace('href="/about/">हमारे बारे में</a>', 'href="/about/">About Us</a>')
        .replace('href="/source-policy/">स्रोत नीति</a>', 'href="/source-policy/">Source Policy</a>')}</div>
    </details>`
  ).join("\n");

  const ask = `<a class="asklink" href="${esc(SITE.x)}" target="_blank" rel="noopener"><b>Suggest a Correction?</b> — X पर @seedhamatlab को public reply में बताइए। निजी जानकारी share न करें।</a>`;

  return head({
    title: `सवाल-जवाब — ${SITE.name}`,
    desc: "घोटाले, बैंकिंग अधिकार, बीमा, EPFO और उपभोक्ता शिकायत पर सबसे ज़्यादा पूछे जाने वाले सवालों के सीधे जवाब — स्रोत के साथ।",
    canonical: `${SITE.url}/faq/`,
  }) + `
<main id="main">
  <a class="back" href="/">← All Articles</a>
  <article>
    <header>
      <h1>FAQ</h1>
      <p class="standfirst">जो सवाल सबसे ज़्यादा आते हैं, उनके सीधे जवाब। हर जवाब उसी पोस्ट से जुड़ा है जहाँ स्रोत दर्ज है।</p>
    </header>
    <div class="qa">
${items}
    </div>
    ${ask}
  </article>
</main>
${faqJSONLD(faq)}` + foot();
}

function renderFeed(posts) {
  const items = posts.slice(0, 20).map((p) => {
    const url = `${SITE.url}/p/${encodeURIComponent(p.id)}/`;
    return `  <item>
    <title>${esc(plain(p.title))}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    <pubDate>${new Date(`${p.date}T06:00:00+05:30`).toUTCString()}</pubDate>
    <category>${esc(catName(p.cat))}</category>
    <description>${esc(plain(p.summary))}</description>
  </item>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(SITE.name)} | ${esc(SITE.nameEn)}</title>
  <link>${SITE.url}/</link>
  <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
  <description>${esc(plain(SITE.tagline))}</description>
  <language>hi</language>
${items}
</channel>
</rss>
`;
}

function renderMergedPost(target) {
  const title = "यह खबर अब एक ही पन्ने पर है";
  const url = `/p/${encodeURIComponent(target.id)}/`;
  return head({
    title: `${title} — ${SITE.name}`, desc: target.title, canonical: SITE.url + url,
    noindex: "noindex, follow", refresh: true,
  }) + `
<main id="main">
  <article><header><h1>${title}</h1>
  <p class="standfirst">पूरी खबर 5 सेकंड में अपने आप खुल जाएगी।</p></header>
  <p><a href="${url}">${esc(target.title)}</a></p></article>
</main>` + foot();
}

function render404() {
  return head({
    title: `पेज नहीं मिला — ${SITE.name}`,
    desc: "यह पता मौजूद नहीं है।",
    canonical: SITE.url + "/",
    noindex: true,
  }) + `
<main id="main">
  <div class="listhead">404</div>
  <article><header><h1>Page Not Found</h1>
  <p class="standfirst">हो सकता है link पुराना हो या URL गलत type हुआ हो।</p></header>
  <div class="postfoot"><a class="btn" href="/">All Articles</a></div></article>
</main>` + foot();
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="10" fill="#15202B"/>
<rect x="12.5" y="12.5" width="39" height="39" rx="5" fill="none" stroke="#A62D1F" stroke-width="3"/>
<path d="M21 33.5 L28.5 41 L44 24" fill="none" stroke="#EDEFE9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* ---------------------------------------------------------------- build */

function sorted(posts) {
  return posts.slice().sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return String(b.date).localeCompare(String(a.date));
  });
}

const pageManifest = new Set();

function write(rel, content) {
  if (rel.endsWith(".html")) {
    const url = "/" + rel.replace(/(^|\/)index\.html$/, "$1");
    if (pageManifest.has(url)) throw new Error(`Page URL collision: ${url}`);
    pageManifest.add(url);
  }
  const full = path.join(__dirname, "dist", rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  // Include quoted URLs emitted directly by widgets, news cards and JSON-LD.
  if (typeof content === "string") content = content.replace(/(["'])(https?:\/\/(?:www\.)?rbi\.org\.in\/scripts\/[^"<>\\\s]+?)\1/gi,
    (_, quote, url) => quote + srcUrl(url) + quote);
  fs.writeFileSync(full, content, "utf8");
}

function main() {
  // Populate only with verified display values. The homepage renders no empty cards.
  const economyCards = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "economy-cards.json"), "utf8"))
    .filter(({ verified, label, value }) => verified === true && typeof label === "string" && label.trim() &&
      typeof value === "string" && value.trim());
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "posts.json"), "utf8"));
  for (const post of raw.posts || []) {
    if (post?.khabar === true && post.date >= "2026-12-29" && !photoMap.posts[post.id]?.key) {
      throw new Error(`Khabar ki tasveer nahi: ${post.id}`);
    }
  }
  // Home news follows the input order, independently of pinned articles.
  const allPosts = (raw.posts || []).filter((p) => p && p.id && p.title);
  const sourcePosts = allPosts.filter((p) => p.mergedInto === undefined);
  const merged = new Map();
  for (const p of allPosts) {
    if (p.mergedInto === undefined) continue;
    const target = sourcePosts.find((candidate) => candidate.id === p.mergedInto);
    if (!target) throw new Error(`Post ${p.id}: invalid mergedInto target ${p.mergedInto}`);
    merged.set(p.id, target);
  }
  const posts = sorted(sourcePosts);
  POSTS_EN = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "posts-en.json"), "utf8")).posts
    .slice().sort((a, b) => b.date.localeCompare(a.date));
  if (new Set(POSTS_EN.map((p) => p.id)).size !== POSTS_EN.length) throw new Error("posts-en.json: ek id do baar");
  POSTS_EN.forEach((p) => checkEn(p, posts));
  const ogCards = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "post-og.json"), "utf8"));
  const relPath = path.join(__dirname, "data", "post-related.json");
  POST_RELATED = fs.existsSync(relPath) ? JSON.parse(fs.readFileSync(relPath, "utf8")) : {};
  for (const [id, list] of Object.entries(POST_RELATED)) {
    if (merged.has(id)) continue;
    for (const x of [id, ...list]) if (!posts.some((p) => p.id === x)) throw new Error(`post-related.json: lekh nahi mila: ${x}`);
  }
  for (const p of posts) {
    if (!ogCards[p.id]) throw new Error(`Missing share preview: ${p.id}`);
    if (!CARDS[p.id]) throw new Error(`Missing banner card: ${p.id}`);
  }

  // Shabdkosh: data/terms.json aur phir data/terms-2.json, terms-3.json ... ke shabd, isi kram me.
  // (GitHub ka web editor bahut badi file nahi kholta, isliye naye shabd agli file me jaate hain.)
  // Pehle padhte hain taaki lekhon me neele link ban saken.
  const readTerms = (f) => (fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).terms || []) : []);
  // Agli file me "replaces": true wala shabd pichhli file ke usi id wale shabd ki jagah leta hai (usi kram me),
  // taaki badi terms.json ko chhuye bina purane shabd sudhaare ja saken.
  const dataDir = path.join(__dirname, "data");
  const terms = readTerms(path.join(dataDir, "terms.json"));
  const historyTerms = terms.slice();
  const termFiles = fs.readdirSync(dataDir).filter((file) => /^terms-[0-9]+\.json$/.test(file))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const replacedIds = new Set();
  for (const file of termFiles) {
    for (const t of readTerms(path.join(dataDir, file))) {
      // The log includes every stored history row, including those in superseded records.
      historyTerms.push(t);
      if (!t.replaces) { terms.push(t); continue; }
      const { replaces, ...entry } = t;
      const i = terms.findIndex((x) => x.id === entry.id);
      if (i < 0) throw new Error(`Replacement for unknown term id: ${entry.id}`);
      if (replacedIds.has(entry.id)) throw new Error(`Term replaced twice: ${entry.id}`);
      replacedIds.add(entry.id);
      terms[i] = entry;
    }
  }
  const seenIds = new Set();
  for (const t of terms) {
    if (seenIds.has(t.id)) throw new Error(`Duplicate term id: ${t.id}`);
    seenIds.add(t.id);
    if (t.correction === undefined) continue;
    const { date, text, sources } = t.correction ?? {};
    if (!isCalendarDate(date) || typeof text !== "string" || !text.trim() ||
        !Array.isArray(sources) || !sources.length || sources.some((source) =>
          typeof source?.label !== "string" || !source.label.trim() ||
          typeof source.url !== "string" || !/^https?:\/\//i.test(source.url) || !URL.canParse(source.url))) {
      throw new Error(`Term ${t.id}: invalid correction notice`);
    }
  }
  const catalog = loadCatalog(terms);
  setTermLinks(terms);
  terms.forEach((t) => { TERM_TITLE[t.id] = t.term; });
  for (const g of PK_GROUPS) for (const id of g.ids) if (!seenIds.has(id)) throw new Error(`Pariksha: unknown term id ${id}`);
  for (const e of PK_EXAMS) for (const l of e.lines) for (const id of l.ids) if (!seenIds.has(id)) throw new Error(`Pariksha exam box: unknown term id ${id}`);
  const pyqPath = path.join(__dirname, "data", "pyq.json");
  if (fs.existsSync(pyqPath)) { PYQ = JSON.parse(fs.readFileSync(pyqPath, "utf8")).sets; PYQ.forEach(checkPYQ); }
  const mwPath = path.join(__dirname, "data", "mascot-welcome.json");
  if (fs.existsSync(mwPath)) {
    MW = JSON.parse(fs.readFileSync(mwPath, "utf8"));
    for (const f of ["mascot-welcome.js", "mw-body.webp", "mw-l.webp", "mw-r.webp", "mw-hand.webp"]) if (!MW.files[f]) throw new Error(`Missing mascot file: ${f}`);
    MW.audio = !!MW.files["mw-welcome.mp3"];
  }

  fs.rmSync(path.join(__dirname, "dist"), { recursive: true, force: true });

  write("index.html", renderIndex(sourcePosts, catalog, economyCards, terms));
  write("news/index.html", renderNews(posts));
  write("404.html", render404());
  posts.forEach((p) => write(path.join("p", p.id, "index.html"), renderPost(p, posts)));
  for (const [id, target] of merged) write(path.join("p", id, "index.html"), renderMergedPost(target));
  write("en/index.html", renderEnIndex(POSTS_EN));
  POSTS_EN.forEach((p) => write(path.join("en", "p", p.id, "index.html"), renderEnPost(p, POSTS_EN)));
  fs.mkdirSync(path.join(__dirname, "dist", "post-og"), { recursive: true });
  posts.forEach((p) => fs.writeFileSync(path.join(__dirname, "dist", "post-og", `${p.id}.png`), Buffer.from(ogCards[p.id], "base64")));
  PAGES.forEach((pg) => {
    const page = pg === CORRECTIONS
      ? { ...pg, cards: renderCorrections(historyTerms, new Map(terms.map((t) => [t.id, t]))) }
      : pg;
    write(path.join(pg.slug, "index.html"), renderPage(page));
  });
  PYQ.forEach((p) => write(path.join("pariksha", "pyq", p.slug, "index.html"), renderPYQ(p)));
  HUBS.forEach((h) => write(path.join(h.slug, "index.html"), renderHub(h, posts)));
  write(path.join("faq", "index.html"), renderFAQ());
  terms.forEach((t) => write(path.join("shabdkosh", t.id, "index.html"), renderTerm(t, posts, catalog.categoryByTermURL.get(termURL(t)))));
  if (terms.length) write(path.join("shabdkosh", "index.html"), renderTermIndex(terms, catalog));
  for (const hub of catalog.hubs) write(path.join(hub.url.slice(1), "index.html"), renderCatalogHub(hub));

  write("search.json", JSON.stringify(searchIndex(posts, terms, catalog)));
  write("feed.xml", renderFeed(posts));
  write("manifest.webmanifest", JSON.stringify({
    id: "/",
    name: "सीधा मतलब | Seedha Matlab",
    short_name: "सीधा मतलब",
    description: SITE.tagline,
    lang: "hi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#EDEFE9",
    theme_color: "#15202B",
    icons: [
      { src: "/icons/sm-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/sm-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/sm-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }));
  const toolPaths = toolPages.map(({ id, slug: pathName, title, desc }) => {
    const slug = pathName + "/";
    write(slug + "index.html", head({
      title: title + " — " + SITE.name, desc, canonical: SITE.url + "/" + slug,
      pageCSS: `.tool-back{min-width:44px}
      .prose a{display:inline-flex;align-items:center;justify-content:flex-start;min-height:44px;min-width:44px;max-width:100%;padding:4px;margin-block:3px}
      .calc label,.calc select{display:block;margin-bottom:12px}
      .calc input,.calc select,.calc button{min-height:44px;font-size:16px}
      .calc select{width:100%;border-radius:10px;padding:6px;background:rgba(255,255,255,.07);color:var(--on-dark);border:1px solid rgba(255,255,255,.18);color-scheme:dark}
      .calc [hidden]{display:none}
      .calc output{font-size:20px;font-weight:700;color:var(--gold)}
      .calc>.date-range small,.calc>small{display:block;color:var(--on-dark-2);margin-bottom:10px}
      .calc .date-range input{color-scheme:dark;font-size:16px}
      .calc .out{grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr))}
      .calc .o,.prose{overflow-wrap:anywhere}.termcard{margin:10px 0}`
    }) + `<main id="main"><a class="back tool-back" href="${id ? '/tools/' : '/'}">← ${id ? 'Tools' : 'Home'}</a>
      <article><h1>${title}</h1><p class="standfirst">${desc}</p>
      ${id ? tools.calculator(id, terms) : tools.hub()}</article></main>` + foot());
    return { loc: SITE.url + "/" + slug };
  });
  write("tools/pmjjby-pmsby/index.html", head({
    title: "PMJJBY और PMSBY Calculator", desc: "दोनों योजनाओं के कैलकुलेटर अब अलग हैं।",
    canonical: SITE.url + "/tools/pmjjby/", noindex: "noindex, follow", refresh: true,
  }) + `<main id="main"><article><h1>दोनों योजनाओं के कैलकुलेटर अब अलग हैं।</h1>
    <p><a href="/tools/pmjjby/">PMJJBY Calculator</a> 5 सेकंड में अपने आप खुल जाएगा।</p>
    <p>दुर्घटना बीमा के लिए <a href="/tools/pmsby/">PMSBY Calculator खोलें</a>।</p></article></main>` + foot());
  write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

  write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);

  const parikshaIds = new Set(PK_GROUPS.flatMap((group) => group.ids)
    .concat(PK_EXAMS.flatMap((exam) => exam.lines.flatMap((line) => line.ids))));
  const parikshaItems = terms.filter((term) => parikshaIds.has(term.id))
    .concat(PYQ.filter((set) => PK_EXAMS.some((exam) => exam.c === set.exam)));
  const urls = [
    ...catalog.hubs.filter((hub) => hub.count).map((hub) => ({ loc: SITE.url + hub.url })),
    { loc: `${SITE.url}/`, lastmod: latestDate([...posts, ...terms].map(itemDate)) },
    { loc: `${SITE.url}/news/`, lastmod: latestDate(newsArticles(posts).map(itemDate)) },
    ...posts.map((p) => ({ loc: `${SITE.url}/p/${encodeURIComponent(p.id)}/`, lastmod: itemDate(p) })),
    { loc: `${SITE.url}/en/`, lastmod: latestDate(POSTS_EN.map(itemDate)) },
    ...POSTS_EN.map((p) => ({ loc: enURL(p.id), lastmod: itemDate(p) })),
    ...toolPaths,
    { loc: `${SITE.url}/faq/` },
    ...(terms.length ? [{ loc: `${SITE.url}/shabdkosh/`, lastmod: latestDate(terms.map(itemDate)) }] : []),
    ...terms.map((t) => ({ loc: `${SITE.url}/shabdkosh/${encodeURIComponent(t.id)}/`, lastmod: latestDate([itemDate(t), CONTENT_DATES[t.id]]) })),
    ...HUBS.map((h) => ({ loc: `${SITE.url}/${h.slug}/`, lastmod: latestDate(hubPosts(h, posts).map(itemDate)) })),
    ...PAGES.map((pg) => ({
      loc: `${SITE.url}/${pg.slug}/`,
      lastmod: pg === PARIKSHA ? latestDate(parikshaItems.map(itemDate)) : latestDate([pg.updated]),
    })),
    ...PYQ.map((p) => ({ loc: `${SITE.url}/pariksha/pyq/${p.slug}/`, lastmod: latestDate([p.checked]) })),
  ];
  write("sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n") +
    `\n</urlset>\n`);

  // Tasveerein assets/ me ho ya repo ki jad me — dono jagah se utha li jaati hain.
  fs.mkdirSync(path.join(__dirname, "dist"), { recursive: true });
  ["og.png", "logo.jpg", "banner.jpg", "brand-logo.png"].forEach((f) => {
    const src = [path.join(__dirname, "assets", f), path.join(__dirname, f)]
      .find((c) => fs.existsSync(c));
    if (src) fs.copyFileSync(src, path.join(__dirname, "dist", f));
  });
  // Shabdkosh logo, uska nishan aur SM mascot: data/brand-img.json me base64 ke roop me.
  const brandImg = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "brand-img.json"), "utf8"));
  for (const f of ["shabdkosh-logo.webp", "shabdkosh-emblem.webp", "sm-mascot.webp"]) {
    if (!brandImg[f]) throw new Error(`Missing brand image: ${f}`);
    fs.writeFileSync(path.join(__dirname, "dist", f), Buffer.from(brandImg[f], "base64"));
  }
  if (MW) for (const [file, encoded] of Object.entries(MW.files)) {
    const asset = Buffer.from(encoded, "base64");
    let output = asset;
    if (file === "mascot-welcome.js") {
      let script = asset.toString("utf8");
      for (const [original, replacement] of [
        ['btn.textContent = ss(true) ? "🔊 दोबारा सुनें" : "🔊 स्वागत सुनें";', 'btn.textContent = ss(true) ? "🔊 Listen Again" : "🔊 Listen";'],
        ['>फिर कोशिश करें</button>', '>Try Again</button>'],
        ['आवाज़ नहीं चल पाई। ऊपर लिखा संदेश पढ़ सकते हैं, या ', 'Audio नहीं चल पाया। ऊपर लिखा message पढ़ सकते हैं, या '],
      ]) {
        const updated = script.replace(original, replacement);
        if (updated === script) throw new Error(`Missing expected text in ${file}: ${original}`);
        script = updated;
      }
      output = script;
    }
    fs.writeFileSync(path.join(__dirname, "dist", file), output);
  }
  for (const f of ["sm-192.png", "sm-512.png", "sm-maskable-512.png"]) {
    const src = path.join(__dirname, "icons", f);
    if (!fs.existsSync(src)) throw new Error(`Missing PWA icon: ${src}`);
    fs.mkdirSync(path.join(__dirname, "dist", "icons"), { recursive: true });
    fs.copyFileSync(src, path.join(__dirname, "dist", "icons", f));
  }

  const redirects = new Set([...merged.keys()].map((id) => `/p/${id}/`));
  redirects.add("/tools/pmjjby-pmsby/");
  write("page-manifest.json", JSON.stringify([...pageManifest].filter((url) => !redirects.has(url)).sort(), null, 2) + "\n");
  console.log(`बन गया: ${posts.length} पोस्ट + होम + 404 → dist/`);
}

if (require.main === module) main();
module.exports = { srcUrl };
