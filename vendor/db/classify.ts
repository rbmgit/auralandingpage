export const titles=['Cup & Minuman','Wadah Makanan','Plastik Kemasan','Kertas & Kraft','Bakery & Pastry','Alat Makan & Tisu','Perlengkapan Packing','Rumah Tangga','Pesta & Hadiah','Bahan Makanan & Minuman','Produk Lainnya']
export const keys=['cup-minuman','wadah-makanan','plastik-kemasan','kertas-kraft','bakery-pastry','alat-makan-tisu','packing','rumah-tangga','pesta-hadiah','bahan-makanan','lainnya']
const rules:[RegExp,number,string][]=[
 [/^(VICTORY THINWALL|THINWAL )/,1,'Thinwall'],[/^ALUMUINUM TRAY/,1,'Tray aluminium'],[/^BOX PIZZA|^CONTONG/,1,'Kotak & mangkuk'],
 [/^PAPAER BAG/,3,'Paper bag'],[/^CRAPE PAPER/,3,'Kertas bungkus'],[/^(POLIMER PLASTIK|POLINET)/,6,'Pembungkus & pengikat'],
 [/^(BOX EID|STIK BALON|ANGPAU|UNDANGAN|TOPI ULTAH|BANDO|KARTU UCAPAN|TULISAN PARSEL|TOPENG|PIN DIRGA)/,8,'Dekorasi & hadiah'],
 [/^(BATH |SOKLIN|SUPER SOL|CUTTON|TEMPAT SAMPAH)/,7,'Kebersihan'],[/^(CENTONG|SCRUNCHIE|PARUTAN|BASKOM|KEROKAN|MASKER|ALAT CUKUR|IKAT RAMBUT|SARUNG TANGAN|HANSAPLAST|SERUTAN|PENITI|GAS ELPIJI)/,7,'Kebutuhan rumah'],
 [/^SERBET/,5,'Alat makan'],[/^(PRIMA BOTOL|CLEO |ISOPLUS)/,9,'Minuman'],[/^(RED BELL|DIP GLAZE|PERISA|SPRINGEL|PROCHIZ|BIJI SELASIH)/,9,'Bahan kue'],
 [/^(TELOR|KARA |MIE |SOUN|SAGU |MINYAK SUNCO)/,9,'Bumbu & bahan dapur'],[/^(OREO|BRAVO |BLASTER)/,9,'Camilan & es krim'],[/^(STAPLER|BOLPEN|CUTTER)/,10,'Alat tulis'],
 [/^CETAKAN (NASI|TUMPENG)/,7,'Cetakan nasi'],[/^CETAKAN|^LOYANG/,4,'Cetakan & loyang'],
 [/^(CUP ALUM|ALUM[IU]NIUM)/,1,'Tray aluminium'],
 [/^TUTUP (CUP|GELAS|AGER)|^LID CUP/,0,'Tutup cup'],[/^TUTUP (PAPER|BOWL)/,1,'Tutup wadah'],
 [/^CUP (AGER|AGAR)/,0,'Cup agar'],[/^CUP PUD/,0,'Cup puding'],[/^CUP .*SAUS|^CUP (BUAH|ICE|OTIPACK)/,1,'Cup makanan & saus'],
 [/^PAPER CUP/,0,'Paper cup'],[/^CUP .*\bPET\b|^CUP PET/,0,'Cup PET'],[/^CUP .*\bPP\b|^CUP PP/,0,'Cup PP'],
 [/^(CUP|GELAS)\b/,0,'Gelas & cup'],[/^SEDOTAN/,0,'Sedotan'],[/^BOTOL (SP|CABE)/,7,'Botol serbaguna'],[/^BOTOL/,0,'Botol minuman'],
 [/^THIN\s*WALL/,1,'Thinwall'],[/^PAPER (THIN|BOWL)|^LUNCH/,1,'Paper bowl & lunch box'],
 [/^(DUS|MIKA|BOX) .*(KUE|BROWN|BOLU|CAKE|DONUT|KUKER|ROTI)/,4,'Kemasan kue'],
 [/^MIKA/,1,'Mika'],[/^ST[YE]R/,1,'Wadah busa'],[/^(BENTO|MANGKOK|SUDI|BESEK|TEPAK|BOX MAKAN|FOOD|RICE BOWL)/,1,'Kotak & mangkuk'],[/^TOPLES/,1,'Toples'],
 [/^KERTAS (KADO|HAND|BUKET)|^PLASTIK ULTAH|^TAS (ULTAH|PITA)/,8,'Bungkus hadiah'],
 [/^KERTAS (BAK|ROTI|CUP)|^BEST FRESH|^DOYL|^BAKING PAPER/,4,'Alas & kertas kue'],
 [/^PAPER BAG/,3,'Paper bag'],[/^TOK\b/,3,'Kotak TOK'],[/^(DUS|KARDUS)/,3,'Dus kemasan'],[/^KERTAS/,3,'Kertas bungkus'],
 [/^KANTONG SAMPAH/,7,'Kantong sampah'],[/^(HD|HDPE|KANTONG|KRESEK)\b/,2,'Kantong plastik'],[/^PPB?\b/,2,'Plastik PP & PPB'],[/^PE\b/,2,'Plastik PE'],[/^OPP\b/,2,'Plastik OPP'],[/^C-TIK|^STANDING|POUCH|ZIPLOCK/,2,'Klip & pouch'],[/^(PLASTIK|BEST CLING|WRAP|CLING)/,2,'Plastik & wrap'],[/^TAS /,2,'Tas belanja'],
 [/^TIS+U/,5,'Tisu'],[/^(SENDOK|GARPU|PIRING|TUSUK|SUMPIT|PISAU PLASTIK|STIK ES)/,5,'Alat makan'],
 [/^(LAKBAN|[IS]*OLASI|ISOLASI|SOLASI|LEM |DOUBLE|SELOTIP)/,6,'Perekat'],[/^(LABEL|STIC?KER)/,6,'Stiker & label'],[/^(KARET|TALI|BUB|KLEM|KAWAT|RAFIA)/,6,'Pembungkus & pengikat'],
 [/^BALON/,8,'Balon'],[/^(LILIN|HBD|BENDERA|RUMBAI|BONEKA|TIRAI|PITA|BUNGA|AMPLOP|TOPPER|TPR)/,8,'Dekorasi & hadiah'],
 [/^(CAKE|TATAKAN|SPUIT|PIPING|PISAU KUE)/,4,'Perlengkapan kue'],
 [/^(NUTRI|AG[EA]R|DJELLY|JELLY|PUDING)/,9,'Agar & jeli'],
 [/^(TEH |KOPI|KAPAL|LE MIN|VIT\b|AQUA|AQUVIVA|MILKU|SUSU|AIR |THE PUCUK|SIRUP|MARJAN)/,9,'Minuman'],
 [/^(AICE|PERMEN|DEKA|SNACK|BISKUIT)/,9,'Camilan & es krim'],
 [/^(GULA|PEWARNA|TEPUNG|COKLAT|CHOCO|SPRINGK|RAGI|ELMER|SODA|VANILI|PEMANIS|BAKING|SP |MARGAR|MENTEGA|MESES|FIBER|SANTAN)/,9,'Bahan kue'],
 [/^(MINYAK GORENG|BUM|SAUS|MASAKO|ROYCO|KECAP|KEMIRI|BAWANG|KACANG|DESAKU|GARAM|LADA|SASA |KETUMBAR)/,9,'Bumbu & bahan dapur'],
 [/^(SAPU|KAIN|SABUN|SABUT|BUSA|MAMA |WIPOL|DAIA|SPONS|PEWANGI|NIPIS|SUNLIGHT|SIKAT|RINSO|SO KLIN)/,7,'Kebersihan'],
 [/^(WAKUL|ELIANWARE|KUAS|SANGKU|RANTANG|EMBER|KERANJANG|JEPIT|PISAU|SENDAL|JAS |HERS|SALONPAS|BEDAK|DOMPET|BATU BATER|PAKU)/,7,'Kebutuhan rumah'],
 [/^(SPIDOL|BUKU|MAP |ORIGAMI|KWITANSI|PULPEN|SAMPUL|PENSIL|PENGHAPUS|NOTA |ISI STAP|PENGGARIS)/,10,'Alat tulis']
]
export const normalize=(s:string)=>s.toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/[^a-z0-9.]+/g,'')
export function classify(raw:string){
 const n=raw.trim().replace(/\s+/g,' ').toUpperCase()
 const [,i,sub]=rules.find(([r])=>r.test(n))||[null,10,'Lainnya']
 const brand=n.match(/\b(STARINDO|STARGLASS|CHERIA|TULIP|SPECTA|HANICA|OTIPACK|HOK|SURYA PLASTIK|FRESH ?WARE|KLIR|ELIANWARE|KHARISMA|KENKO|NESTO|BEST FRESH|NUTRIJELL|MASAKO|ROYCO|AICE|SNOWMAN|SANIA|LIFEBUOY|DAIA|LE MINERALE|AQUVIVA|PRIMADONA|OHLALA|JAGO SUPER|SUKAWA|LUX|SSY|JEMPOL|KIKY|SIDU)\b/)?.[0]||''
 const size=n.match(/(?:\d+(?:[.,]\d+)?\s*[-\/]\s*)?\d+(?:[.,]\d+)?\s*(?:ML|OZ|LITER|CM|MM|KG|GRAM|GR)\b|\d+(?:[.,]\d+)?(?:\s*X\s*\d+(?:[.,]\d+)?){1,2}/)?.[0].replace(/\s/g,'').replace(/(\d)([A-WYZ])/,'$1 $2')||''
 const material=n.match(/\b(PP|PET|PE|OPP|HDPE|KRAFT|KERTAS|ALUM[IU]NIUM|SPUNBOND|KAYU|BAMBU)\b/)?.[0]||''
 return {cat:keys[i],sub,brand,size,material,review:sub==='Lainnya'?1:0}
}
export function display(s:string){return s.trim().replace(/\s+/g,' ').replace(/[A-Z]{3,}/g,w=>/^(PET|OPP|HDPE|PPB|SSY|HBD|DMS|HBT|KCS|HOK|TOK|ECE|IKT|LSN)$/.test(w)?w:w[0]+w.slice(1).toLowerCase()).replace(/\b(ML|OZ|CM|MM|KG|GR|Pcs)\b/g,w=>w.toLowerCase())}
