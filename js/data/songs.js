/* Chansons. Deux sources seulement, car l'app est publique : des créations originales pour Vocalise
   (paroles et musique) et des airs du domaine public. Ne pas ajouter de tube protégé par le droit d'auteur :
   chacun peut saisir les siens dans l'app (js/data/usersongs.js), ils restent sur son appareil.

   Écrites avec la tonique en 0 (= do central), puis transposées pour la voix.
   Chaque vers (L) : [demi-tons, durée en temps, syllabe]. « ~ » colle la syllabe suivante (même mot).
   [null, durée] : silence. g : groupe dans la liste ; minor : tonalité mineure ;
   meter : temps par mesure (4 par défaut) ; count : temps de décompte avant la première note (4 par défaut),
   choisi pour que décompte + levée fassent des mesures entières. */

export const SONG_GROUPS = [
  ['pop', 'Pop, soul et funk'],
  ['monde', 'Les incontournables'],
  ['base', 'Pour débuter'],
];

/** Notes d'une chanson, silences retirés : {o, b0, b1, syl, li}, en demi-tons et en temps. */
export function notesOf(song) {
  const out = [];
  let beat = 0;
  song.L.forEach((line, li) => line.forEach(([o, d, syl]) => {
    if (o != null) out.push({ o, b0: beat, b1: beat + d, syl, li });
    beat += d;
  }));
  return out;
}

