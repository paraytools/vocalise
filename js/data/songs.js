/* Chansons du domaine public, écrites en Do (0 = do central).
   Chaque vers : [demi-tons, durée en temps, syllabe]. « ~ » colle la syllabe suivante (même mot). */

export const SONGS = [
 {id:'lune',n:'Au clair de la lune',lv:'Facile',bpm:92,info:'Chanson traditionnelle du XVIIIᵉ siècle. Petits intervalles : idéale pour débuter.',L:[
  [[0,1,'Au'],[0,1,'clair'],[0,1,'de'],[2,1,'la'],[4,2,'lu~'],[2,2,'ne,']],
  [[0,1,'mon'],[4,1,'a~'],[2,1,'mi'],[2,1,'Pier~'],[0,4,'rot,']],
  [[0,1,'Prê~'],[0,1,'te-~'],[0,1,'moi'],[2,1,'ta'],[4,2,'plu~'],[2,2,'me']],
  [[0,1,'pour'],[4,1,'é~'],[2,1,'crire'],[2,1,'un'],[0,4,'mot.']],
  [[2,1,'Ma'],[2,1,'chan~'],[2,1,'del~'],[2,1,'l’est'],[-3,2,'mor~'],[-3,2,'te,']],
  [[2,1,'je'],[0,1,'n’ai'],[-1,1,'plus'],[-3,1,'de'],[-5,4,'feu.']],
  [[0,1,'Ou~'],[0,1,'vre-~'],[0,1,'moi'],[2,1,'ta'],[4,2,'por~'],[2,2,'te']],
  [[0,1,'pour'],[4,1,'l’a~'],[2,1,'mour'],[2,1,'de'],[0,4,'Dieu.']]]},
 {id:'jacques',n:'Frère Jacques',lv:'Facile',bpm:104,info:'Comptine traditionnelle. Attention au « ding, daing, dong » qui descend d’une quarte puis remonte.',L:[
  [[0,1,'Frè~'],[2,1,'re'],[4,1,'Jac~'],[0,1,'ques,'],[0,1,'frè~'],[2,1,'re'],[4,1,'Jac~'],[0,1,'ques,']],
  [[4,1,'dor~'],[5,1,'mez-~'],[7,2,'vous ?'],[4,1,'dor~'],[5,1,'mez-~'],[7,2,'vous ?']],
  [[7,.5,'Son~'],[9,.5,'nez'],[7,.5,'les'],[5,.5,'ma~'],[4,1,'ti~'],[0,1,'nes,'],[7,.5,'son~'],[9,.5,'nez'],[7,.5,'les'],[5,.5,'ma~'],[4,1,'ti~'],[0,1,'nes,']],
  [[0,1,'ding,'],[-5,1,'daing,'],[0,2,'dong !'],[0,1,'ding,'],[-5,1,'daing,'],[0,2,'dong !']]]},
 {id:'maman',n:'Ah ! vous dirai-je, maman',lv:'Facile',bpm:96,info:'Air populaire du XVIIIᵉ siècle, celui des variations de Mozart. Le saut de quinte du début est un excellent exercice de justesse.',L:[
  [[0,1,'Ah !'],[0,1,'vous'],[7,1,'di~'],[7,1,'rai-~'],[9,1,'je,'],[9,1,'ma~'],[7,2,'man,']],
  [[5,1,'ce'],[5,1,'qui'],[4,1,'cau~'],[4,1,'se'],[2,1,'mon'],[2,1,'tour~'],[0,2,'ment ?']],
  [[7,1,'Pa~'],[7,1,'pa'],[5,1,'veut'],[5,1,'que'],[4,1,'je'],[4,1,'rai~'],[2,2,'sonne']],
  [[7,1,'comm’'],[7,1,'u~'],[5,1,'ne'],[5,1,'gran~'],[4,1,'de'],[4,1,'per~'],[2,2,'sonne.']],
  [[0,1,'Moi,'],[0,1,'je'],[7,1,'dis'],[7,1,'que'],[9,1,'les'],[9,1,'bon~'],[7,2,'bons']],
  [[5,1,'va~'],[5,1,'lent'],[4,1,'mieux'],[4,1,'que'],[2,1,'la'],[2,1,'rai~'],[0,2,'son.']]]},
 {id:'alouette',n:'Alouette (refrain)',lv:'Moyen',bpm:100,info:'Chanson traditionnelle. Rythme vif et petites notes rapides : garde chaque syllabe bien nette.',L:[
  [[0,.75,'A~'],[2,.25,'lou~'],[4,1,'et~'],[4,1,'te,']],
  [[2,.5,'gen~'],[0,.5,'til~'],[2,.5,'l’a~'],[4,.5,'lou~'],[0,1,'et~'],[-5,1,'te,']],
  [[0,.75,'A~'],[2,.25,'lou~'],[4,1,'et~'],[4,1,'te,']],
  [[2,.5,'je'],[0,.5,'te'],[2,.5,'plu~'],[4,.5,'me~'],[0,2,'rai.']]]},
 {id:'joie',n:'Hymne à la joie',lv:'Moyen',bpm:100,info:'Mélodie de Beethoven (1824), chantée sur « la ». Longues phrases liées : parfait pour le souffle et le legato.',L:[
  [[4,1,'la'],[4,1,'la'],[5,1,'la'],[7,1,'la'],[7,1,'la'],[5,1,'la'],[4,1,'la'],[2,1,'la']],
  [[0,1,'la'],[0,1,'la'],[2,1,'la'],[4,1,'la'],[4,1.5,'la'],[2,.5,'la'],[2,2,'la']],
  [[4,1,'la'],[4,1,'la'],[5,1,'la'],[7,1,'la'],[7,1,'la'],[5,1,'la'],[4,1,'la'],[2,1,'la']],
  [[0,1,'la'],[0,1,'la'],[2,1,'la'],[4,1,'la'],[2,1.5,'la'],[0,.5,'la'],[0,2,'la']]]}
];
