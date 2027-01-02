from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json, base64, io
root=Path(__file__).parent
posts=json.loads((root/'data/posts.json').read_text())['posts']
# DejaVu me Devanagari nahi hai — isliye har post ka Latin/Hinglish copy yahan.
COPY={
'karz-badhat-aur-grahak-ki-dar-january-2027':('Dar badhi toh EMI kitni badhegi?','KFS ka hisaab sanction letter mein bhi likhein.'),
'floating-rate-savings-bond-byaj-january-june-2027':('Floating Rate Savings Bond','8.05% | Jan-Jun 2027'),
'udgam-2-40-bank-lavaris-jama-january-2027':('UDGAM 2.0','Search across 40 banks'),
'rbi-10-20-100-rupaye-note-january-2027':('Rs 10, 20 and 100','Old notes stay valid'),
'beema-grahak-sudhaar-prastav-irdai-january-2027':('IRDAI proposals','Policies, claims and complaints'),
'stand-up-india-january-2027':('Stand-Up India','Jan 2027 launch proposed'),
'bank-karz-badhat-rbi-november-2026':('Nov 2026: Non-food credit','Up 20.1% year on year'),
'1-january-2027-se-kya-badlega':('1 Jan 2027: Five changes','Banking, SIMs and used cars'),
'bank-karz-fd-ausat-dar-rbi-december-2026':('Nov 2026: New FD avg 5.94%','New loan avg 8.54%'),
'sgb-2018-19-series-iv-bhugtaan-1-january-2027':('SGB 2018-19 Series IV','Rs 12,354 per unit on 1 Jan 2027'),
'bank-galat-bikri-niyam-1-january-2027':('RBI rules from 1 Jan 2027','Full refund if mis-selling is proven'),
'chhoti-bachat-byaj-dar-january-march-2027':('Small savings rates unchanged','Jan-Mar 2027: PPF 7.1%, SCSS 8.2%'),
'rbi-jurmana-karnataka-sahkari-bank-29-december-2026':('RBI fines 4 Karnataka co-op banks','Rs 65 lakh in total'),
'up-nishkriya-bank-khaate-rajya-sabha-jawab-2026':('UP: 12 public sector banks','About 6.66 crore inactive accounts'),
'atal-pension-yojana-kist-khaata-lok-sabha-jawab-2026':('APY stays open after missed payments','Pay overdue contributions and interest'),
'bank-kyc-update-ghar-baithe-rajya-sabha-jawab-2026':('Bank KYC self-declaration from home','No change or only a change of address'),
'gaon-bank-shakha-staff-khaali-pad-rajya-sabha-2026':('Rural branches of public sector banks','12,198 posts vacant on 1 Dec 2026'),
'eps-nyoonatam-pension-unchi-pension-lok-sabha-jawab-2026':('EPS minimum stays at Rs 1,000 a month','Higher pension: 1,53,668 PPOs issued'),
'gold-loan-aur-sona-notice-nbfc-lok-sabha-jawab-2026':('Gold loan notice for more gold','RBI says auction should be a last resort'),
'kisan-karz-maafi-kcc-byaj-lok-sabha-jawab-2026':('No central farm loan waiver proposal','KCC loans up to Rs 3 lakh: 4% on timely repayment'),
'rbi-jurmana-sahkari-bank-28-december-2026':('RBI fines 4 banks and a firm','Rs 37.10 lakh in total'),
'online-bond-vigyapan-sebi-niyam-8-april-2027':('Fixed is not guaranteed','SEBI bond ad rules from 8 Apr 2027'),
'jio-allianz-general-insurance-irdai-registration-29-december-2026':('IRDAI registers Jio Allianz','India now has 30 general insurers'),
'bima-asba-premium-rokna-30-din-irdai-december-2026':('Bima-ASBA: UPI mandate validity','Medical underwriting: up to 30 days'),
'sarkari-karz-yojana-rbi-ek-paripatra-29-december-2026':('Four schemes, one RBI circular','24 old circulars withdrawn'),
'videshi-mudra-shulk-website-rbi-15-january-2027':('Cross-border transaction fees','On websites by 15 January 2027'),
'mule-khaata-cyber-thagi-lok-sabha-jawab-december-2026':('36.13 lakh mule accounts','Details shared by 30 Nov 2026'),
'ibps-clerk-csa-xvi-riktiyan-23-december-2026':('IBPS Clerk (CSA-XVI)','14,353 estimated vacancies'),
'avaidh-loan-app-shikayat-lok-sabha-jawab-december-2026':('Illegal loan apps','66,772 complaints by 31 Oct 2026'),
'edli-daave-2025-26-lok-sabha-jawab':('EDLI claims in 2025-26','78,511 claims settled'),
'beema-company-guarantee-fund-lok-sabha-jawab-2026':('Insurance guarantee fund','No proposal at present'),
'sarkari-bank-cyber-taiyari-dfs-baithak-28-december-2026':('Public sector bank review','Cyber readiness and credit'),
'iip-november-2026-udyog-utpadan':('Industrial output up 2.8%','India | November 2026'),
'bank-shikayat-rbi-masauda-sujhav-1-january-2027':('RBI draft on bank complaints','Feedback by 1 Jan 2027'),
'beema-agent-commission-irdai-samiti-31-december-2026':('Proposed agent commission caps','Panel report due 31 Jan 2027'),
'bandhan-bank-cyber-ghatna-28-december-2026':('Bandhan Bank cyber incident','Bank says services continued'),
'27-september-gairhaazri-leave-ufbu-iba-2026':('Sunday absence on 27 Sep','UFBU disputes unpaid leave'),
'purani-pension-aathva-vetan-aayog-lok-sabha-jawab-2026':('Central staff pensions','No OPS revival plan under review'),
'rbi-report-2025-26-bank-npa':('RBI banking report 2025-26','GNPA at 1.5% in Sep 2026'),
'purani-gaadi-dealer-naye-niyam-2027':('Used car rules from 1 Jan 2027','10 days to take your car back'),
'loan-app-shikayat-2026-lok-sabha-jawab':('Illegal loan apps','66,772 complaints by 31 Oct 2026'),
'sbi-data-dark-web-4280-grahak-lok-sabha-jawab':('SBI records on the dark web','SBI says 4,280 customers affected'),
'cyber-thagi-ruka-paisa-money-restoration-portal':('Cyber fraud: funds on hold','Where to apply for a refund?'),
'messaging-app-sim-binding-1-january-2027':('SIM binding from 1 Jan 2027','Which SIM will the app check?'),
'innovative-co-operative-bank-delhi-rok-april-2027':('Innovative Bank, Delhi','Withdrawal limit stays at Rs 35,000.'),
'motor-vehicle-bill-2026-licence-points-challan':('Motor Vehicles Bill 2026','Licence points, challan, bima. Abhi kanoon nahi.'),
'debit-hold-niyam-abhi-lagu-karein':('Debit hold: bank intezaar na karein','Hamari raay: niyam abhi se shuru ho.'),
'gold-bond-samay-se-pehle-january-2027':('Gold bond: samay se pehle lautana','January 2027 ki saat kishten. Tareekh aur tax.'),
'gst-sanshodhan-bill-2026-chhote-dukandar':('GST Bill: chhote dukandar','Sansad se paas. Abhi kanoon nahi.'),
'beema-karmchari-vetan-sanshodhan-2027':('Beema karmchari: vetan sanshodhan','Pichhla 2022 se. Agla kab?'),
'sarkari-bank-merger-sansad-jawab-2026':('Sarkari bank ka merger?','Sansad me sarkar ka jawab'),
'debit-hold-rbi-niyam-2027':('Debit hold: RBI ka naya niyam','Grahak ko 7 din. 1 July 2027 se.'),
'bank-cyber-ghatna-grahak-ko-suchna':('Bank cyber ghatna: grahak ko kab?','Hamari raay: 24 ghante mein seedhe batayein.'),
'cbi-builder-bank-63-adhikari-aaropatra':('Home loan cases: CBI ke aaropatra','26 maamle, 63 adhikari. Aarop hai, dosh saabit nahi.'),
'itr-31-december-2026-aakhri-tareekh':('Missed your ITR? Check ITR-U eligibility','Already filed? A revision fee now applies.'),
'swasthya-bima-claim-kharij-2026':('Health claim kharij hua? Ab kya karein','Pehle company ko shikayat, phir Bima Lokpal.'),
'duniya-byaj-dar-december-2026':('Duniya me byaj kyun badh raha hai?','RBI 6%, Fed, ECB, BoJ sab ne badhaya.'),
'bank-board-karmchari-director-bill-2026':('Bank board: karmchari director ka pad','Naye Bill ki list me nahi. Abhi Bill hai, kanoon nahi.'),
'paanch-din-banking-sthiti':('5-day banking: kahan tak pahuncha','Sarkar, Sep 2026: maang par vichar jaari.'),
'videshi-sampatti-fast-ds-31-december':('FAST-DS 2026: Form 1 due 31 January 2027','File on the Income Tax e-filing portal.'),
'bank-cyber-ghatna-december-2026':('9 banks ki cyber suraksha soochnayein','Anjaan len-den dikhe to turant bank aur 1930.'),
'upi-atm-fail-100-rupaye-roz':('UPI ya ATM fail? Rs 100 roz ka niyam','Tay samay ke baad muaavza apne aap aana chahiye.'),
'loan-app-block-karna-kaafi-nahi':('Loan app block karna kaafi nahi','Hamari raay: store ki jaanch aur mazboot ho.'),
'sahara-refund-december-2026':('Sahara refund: kitna mila, claim kahan','Sirf sarkari portal par, message ke link se nahi.'),
'loan-vasooli-agent-naye-niyam-2027':('Loan vasooli ke naye niyam','1 January 2027 se: samay, phone lock aur shikayat.'),
'america-gdp-july-september-2026':('America GDP: 4.3% ka matlab','Saalana dar hai, teen mahine ki badhotari nahi.'),
'farzi-loan-app-shikayat-2026':('Loan app asli hai?','Install se pehle RBI ki list mein naam dekhein.'),
'sebi-kyc-niyam-24-december':('SEBI KYC: naye niyam lagu','Demat aur mutual fund mein kya aasan hua, samjhein.'),
'call-par-otp':('Call par OTP maanga?','Bank kabhi OTP nahi maangta. Call kaat dein.'),
'credit-report-muft-kaise':('Poori report muft mein','Saal mein ek baar, har bureau se.'),
'credit-report-shikayat-kahan':('Shikayat kiske paas?','Bank 21 din, bureau 30 din.'),
'credit-report-kab-update':('Chuka diya, dikh nahi raha?','Bank ab mahine mein 4 baar data bhejte hain.'),
'upi-mdr-15-october':('UPI mehenga ho jayega?','Grahak se ek paisa nahi. MDR dukandar par.'),
'purana-khata-udgam':('Purani passbook ya FD?','10 saal baad bhi paisa aapka hai.'),
'khata-freeze-cyber':('Khata freeze ho gaya?','Jo tay hai, aur jo ab tak tay nahi.'),
'cibil-galat-entry':('Credit report mein galat entry?','30 din mein nipatara. Deri par Rs 100 roz.'),
'online-fraud-kya-kare':('Online fraud ho gaya?','Bank ko batayein. 1930 par report karein.'),
'digital-arrest':('Video call par arrest?','Call kaat dein. Alag se verify karein.'),
'golden-hour-3-din':('Paise kat gaye?','Bank ko turant batayein.'),
'free-look-30-din':('Life ya nayi individual health policy?','Policy ki avadhi kam se kam 1 saal ho to document milne se 30 din ka free-look.'),
'epf-e-nomination':('EPF nominee check kiya?','Official portal par details dekhein.'),
'consumer-1915':('Product mein problem?','Proof rakhein. Official help route dekhein.'),
'fake-customer-care':('Search wala helpline?','Number official website se verify karein.'),
'electricity-kyc-apk':('Bijli KYC ka APK?','Message se aaya APK install na karein.'),
'upi-pin-refund':('Refund lene ko UPI PIN?','Paise receive karne ko PIN nahi chahiye.'),
'boss-whatsapp-payment':('Boss ne payment kaha?','Alag phone call par confirm karein.'),
'task-job-scam':('Task ke liye payment?','Aur paise bhejne se pehle ruk jaayein.'),
'trai-sim-threat':('TRAI se SIM band call?','Apne operator se seedha check karein.'),
'fake-echallan':('E-challan ka link aaya?','Official portal khud kholkar check karein.'),
'report-suspect':('Suspicious message?','Official reporting route use karein.'),
'screen-share-containment':('Screen share kiya tha?','Access band karein. Bank ko batayein.'),
'sim-connections-check':('Aapke naam par unknown SIM?','Sanchar Saathi par khud check karein.'),
'bank-pension-updation-supreme-court':('Bank pension updation','Bank ko kanooni kaam ke liye 3 mahine.'),
'shakha-thagi-shikayat-niyam-2027':('Thagi ki shikayat: naye niyam','1 January 2027 se. Shakha ke liye saral saar.'),
'bank-mitra-bc-niyam-2027':('Bank Mitra ke naye niyam','1 April 2027 se. Base branch aur certification.'),
'bank-me-ai-rbi-guidance':('Bank mein AI: RBI guidance','Swaichhik hai. Karmchari aur grahak ke liye saar.'),
'viksit-bharat-banking-samiti':('Banking samiti kya dekhegi?','6 mukhya vishay. Naya niyam ghoshit nahi.'),
'thagi-muaavza-aur-rok':('Rs 25,000 tak ka muaavza','Rahat hai. Par thagi rokne ke upaay kitne kaargar?'),
'upi-thagi-aankde-2026':('UPI thagi: 19.45 lakh maamle','8 mahine mein Rs 1,701 crore. Sahi matlab samjhein.'),
'fractional-property-sebi-chetavni':('Property ka chhota hissa?','SEBI: bina niyaman wale platform se saavdhan.'),
'sme-ipo-1-lakh-sebi':('SME IPO mein Rs 1 lakh se?','SEBI ki manzoori mili. Abhi lagu nahi.'),
'ai-encryption-chetavni-sach':('Bank account ab safe nahi?','Abhi turant khatra nahi. OTP kisi ko na dein.'),
}
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
brand_logo=Image.open(root/'assets/brand-logo.png').convert('RGBA').resize((64,64),Image.Resampling.LANCZOS)
F=lambda size,heavy=False:ImageFont.truetype(bold if heavy else font,size)

