// Original, deliberately constrained introductory curriculum.
// All generated forms use explicitly supported human subject concords and verb stems.
export const CURRICULUM = '2026.12.1';
export const people = [
  {id:'i',prefix:'ndi',pronoun:'I',object:'me',be:'am',present:'ndiri'},
  {id:'you',prefix:'u',pronoun:'you',object:'you',be:'are',present:'uri'},
  {id:'he',prefix:'a',pronoun:'he/she',object:'him/her',be:'is',present:'ari'},
  {id:'we',prefix:'ti',pronoun:'we',object:'us',be:'are',present:'tiri'},
  {id:'youpl',prefix:'mu',pronoun:'you (plural)',object:'you (plural)',be:'are',present:'muri'},
  {id:'they',prefix:'va',pronoun:'they',object:'them',be:'are',present:'vari'},
];
export const verbs = [
  {id:'shanda',root:'shand',inf:'kushanda',en:'work',third:'works',ing:'working',past:'worked'},
  {id:'taura',root:'taur',inf:'kutaura',en:'speak',third:'speaks',ing:'speaking',past:'spoke',alt:'talk',altThird:'talks',altIng:'talking'},
  {id:'famba',root:'famb',inf:'kufamba',en:'walk',third:'walks',ing:'walking',past:'walked'},
  {id:'bika',root:'bik',inf:'kubika',en:'cook',third:'cooks',ing:'cooking',past:'cooked'},
  {id:'verenga',root:'vereng',inf:'kuverenga',en:'read',third:'reads',ing:'reading',past:'read'},
  {id:'nyora',root:'nyor',inf:'kunyora',en:'write',third:'writes',ing:'writing',past:'wrote'},
  {id:'batsira',root:'batsir',inf:'kubatsira',en:'help',third:'helps',ing:'helping',past:'helped'},
  {id:'enda',root:'end',inf:'kuenda',en:'go',third:'goes',ing:'going',past:'went'},
  {id:'uya',root:'uy',inf:'kuuya',en:'come',third:'comes',ing:'coming',past:'came'},
];
const regular = verbs.slice(0,7);
export const skills = [
  {id:'subject',name:'Who is doing it?',short:'People & prefixes',description:'Recognise the little prefixes that mark the person performing an action.',example:'Tinotaura',translation:'We speak.',parts:[['ti','we','subject'],['no','general present','tense'],['taura','speak','verb']],tip:'Listen for ndi-, u-, a-, ti-, mu- and va-. In respectful speech some plural forms refer to one person.'},
  {id:'tense',name:'When is it happening?',short:'Time & tense',description:'Distinguish a general action, something happening now and a future action.',example:'Ndichashanda',translation:'I will work.',parts:[['ndi','I','subject'],['cha','will','tense'],['shanda','work','verb']],tip:'The general present uses -no-, the future uses -cha-, and actions in progress often use -ri ku-.'},
  {id:'questions',name:'Ask and understand',short:'Everyday questions',description:'Recognise where, what, when and why in ordinary conversation.',example:'Uripi?',translation:'Where are you?',parts:[['u','you','subject'],['ri','are','tense'],['pi','where','object']],tip:'-pi often asks where. Rini means when; sei can ask why or how, depending on context.'},
  {id:'negative',name:'Say what is not',short:'Negatives',description:'Recognise frequent negative forms without losing the underlying meaning.',example:'Handizivi',translation:'I don’t know.',parts:[['ha','negative','neg'],['ndi','I','subject'],['ziv','know','verb'],['i','negative ending','ending']],tip:'In these general-present negatives, ha- marks negation, -no- disappears and the verb usually ends in -i.'},
  {id:'clause',name:'Connect your thoughts',short:'Connecting clauses',description:'Find the main thought, kuti, and the second thought.',example:'Handizivi kuti uripi',translation:'I don’t know where you are.',parts:[['Handizivi','I don’t know','subject'],['kuti','introduces a clause','tense'],['uripi','where you are','verb']],tip:'Break longer sentences into clauses rather than translating every word independently.'},
  {id:'subjunctive',name:'Say what you want to happen',short:'Requests & wishes',description:'Distinguish wanting to do something yourself from wanting someone else to do it.',example:'Ndinoda kuti titaure',translation:'I want us to speak.',parts:[['Ndinoda','I want','subject'],['kuti','introduces a clause','tense'],['ti','we','object'],['taur','speak','verb'],['e','subjunctive ending','ending']],tip:'For these wishes, use kuti + subject + verb root + e. Use an infinitive such as kutaura when you want to do it yourself.'},
  {id:'object',name:'Who receives the action?',short:'Object prefixes',description:'Distinguish the person acting from the person being helped or told.',example:'Ndichakuudza',translation:'I will tell you.',parts:[['ndi','I','subject'],['cha','will','tense'],['ku','you','object'],['udza','tell','verb']],tip:'In this example -ku- means you, between the tense and the verb.'},
  {id:'noun',name:'Make words agree',short:'Noun classes',description:'Recognise frequent possessive concords by practising whole phrases.',example:'Mwana wangu',translation:'My child.',parts:[['mwana','child','verb'],['wangu','my (class 1)','object']],tip:'The possessive changes to match the noun class, not the gender of the owner.'},
  {id:'social',name:'Keep the conversation going',short:'Social conversation',description:'Practise responses you can use with friends and colleagues today.',example:'Mungadzokorora here?',translation:'Could you repeat that?',parts:[['Mungadzokorora','could you repeat','verb'],['here','question marker','object']],tip:'Use a respectful request when addressing an elder or someone you don’t know well.'},
];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const personAliases = p => p.id==='he'?['he','she','he/she']:p.id==='youpl'?['you','you all','you (plural)']: [p.pronoun];
const objAliases = p => p.id==='he'?['him','her','him/her']:p.id==='youpl'?['you','you all','you (plural)']: [p.object];
const bank=[];
// Other Shona answers accepted for English → Shona, by phrase ID. Mostly mu-, the
// respectful or plural "you". Awaiting native-speaker review, like the curriculum.
export const shonaAlternates = {
  'thanks':['Tatenda','Maita basa','Mazvita'],
  'greeting':['Makadini','Wakadii'],
  'what-do':['Muri kuitei'],
  'where-went':['Makaendepi nezuro'],
  'where-you':['Muripi'],
  'when-go':['Muchaenda rini'],
  'meaning':['Munorevei'],
  'heard':['Mati chii'],
  'know-where-you':['Handizivi kuti muripi'],
  'understand-want':['Handinzwisisi kuti munodei'],
  'wish-come-you':['Ndinoda kuti muuye mangwana'],
  'want-help':['Ndinoda kuti mundibatsire'],
  'help-please':['Ndibatsireiwo'],
  'slow':['Taurai zvishoma nezvishoma'],
};
// English "you" does not say whether it is familiar or respectful, so mu- is accepted too.
const respectful=(p,rest,before='')=>p.id==='you'?{shona:[before+'mu'+rest]}:{};
function add(q){
  bank.push({direction:'sn-en',parts:[],alternates:[],...q});
}
function pair(id,skill,sh,en,explain,parts=[],alternates=[],meta={}){
  add({id:id+'-r',skill,prompt:sh,answer:en,alternates,explain,parts,meta});
  add({id:id+'-p',skill,direction:'en-sn',prompt:en,answer:sh,alternates:meta.shona||shonaAlternates[id]||[],explain,parts,meta});
}
for(const p of people) for(const v of regular){
  const sh=cap(p.prefix+'no'+v.root+'a');
  const en=cap(p.pronoun)+' '+(p.id==='he'?v.third:v.en);
  const alt=personAliases(p).flatMap(x=>[cap(x)+' '+(p.id==='he'?v.third:v.en),...(v.alt?[cap(x)+' '+(p.id==='he'?v.altThird:v.alt)]:[])]);
  pair('subject-'+p.id+'-'+v.id,'subject',sh,en,'The subject prefix '+p.prefix+'- means '+p.pronoun+'. -no- marks a general present action.',[[p.prefix,p.pronoun,'subject'],['no','general present','tense'],[v.root+'a',v.en,'verb']],alt,{pattern:'subject',person:p.id,verb:v.id,...respectful(p,'no'+v.root+'a')});
}
for(const p of people) for(const v of regular){
  for(const t of ['now','future']){
    const sh=t==='now'?cap(p.present+' '+v.inf):cap(p.prefix+'cha'+v.root+'a');
    const en=cap(p.pronoun)+' '+(t==='now'?p.be+' '+v.ing:'will '+v.en);
    const alt=personAliases(p).flatMap(x=>[cap(x)+' '+(t==='now'?p.be+' '+v.ing:'will '+v.en),...(t==='future'?[cap(x)+' '+p.be+' going to '+v.en]:[]),...(v.alt?(t==='now'?[cap(x)+' '+p.be+' '+v.altIng]:[cap(x)+' will '+v.alt,cap(x)+' '+p.be+' going to '+v.alt]):[])]);
    pair('tense-'+t+'-'+p.id+'-'+v.id,'tense',sh,en,t==='now'?p.present+' plus '+v.inf+' expresses an action in progress.':'-cha- marks the future.',t==='now'?[[p.present,p.pronoun+' '+p.be,'subject'],[v.inf,v.ing,'verb']]:[[p.prefix,p.pronoun,'subject'],['cha','will','tense'],[v.root+'a',v.en,'verb']],alt,{pattern:'tense',person:p.id,verb:v.id,tense:t,...respectful(p,t==='now'?'ri '+v.inf:'cha'+v.root+'a')});
  }
}
for(const p of people.filter(p=>p.id!=='i')) for(const v of regular){
  const sh='Ndinoda kuti '+p.prefix+v.root+'e';
  const en='I want '+p.object+' to '+v.en;
  pair('wish-'+p.id+'-'+v.id,'subjunctive',sh,en,'Ndinoda means I want. After kuti, '+p.prefix+'- identifies '+p.pronoun+' and -e is the subjunctive ending in this pattern.',[['Ndinoda','I want','subject'],['kuti','introduces clause','tense'],[p.prefix,p.pronoun,'object'],[v.root,v.en,'verb'],['e','subjunctive','ending']],objAliases(p).flatMap(x=>['I want '+x+' to '+v.en,...(v.alt?['I want '+x+' to '+v.alt]:[])]),{pattern:'wish',person:p.id,verb:v.id,...respectful(p,v.root+'e','Ndinoda kuti ')});
}
for (const v of regular){
  pair('own-'+v.id,'subjunctive','Ndinoda '+v.inf,'I want to '+v.en,'When the speaker wants to perform the action, use Ndinoda + infinitive.',[['Ndinoda','I want','subject'],[v.inf,'to '+v.en,'verb']],v.alt?['I want to '+v.alt]:[],{pattern:'own',person:'i',verb:v.id});
}
const fixed = [
 ['what-do','questions','Uri kuitei?','What are you doing?','Uri is you are; kuitei asks what you are doing.',[['Uri','you are','subject'],['kuitei','doing what','verb']],['what are you up to']],
 ['where-went','questions','Wakaendepi nezuro?','Where did you go yesterday?','Wakaenda is you went; -pi asks where; nezuro means yesterday.',[['Wakaenda','you went','verb'],['pi','where','object'],['nezuro','yesterday','tense']],[]],
 ['come-tomorrow','tense','Ndichauya mangwana.','I will come tomorrow.','-cha- marks the future; mangwana is tomorrow, not necessarily tomorrow morning.',[['ndi','I','subject'],['cha','future','tense'],['uya','come','verb'],['mangwana','tomorrow','tense']],['i am coming tomorrow','i will be coming tomorrow',"i'll come tomorrow"]],
 ['where-you','questions','Uripi?','Where are you?','u- identifies you; -pi asks where.',[['u','you','subject'],['ri','are','tense'],['pi','where','object']],[]],
 ['where-he','questions','Aripi?','Where is he/she?','a- identifies a person being referred to.',[['a','he/she','subject'],['ri','is','tense'],['pi','where','object']],['where is he','where is she']],
 ['where-they','questions','Varipi?','Where are they?','va- refers to they or a respected person in context.',[['va','they','subject'],['ri','are','tense'],['pi','where','object']],[]],
 ['where-us','questions','Tiripi?','Where are we?','ti- identifies us/we.',[['ti','we','subject'],['ri','are','tense'],['pi','where','object']],[]],
 ['when-go','questions','Uchaenda rini?','When will you go?','-cha- identifies future; rini asks when.',[['u','you','subject'],['cha','future','tense'],['enda','go','verb'],['rini','when','object']],['when are you going']],
 ['know-no','negative','Handizivi.','I do not know.','ha- indicates the negative; ndi- identifies I; -i is the negative ending.',[['ha','negative','neg'],['ndi','I','subject'],['ziv','know','verb'],['i','negative ending','ending']],["i don't know",'i dont know','no idea']],
 ['want-no','negative','Handidi kuenda.','I do not want to go.','Handidi means I do not want; kuenda is to go.',[['Handidi','I do not want','neg'],['kuenda','to go','verb']],["i don't want to go",'i dont want to go']],
 ['understand-no','negative','Handinzwisisi.','I do not understand.','ha- indicates negation and ndi- identifies I.',[['ha','negative','neg'],['ndi','I','subject'],['nzwisis','understand','verb'],['i','negative ending','ending']],["i don't understand",'i dont understand']],
 ['can-no','negative','Handigoni.','I cannot.','Handigoni is I cannot / I am unable.',[['Handigoni','I cannot','neg']],["i can't",'i cant','i am unable']],
 ['talk-no','negative','Handitauri chiShona zvakanaka.','I do not speak Shona well.','Handitauri is I do not speak; zvakanaka means well here.',[['Handitauri','I do not speak','neg'],['chiShona','Shona','verb'],['zvakanaka','well','object']],["i don't speak shona well",'i dont speak shona well']],
 ['know-where-he','clause','Handizivi kuti aripi.','I do not know where he/she is.','Separate the clauses: Handizivi / kuti / aripi. a- points to he or she.',[['Handizivi','I do not know','neg'],['kuti','introduces clause','tense'],['aripi','where he/she is','verb']],["i don't know where he is","i don't know where she is","i do not know where he is","i do not know where she is"]],
 ['know-where-you','clause','Handizivi kuti uripi.','I do not know where you are.','u- points to you. kuti links the two thoughts.',[['Handizivi','I do not know','neg'],['kuti','introduces clause','tense'],['uripi','where you are','verb']],["i don't know where you are"]],
 ['understand-want','clause','Handinzwisisi kuti unodei.','I do not understand what you want.','Handinzwisisi is I do not understand; unodei asks what you want.',[['Handinzwisisi','I do not understand','neg'],['kuti','introduces clause','tense'],['unodei','what you want','verb']],["i don't understand what you want"]],
 ['wish-go-them','subjunctive','Ndinoda kuti vaende.','I want them to go.','va- identifies them; -ende is the subjunctive form here.',[['Ndinoda','I want','subject'],['kuti','introduces clause','tense'],['va','they','object'],['ende','go','verb']],[]],
 ['wish-come-you','subjunctive','Ndinoda kuti uuye mangwana.','I want you to come tomorrow.','u- identifies you; mangwana means tomorrow.',[['Ndinoda','I want','subject'],['kuti','introduces clause','tense'],['uuye','you come','verb'],['mangwana','tomorrow','object']],[]],
 ['want-help','subjunctive','Ndinoda kuti undibatsire.','I want you to help me.','u- is you, -ndi- is me, and -e marks the subjunctive in this pattern.',[['Ndinoda','I want','subject'],['kuti','introduces clause','tense'],['u','you','object'],['ndi','me','subject'],['batsir','help','verb'],['e','subjunctive','ending']],[]],
 ['tell-future','object','Ndichakuudza.','I will tell you.','ndi- is I; -cha- is future; -ku- means you as the object.',[['ndi','I','subject'],['cha','will','tense'],['ku','you','object'],['udza','tell','verb']],["i'll tell you"]],
 ['tell-past','object','Ndakamuudza.','I told him/her.','-ka- is past here; -mu- is him or her.',[['nda','I (past form)','subject'],['ka','past','tense'],['mu','him/her','object'],['udza','tell','verb']],['i told him','i told her']],
 ['tell-them','object','Ndakavaudza.','I told them.','-va- is the object them.',[['nda','I (past form)','subject'],['ka','past','tense'],['va','them','object'],['udza','tell','verb']],[]],
 ['tell-you','object','Ndakakuudza.','I told you.','-ku- is the object you.',[['nda','I (past form)','subject'],['ka','past','tense'],['ku','you','object'],['udza','tell','verb']],[]],
 ['my-child','noun','Mwana wangu.','My child.','wangu agrees with mwana.',[['mwana','child','verb'],['wangu','my','object']],[]],
 ['my-children','noun','Vana vangu.','My children.','vangu agrees with plural vana.',[['vana','children','verb'],['vangu','my','object']],[]],
 ['my-dog','noun','Imbwa yangu.','My dog.','yangu agrees with singular imbwa.',[['imbwa','dog','verb'],['yangu','my','object']],[]],
 ['my-dogs','noun','Imbwa dzangu.','My dogs.','dzangu agrees with plural imbwa.',[['imbwa','dogs','verb'],['dzangu','my','object']],[]],
 ['my-book','noun','Bhuku rangu.','My book.','rangu agrees with bhuku.',[['bhuku','book','verb'],['rangu','my','object']],[]],
 ['my-books','noun','Mabhuku angu.','My books.','angu agrees with plural mabhuku.',[['mabhuku','books','verb'],['angu','my','object']],[]],
 ['my-school','noun','Chikoro changu.','My school.','changu agrees with chikoro.',[['chikoro','school','verb'],['changu','my','object']],[]],
 ['repeat','social','Mungadzokorora here?','Could you repeat that?','A respectful request to repeat what was said.',[['Mungadzokorora','could you repeat','verb'],['here','question marker','object']],['can you repeat that','could you repeat','can you repeat']],
 ['slow','social','Taura zvishoma nezvishoma.','Speak slowly.','Useful when you need the other person to slow down. This is familiar singular speech.',[['Taura','speak','verb'],['zvishoma nezvishoma','slowly','object']],['talk slowly','speak slowly please']],
 ['meaning','social','Unorevei?','What do you mean?','Use this to clarify the meaning of something.',[['Unorevei','what do you mean','verb']],[]],
 ['heard','social','Wati chii?','What did you say?','Wati means you said; chii asks what.',[['Wati','you said','subject'],['chii','what','object']],[]],
 ['understood','social','Ndanzwisisa.','I understand now.','Use this when an explanation has made sense.',[['Ndanzwisisa','I understand now','verb']],['i understand','i have understood','i got it']],
 ['learning','social','Ndiri kudzidza chiShona.','I am learning Shona.','Ndiri + infinitive describes something in progress.',[['Ndiri','I am','subject'],['kudzidza','learning','verb'],['chiShona','Shona','object']],["i'm learning shona"]],
 ['help-please','social','Ndibatsirewo.','Please help me.','A request for assistance in familiar singular speech.',[['ndi','me','object'],['batsire','help','verb'],['wo','softening particle','ending']],['help me please','please assist me']],
 ['greeting','social','Makadii?','How are you?','A respectful greeting, also used for several people.',[['Makadii','how are you','verb']],['how are you doing']],
 ['thanks','social','Ndatenda.','Thank you.','An everyday expression of thanks.',[['Ndatenda','thank you','verb']],['thanks','thank you very much']],
];
for(const q of fixed) pair(...q);
// Extra subject-identification drills to isolate who, with no vocabulary distraction.
for(const p of people) for(const v of regular.slice(0,4)){
  const sh=cap(p.prefix+'no'+v.root+'a');
  add({id:'who-'+p.id+'-'+v.id,skill:'subject',direction:'who',prompt:sh,answer:p.pronoun,alternates:personAliases(p),explain:p.prefix+'- identifies '+p.pronoun+'.',parts:[[p.prefix,p.pronoun,'subject'],['no','general present','tense'],[v.root+'a',v.en,'verb']],options:people.map(x=>x.pronoun),meta:{pattern:'subject',person:p.id,verb:v.id}});
}
export const questions = Object.freeze(bank);
export const byId = Object.freeze(Object.fromEntries(bank.map(q=>[q.id,q])));
export const diagnosticIds = ['what-do-r','where-went-r','come-tomorrow-r','who-we-shanda','know-where-he-r','want-help-r','tell-future-r','my-book-r','negative-placeholder','wish-we-shanda-p','repeat-r'].map(id=>id==='negative-placeholder'?'want-no-r':id);
export function sentence(p,v,t){
  if(t==='now') return {sh:cap(p.present+' '+v.inf),en:cap(p.pronoun)+' '+p.be+' '+v.ing,parts:[[p.present,p.pronoun+' '+p.be,'subject'],[v.inf,v.ing,'verb']]};
  const marker=t==='future'?'cha':'no';
  return {sh:cap(p.prefix+marker+v.root+'a'),en:cap(p.pronoun)+' '+(t==='future'?'will '+v.en:p.id==='he'?v.third:v.en),parts:[[p.prefix,p.pronoun,'subject'],[marker,t==='future'?'will':'general present','tense'],[v.root+'a',v.en,'verb']]};
}
