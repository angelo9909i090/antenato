// Salva dati.txt quando il proprietario apre la richiesta "Aggiorna il sito".
// Tutto quello che arriva dalla richiesta e' solo testo: non viene mai eseguito.
import {readFileSync,writeFileSync,appendFileSync} from "node:fs";
import {createHash} from "node:crypto";
const FILE=process.env.FILE||"dati.txt",body=(process.env.TESTO||"").replace(/\r\n?/g,"\n");
const esito=(ok,cambiato,msg)=>{const o=process.env.GITHUB_OUTPUT;if(o)appendFileSync(o,`ok=${ok}\ncambiato=${cambiato}\n`);writeFileSync(process.env.RISPOSTA||"risposta.txt",msg+"\n");console.log(msg);process.exit(0)};
const no=m=>esito(false,false,"Non ho cambiato niente: "+m+"\n\nTorna alla pagina di gestione, ricaricala e riprova.");
const v=/^Versione: ([0-9a-f]{12})$/m.exec(body),t=/^```\n([\s\S]*?)\n```\s*$/m.exec(body);
if(!v||!t)no("il testo della richiesta non è completo.");
const nuovo=t[1].replace(/\n+$/,"")+"\n",ora=readFileSync(FILE),vecchio=ora.toString("utf8").replace(/^\ufeff/,"").replace(/\r\n?/g,"\n");
if(vecchio.replace(/\n+$/,"")+"\n"===nuovo)esito(true,false,"Il sito ha già questi dati: non c'era niente da cambiare.");
if(createHash("sha256").update(ora).digest("hex").slice(0,12)!==v[1])no("nel frattempo i dati del sito sono cambiati, e salvare adesso cancellerebbe quelle modifiche.");
if(nuovo.length>60000)no("il testo è troppo lungo.");
if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(nuovo))no("ci sono caratteri non validi.");
// controlli: struttura intatta, orari e prezzi scritti bene
const righe=x=>x.split("\n").map(l=>l.trim()).filter(l=>l&&!/^[#=\-\[]/.test(l)),err=[],m={};let piatti=0;
const ora24=x=>/^([01]?\d|2[0-3])[:.,][0-5]\d$/.test(x),min=x=>{const[a,b]=x.split(/[:.,]/);return a*60+ +b};
for(const l of righe(nuovo)){const c=l.indexOf(":");if(c<1){err.push("mancano i due punti: "+l);continue}
const k=l.slice(0,c).trim(),w=l.slice(c+1).trim(),q=k.toLowerCase();
if(/^\d/.test(k)||/^(avviso|non disponibil|nuovo piatto|ingredienti di|chiusi nei|aperti anche|bozza)/.test(q))continue;
if(q==="telefono"){m.tel=1;if(!/^[\d +]{6,18}$/.test(w))err.push("telefono non valido: "+l)}
else if(q==="apertura"||q==="chiusura"){m[q]=w;if(!ora24(w))err.push("orario non valido: "+l)}
else if(/^orario del /.test(q)){const p=/^(\S+)\s*[-–]\s*(\S+)$/.exec(w);if(!p||!ora24(p[1])||!ora24(p[2])||min(p[1])>=min(p[2]))err.push("orario non valido: "+l)}
else{piatti++;if(!/^(no|\d{1,3}([.,]\d{1,2})?)$/i.test(w))err.push("prezzo non valido: "+l)}}
if(!m.tel||!m.apertura||!m.chiusura)err.push("mancano telefono o orari");
else if(!err.length&&min(m.apertura)>=min(m.chiusura))err.push("la chiusura deve essere dopo l'apertura");
if(piatti<20)err.push("mancano troppi piatti: sembra un testo incompleto");
if(err.length)no(err.slice(0,6).map(e=>e.replace(/[`@]/g,"")).join("; ")+".");
writeFileSync(FILE,nuovo);
esito(true,true,"Fatto: ho salvato le modifiche. Il sito si aggiorna in un paio di minuti.");