# Site ke dark band se mel khaate rang.
THEME={
 'info':  dict(bg=(14,17,22),  deep=(18,40,44),  accent=(233,185,73),  pill=(26,33,41), rule=(46,55,64)),
 'right': dict(bg=(14,17,22),  deep=(18,48,44),  accent=(233,185,73),  pill=(26,36,41), rule=(46,58,64)),
 'alert': dict(bg=(20,14,13),  deep=(58,22,17),  accent=(240,160,140), pill=(38,24,22), rule=(70,44,40)),
}
LABEL={'scam':'SCAM CHECK','bank':'BANKING SAFETY','insurance':'INSURANCE','consumer':'CONSUMER HELP','epfo':'EPF SELF-CHECK','invest':'INVESTOR CHECK','editorial':'EDITORIAL','staff':'BANK STAFF','world':'WORLD ECONOMY'}
LABEL_ID={'atal-pension-yojana-kist-khaata-lok-sabha-jawab-2026':'PENSION / APY',
          'purani-pension-aathva-vetan-aayog-lok-sabha-jawab-2026':'PENSION NEWS'}
WHITE=(244,245,242); MUTED=(152,163,174)

def fit(draw,s,xmax,size=62,floor=32):
 while draw.textbbox((0,0),s,font=F(size,True))[2]>xmax and size>floor: size-=2
 return F(size,True)