export const SONGS = [
 {id:'nuit',g:'pop',style:'Électro-pop',n:'Allume la nuit',lv:'Facile',bpm:112,info:'Création Vocalise. Un refrain dansant sur cinq notes : laisse-toi porter par le rythme, et lance les « oh » sans forcer.',L:[
  [[0,.5,'Al~'],[2,.5,'lu~'],[4,1,'me'],[4,.5,'la'],[7,1.5,'nuit,'],[7,.5,'fais'],[9,.5,'bril~'],[7,1,'ler'],[4,.5,'la'],[2,1.5,'ville']],
  [[0,.5,'On'],[2,.5,'dan~'],[4,.5,'se~'],[4,.5,'ra'],[2,.5,'sous'],[0,.5,'la'],[2,1,'pluie'],[4,.5,'jus~'],[4,.5,'qu’au'],[2,.5,'ma~'],[0,1.5,'tin'],[null,1]],
  [[7,1,'Oh'],[9,.5,'oh'],[7,1.5,'oh,'],[null,1],[4,.5,'lè~'],[4,.5,'ve'],[2,.5,'les'],[4,1.5,'mains'],[null,1]],
  [[7,1,'Oh'],[9,.5,'oh'],[7,1.5,'oh,'],[null,1],[4,.5,'rien'],[4,.5,'ne'],[2,.5,'nous'],[2,.5,'re~'],[0,2,'tient']]]},
 {id:'haut',g:'pop',style:'Pop',n:'Plus haut',lv:'Moyen',bpm:100,info:'Création Vocalise. Un refrain pour prendre confiance : les sauts vers l’aigu se préparent avec le souffle, pas avec la gorge.',L:[
  [[0,.5,'J’ai'],[0,.5,'trem~'],[4,1,'blé'],[4,.5,'de~'],[5,.5,'vant'],[4,.5,'la'],[2,2.5,'scène,'],[null,2]],
  [[0,.5,'au~'],[0,.5,'jour~'],[4,1,'d’hui'],[5,.5,'je'],[7,.5,'me'],[5,.5,'ré~'],[4,2.5,'veille.'],[null,2]],
  [[7,1,'Plus'],[12,2,'haut,'],[null,1],[11,1,'plus'],[7,2,'fort,'],[null,1]],
  [[5,.5,'ma'],[9,1.5,'voix'],[7,.5,'s’en~'],[5,1,'vole'],[4,.5,'en~'],[2,2,'core.'],[null,2]],
  [[7,1,'Plus'],[12,2,'haut,'],[null,1],[11,1,'plus'],[7,2,'fort,'],[null,1]],
  [[5,.5,'et'],[5,.5,'je'],[9,1,'n’ai'],[7,.5,'plus'],[5,.5,'peur'],[2,.5,'du'],[0,2.5,'bord.']]]},
 {id:'depart',g:'pop',style:'Pop-rock',n:'Nouveau départ',lv:'Moyen',bpm:126,info:'Création Vocalise. Énergie et diction : appuie les consonnes et profite des silences pour reprendre de l’air.',L:[
  [[0,.5,'On'],[0,.5,'re~'],[4,1,'prend'],[4,.5,'tout'],[2,.5,'à'],[0,.5,'zé~'],[2,2.5,'ro,'],[null,2]],
  [[0,.5,'sans'],[0,.5,'va~'],[4,1,'lise'],[4,.5,'et'],[5,.5,'sans'],[4,.5,'re~'],[2,2.5,'grets.'],[null,2]],
  [[7,.5,'C’est'],[7,.5,'main~'],[7,.5,'te~'],[9,1.5,'nant'],[7,.5,'ou'],[4,.5,'ja~'],[5,2,'mais,'],[null,2]],
  [[4,.5,'nou~'],[4,.5,'veau'],[2,.5,'dé~'],[4,1.5,'part,'],[2,1,'ciel'],[0,3,'bleu !']]]},
 {id:'pas',g:'pop',style:'Soul',n:'Un pas après l’autre',lv:'Moyen',bpm:92,minor:true,info:'Création Vocalise. Une mélodie soul en mineur, sur la persévérance. Tu peux glisser un peu d’une note à l’autre : c’est le style.',L:[
  [[0,.5,'Un'],[3,1,'pas'],[5,.5,'a~'],[3,.5,'près'],[0,1.5,'l’autre,'],[0,.5,'je'],[3,.5,'tra~'],[5,.5,'ce'],[3,.5,'ma'],[-2,2,'route.']],
  [[0,.5,'Je'],[3,1.5,'tombe,'],[3,.5,'je'],[5,.5,'me'],[7,.5,'re~'],[7,2,'lève.'],[null,2.5]],
  [[10,1,'Rien'],[7,.5,'ne'],[5,.5,'m’ar~'],[7,2,'rête,'],[10,.5,'per~'],[7,1,'sonne'],[5,.5,'ne'],[3,1.5,'doute,'],[null,.5]],
  [[3,.5,'je'],[5,.5,'vais'],[3,.5,'au'],[0,1,'bout'],[-2,.5,'de'],[-2,1,'mon'],[0,3,'rêve.']]]},
 {id:'reste',g:'pop',style:'Ballade',n:'Reste encore un peu',lv:'Facile',bpm:72,minor:true,info:'Création Vocalise. Une ballade lente en mineur : soigne les fins de phrase et laisse vibrer les notes longues.',L:[
  [[7,1,'Res~'],[5,.5,'te en~'],[3,1.5,'core'],[2,.5,'un'],[3,2.5,'peu,'],[null,2]],
  [[3,.5,'la'],[5,1.5,'nuit'],[3,.5,'tombe'],[2,.5,'en'],[0,1,'si~'],[-2,2,'lence.'],[null,2]],
  [[8,1,'Garde'],[7,.5,'un'],[5,1.5,'peu'],[3,.5,'de'],[5,2.5,'feu'],[null,2]],
  [[5,.5,'pour'],[3,.5,'le'],[2,1,'jour'],[-1,1,'qui'],[2,1,'com~'],[0,3,'mence.']]]},
 {id:'groove',g:'pop',style:'Funk',n:'Ça groove',lv:'Difficile',bpm:104,minor:true,info:'Création Vocalise. Phrases courtes et syncopées, avec des sauts : vise le rythme d’abord, la justesse suivra.',L:[
  [[0,.5,'Ça'],[3,1,'groove,'],[null,.5],[0,.5,'ça'],[5,1,'groove,'],[null,.5],[7,.5,'dans'],[5,.5,'ma'],[3,.5,'tête'],[5,.5,'et'],[3,.5,'dans'],[0,.5,'mes'],[-2,1,'pieds.']],
  [[0,.5,'La'],[3,.5,'bas~'],[3,.5,'se'],[5,1.5,'claque,'],[null,1],[7,.5,'je'],[7,.5,'n’peux'],[5,.5,'plus'],[3,.5,'m’ar~'],[5,.5,'rê~'],[3,1.5,'ter.']],
  [[10,.5,'Hé'],[12,1,'hé,'],[null,.5],[10,.5,'monte'],[7,.5,'le'],[10,1,'son,'],[10,.5,'hé'],[12,1,'hé,'],[null,.5],[10,.5,'lâche'],[7,.5,'la'],[5,.5,'pres~'],[7,.5,'sion.']],
  [[0,.5,'Ça'],[3,1,'groove,'],[null,.5],[0,.5,'ça'],[5,1,'groove,'],[null,.5],[7,1,'et'],[5,.5,'c’est'],[3,.5,'si'],[0,2,'bon !']]]},
 {id:'grace',g:'monde',style:'Gospel',n:'Amazing Grace',lv:'Moyen',bpm:88,meter:3,count:5,info:'Hymne de 1779, l’un des airs les plus repris au monde. Longues phrases : prends une grande inspiration avant chaque vers.',L:[
  [[-5,1,'A~'],[0,2,'ma~'],[4,.5,'zi~'],[0,.5,'ng'],[4,2,'grace,'],[2,1,'how'],[0,2,'sweet'],[-3,1,'the'],[-5,2,'sound']],
  [[-5,1,'that'],[0,2,'saved'],[4,1,'a'],[4,2,'wretch'],[2,1,'like'],[7,4,'me.'],[null,1]],
  [[4,1,'I'],[7,2,'once'],[4,.5,'wa~'],[0,.5,'s'],[4,2,'lost,'],[2,1,'but'],[0,2,'now'],[-3,1,'am'],[-5,2,'found,']],
  [[-5,1,'was'],[0,2,'blind,'],[4,.5,'bu~'],[0,.5,'t'],[4,2,'now'],[2,1,'I'],[0,3,'see.']]]},
 {id:'saints',g:'monde',style:'Gospel jazz',n:'Oh When the Saints',lv:'Facile',bpm:150,count:5,info:'Le grand air de La Nouvelle-Orléans. Joyeux et simple : parfait pour se lancer avec le sourire.',L:[
  [[0,1,'Oh'],[4,1,'when'],[5,1,'the'],[7,4,'saints'],[null,1],[0,1,'go'],[4,1,'mar~'],[5,1,'ching'],[7,4,'in,'],[null,1]],
  [[0,1,'oh'],[4,1,'when'],[5,1,'the'],[7,2,'saints'],[4,2,'go'],[0,2,'mar~'],[4,2,'ching'],[2,4,'in,'],[null,1]],
  [[4,1,'Lord'],[4,1,'I'],[2,1,'want'],[0,2,'to'],[0,2,'be'],[4,2,'in'],[7,1,'that'],[7,1,'num~'],[5,4,'ber,'],[null,1]],
  [[4,1,'oh'],[4,1,'when'],[5,1,'the'],[7,2,'saints'],[4,2,'go'],[0,2,'mar~'],[2,2,'ching'],[0,4,'in.']]]},
 {id:'sunrise',g:'monde',style:'Folk-blues',n:'House of the Rising Sun',lv:'Difficile',bpm:120,minor:true,meter:3,count:5,info:'Ballade folk américaine traditionnelle, devenue un classique du rock. Version simplifiée, avec une vraie montée d’une octave.',L:[
  [[0,1,'There'],[0,2,'is'],[2,1,'a'],[3,2,'house'],[7,1,'in'],[5,2,'New'],[0,1,'Or~'],[0,4,'leans'],[null,1]],
  [[12,1,'they'],[12,2,'call'],[12,1,'the'],[10,2,'Ri~'],[7,1,'sing'],[7,4,'Sun,'],[null,1]],
  [[12,1,'it’s'],[12,2,'been'],[12,1,'the'],[10,1,'ru~'],[7,1,'in'],[5,1,'of'],[3,1,'ma~'],[0,1,'ny'],[0,1,'poor'],[0,4,'boys,'],[null,1]],
  [[0,1,'and'],[0,2,'God,'],[0,1,'I'],[-1,2,'know'],[-1,1,'I’m'],[0,3,'one.']]]},
 {id:'scarborough',g:'monde',style:'Folk',n:'Scarborough Fair',lv:'Moyen',bpm:112,minor:true,meter:3,count:6,info:'Ballade anglaise traditionnelle, à la couleur médiévale. Garde un son doux et lié, comme si tu racontais une histoire.',L:[
  [[0,2,'Are'],[0,1,'you'],[7,1,'go~'],[7,1,'ing'],[7,1,'to'],[2,1.5,'Scar~'],[3,.5,'bo~'],[2,1,'rough'],[0,3,'Fair?'],[null,1]],
  [[7,1,'Pars~'],[10,1,'ley,'],[12,2,'sage,'],[10,1,'rose~'],[7,1,'ma~'],[9,1,'ry'],[5,1,'and'],[7,4,'thyme,'],[null,1]],
  [[12,1,'re~'],[12,2,'mem~'],[12,1,'ber'],[10,2,'me'],[7,1,'to'],[7,1,'one'],[5,1,'who'],[3,1,'lives'],[2,3,'there,']],
  [[0,1,'she'],[7,1.5,'once'],[5,.5,'was'],[3,1,'a'],[2,1,'true'],[0,1,'love'],[-2,3,'of'],[0,3,'mine.']]]},
 {id:'aura',g:'monde',style:'Ballade',n:'Aura Lee',lv:'Moyen',bpm:88,info:'Romance américaine de 1861. Tu reconnaîtras sûrement cette mélodie : Elvis Presley l’a reprise avec d’autres paroles.',L:[
  [[-5,1,'As'],[0,1,'the'],[-1,1,'black~'],[0,1,'bird'],[2,1,'in'],[-3,1,'the'],[2,2,'spring,'],[0,1,'’neath'],[-1,1,'the'],[-3,1,'wil~'],[-1,1,'low'],[0,3,'tree,'],[null,1]],
  [[-5,1,'sat'],[0,1,'and'],[-1,1,'piped,'],[0,1,'I'],[2,1,'heard'],[-3,1,'him'],[2,2,'sing,'],[0,1,'sing'],[-1,1,'of'],[-3,1,'Au~'],[-1,1,'ra'],[0,4,'Lee.']]]},
 {id:'auld',g:'monde',style:'Folk',n:'Auld Lang Syne',lv:'Moyen',bpm:104,count:7,info:'L’air écossais du Nouvel An, connu en français comme « Ce n’est qu’un au revoir ». À chanter ensemble, à pleine voix.',L:[
  [[-5,1,'Should'],[0,1.5,'auld'],[0,.5,'ac~'],[0,1,'quain~'],[4,1,'tance'],[2,1.5,'be'],[0,.5,'for~'],[2,1,'got'],[4,1,'and']],
  [[0,1.5,'ne~'],[0,.5,'ver'],[4,1,'brought'],[7,1,'to'],[9,3,'mind?']],
  [[9,1,'Should'],[7,1.5,'auld'],[4,.5,'ac~'],[4,1,'quain~'],[0,1,'tance'],[2,1.5,'be'],[0,.5,'for~'],[2,1,'got'],[4,1,'and']],
  [[0,1.5,'days'],[-3,.5,'of'],[-3,1,'auld'],[-5,1,'lang'],[0,3,'syne?']]]},
 {id:'jingle',g:'monde',style:'Fête',n:'Jingle Bells (refrain)',lv:'Facile',bpm:160,info:'Refrain de 1857. Peu de notes, beaucoup d’entrain : articule bien pour tenir le tempo.',L:[
  [[4,1,'Jin~'],[4,1,'gle'],[4,2,'bells,'],[4,1,'jin~'],[4,1,'gle'],[4,2,'bells,'],[4,1,'jin~'],[7,1,'gle'],[0,1.5,'all'],[2,.5,'the'],[4,3,'way,'],[null,1]],
  [[5,1,'oh'],[5,1,'what'],[5,1.5,'fun'],[5,.5,'it'],[5,1,'is'],[4,1,'to'],[4,1,'ride'],[4,.5,'in'],[4,.5,'a'],[4,1,'one-~'],[2,1,'horse'],[2,1,'o~'],[4,1,'pen'],[2,2,'sleigh,'],[7,2,'hey!']],
  [[4,1,'Jin~'],[4,1,'gle'],[4,2,'bells,'],[4,1,'jin~'],[4,1,'gle'],[4,2,'bells,'],[4,1,'jin~'],[7,1,'gle'],[0,1.5,'all'],[2,.5,'the'],[4,3,'way,'],[null,1]],
  [[5,1,'oh'],[5,1,'what'],[5,1.5,'fun'],[5,.5,'it'],[5,1,'is'],[4,1,'to'],[4,1,'ride'],[4,.5,'in'],[4,.5,'a'],[7,1,'one-~'],[7,1,'horse'],[5,1,'o~'],[2,1,'pen'],[0,4,'sleigh!']]]},
 {id:'birthday',g:'monde',style:'Fête',n:'Happy Birthday',lv:'Facile',bpm:104,meter:3,count:5,info:'La chanson que tout le monde doit chanter un jour ! Le saut d’octave du troisième vers est le moment à préparer.',L:[
  [[-5,.75,'Hap~'],[-5,.25,'py'],[-3,1,'birth~'],[-5,1,'day'],[0,1,'to'],[-1,2,'you,']],
  [[-5,.75,'hap~'],[-5,.25,'py'],[-3,1,'birth~'],[-5,1,'day'],[2,1,'to'],[0,2,'you,']],
  [[-5,.75,'hap~'],[-5,.25,'py'],[7,1,'birth~'],[4,1,'day,'],[0,1,'dear'],[-1,1,'sing~'],[-3,1,'er,']],
  [[5,.75,'hap~'],[5,.25,'py'],[4,1,'birth~'],[0,1,'day'],[2,1,'to'],[0,3,'you!']]]},
 {id:'lune',g:'base',style:'Comptine',n:'Au clair de la lune',lv:'Facile',bpm:92,info:'Chanson traditionnelle du XVIIIᵉ siècle. Petits intervalles : idéale pour débuter.',L:[
  [[0,1,'Au'],[0,1,'clair'],[0,1,'de'],[2,1,'la'],[4,2,'lu~'],[2,2,'ne,']],
  [[0,1,'mon'],[4,1,'a~'],[2,1,'mi'],[2,1,'Pier~'],[0,4,'rot,']],
  [[0,1,'Prê~'],[0,1,'te-~'],[0,1,'moi'],[2,1,'ta'],[4,2,'plu~'],[2,2,'me']],
  [[0,1,'pour'],[4,1,'é~'],[2,1,'crire'],[2,1,'un'],[0,4,'mot.']],
  [[2,1,'Ma'],[2,1,'chan~'],[2,1,'del~'],[2,1,'l’est'],[-3,2,'mor~'],[-3,2,'te,']],
  [[2,1,'je'],[0,1,'n’ai'],[-1,1,'plus'],[-3,1,'de'],[-5,4,'feu.']],
  [[0,1,'Ou~'],[0,1,'vre-~'],[0,1,'moi'],[2,1,'ta'],[4,2,'por~'],[2,2,'te']],
  [[0,1,'pour'],[4,1,'l’a~'],[2,1,'mour'],[2,1,'de'],[0,4,'Dieu.']]]},
 {id:'jacques',g:'base',style:'Comptine',n:'Frère Jacques',lv:'Facile',bpm:104,info:'Comptine traditionnelle. Attention au « ding, daing, dong » qui descend d’une quarte puis remonte.',L:[
  [[0,1,'Frè~'],[2,1,'re'],[4,1,'Jac~'],[0,1,'ques,'],[0,1,'frè~'],[2,1,'re'],[4,1,'Jac~'],[0,1,'ques,']],
  [[4,1,'dor~'],[5,1,'mez-~'],[7,2,'vous ?'],[4,1,'dor~'],[5,1,'mez-~'],[7,2,'vous ?']],
  [[7,.5,'Son~'],[9,.5,'nez'],[7,.5,'les'],[5,.5,'ma~'],[4,1,'ti~'],[0,1,'nes,'],[7,.5,'son~'],[9,.5,'nez'],[7,.5,'les'],[5,.5,'ma~'],[4,1,'ti~'],[0,1,'nes,']],
  [[0,1,'ding,'],[-5,1,'daing,'],[0,2,'dong !'],[0,1,'ding,'],[-5,1,'daing,'],[0,2,'dong !']]]},
 {id:'maman',g:'base',style:'Air ancien',n:'Ah ! vous dirai-je, maman',lv:'Facile',bpm:96,info:'Air populaire du XVIIIᵉ siècle, celui des variations de Mozart. Le saut de quinte du début est un excellent exercice de justesse.',L:[
  [[0,1,'Ah !'],[0,1,'vous'],[7,1,'di~'],[7,1,'rai-~'],[9,1,'je,'],[9,1,'ma~'],[7,2,'man,']],
  [[5,1,'ce'],[5,1,'qui'],[4,1,'cau~'],[4,1,'se'],[2,1,'mon'],[2,1,'tour~'],[0,2,'ment ?']],
  [[7,1,'Pa~'],[7,1,'pa'],[5,1,'veut'],[5,1,'que'],[4,1,'je'],[4,1,'rai~'],[2,2,'sonne']],
  [[7,1,'comm’'],[7,1,'u~'],[5,1,'ne'],[5,1,'gran~'],[4,1,'de'],[4,1,'per~'],[2,2,'sonne.']],
  [[0,1,'Moi,'],[0,1,'je'],[7,1,'dis'],[7,1,'que'],[9,1,'les'],[9,1,'bon~'],[7,2,'bons']],
  [[5,1,'va~'],[5,1,'lent'],[4,1,'mieux'],[4,1,'que'],[2,1,'la'],[2,1,'rai~'],[0,2,'son.']]]},
 {id:'alouette',g:'base',style:'Folk',n:'Alouette (refrain)',lv:'Moyen',bpm:100,info:'Chanson traditionnelle. Rythme vif et petites notes rapides : garde chaque syllabe bien nette.',L:[
  [[0,.75,'A~'],[2,.25,'lou~'],[4,1,'et~'],[4,1,'te,']],
  [[2,.5,'gen~'],[0,.5,'til~'],[2,.5,'l’a~'],[4,.5,'lou~'],[0,1,'et~'],[-5,1,'te,']],
  [[0,.75,'A~'],[2,.25,'lou~'],[4,1,'et~'],[4,1,'te,']],
  [[2,.5,'je'],[0,.5,'te'],[2,.5,'plu~'],[4,.5,'me~'],[0,2,'rai.']]]},
 {id:'joie',g:'base',style:'Classique',n:'Hymne à la joie',lv:'Moyen',bpm:100,info:'Mélodie de Beethoven (1824), chantée sur « la ». Longues phrases liées : parfait pour le souffle et le legato.',L:[
  [[4,1,'la'],[4,1,'la'],[5,1,'la'],[7,1,'la'],[7,1,'la'],[5,1,'la'],[4,1,'la'],[2,1,'la']],
  [[0,1,'la'],[0,1,'la'],[2,1,'la'],[4,1,'la'],[4,1.5,'la'],[2,.5,'la'],[2,2,'la']],
  [[4,1,'la'],[4,1,'la'],[5,1,'la'],[7,1,'la'],[7,1,'la'],[5,1,'la'],[4,1,'la'],[2,1,'la']],
  [[0,1,'la'],[0,1,'la'],[2,1,'la'],[4,1,'la'],[2,1.5,'la'],[0,.5,'la'],[0,2,'la']]]}
];