out={}
for p in posts:
 key=p['id']; title,action=COPY[key]
 t=THEME.get(p.get('severity','info'),THEME['info'])
 im=Image.new('RGB',(1200,630),t['bg']); d=ImageDraw.Draw(im)

 # site ke card jaisa bada halka ring, upar-daayein se bahar nikalta hua
 d.ellipse((905,-175,1505,425),fill=t['deep'])
 d.ellipse((933,-147,1477,397),fill=t['bg'])

 im.paste(brand_logo,(80,66),brand_logo)
 d.text((162,72),'SEEDHA MATLAB',font=F(25,True),fill=WHITE)
 d.text((163,105),'VERIFIED HELP  /  SOURCE LINKED',font=F(14,True),fill=t['accent'])

 lbl=LABEL_ID.get(key,LABEL.get(p['cat'],'SAFETY'))
 lw=d.textbbox((0,0),lbl,font=F(17,True))[2]
 d.rounded_rectangle((80,180,80+lw+44,224),radius=22,fill=t['pill'],outline=t['rule'],width=1)
 d.text((102,192),lbl,font=F(17,True),fill=t['accent'])

 d.text((80,266),title,font=fit(d,title,1000),fill=WHITE)

 d.rounded_rectangle((80,392,1120,470),radius=20,fill=t['pill'])
 d.text((108,410),action,font=fit(d,action,984,30,22),fill=WHITE)

 source=(p.get('sources') or [{}])[0].get('label','Official source').split(' — ')[0]
 source=' '.join(source.split())
 # DejaVu me Devanagari nahi: srot ka naam angrezi me, warna dabbe chhapte hain
 source={'वित्त मंत्रालय (PIB)':'Ministry of Finance (PIB)','उपभोक्ता मामले विभाग (PIB)':'Department of Consumer Affairs (PIB)','भारत का राजपत्र':'Gazette of India'}.get(source,source)
 assert source.isascii(),(key,source)
 if len(source)>55: source=source[:52]+'...'
 d.line((80,506,1120,506),fill=t['rule'],width=2)
 credit='Sources: RBI, DoT, MoRTH' if key=='1-january-2027-se-kya-badlega' else 'Source: '+source
 d.text((80,528),credit,font=F(17),fill=MUTED)
 d.text((80,557),'Checked '+p.get('verified',p['date'])+'   |   seedhamatlab.com',font=F(15),fill=MUTED)

 buff=io.BytesIO(); im.quantize(colors=48,dither=Image.Dither.NONE).save(buff,'PNG',optimize=True)
 out[key]=base64.b64encode(buff.getvalue()).decode('ascii')

print('cards',len(out),'png bytes',sum(len(base64.b64decode(x)) for x in out.values()))
(root/'data/post-og.json').write_text(json.dumps(out,separators=(',',':')))
(root/'og-preview.png').write_bytes(base64.b64decode(out['upi-pin-refund']))
(root/'og-preview-alert.png').write_bytes(base64.b64decode(out['online-fraud-kya-kare']))
