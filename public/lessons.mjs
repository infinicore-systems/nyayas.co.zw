// Small, contrasting worked examples; independent of the exercise bank.
// The goal is to teach a reusable pattern before asking for recall.
import {people} from './curriculum.mjs';
const ex=(sh,en,parts)=>({sh,en,parts});
export const lessons={
  subject:{
    goal:'Spot who is acting before translating the verb.',
    intro:'Shona often puts the person, time and action inside one word. You do not need to memorise a whole new word for each person.',
    examples:[
      ex('Ndinoshanda','I work',[['ndi','I','subject'],['no','general present','tense'],['shanda','work','verb']]),
      ex('Unoshanda','You work',[['u','you','subject'],['no','general present','tense'],['shanda','work','verb']]),
      ex('Tinoshanda','We work',[['ti','we','subject'],['no','general present','tense'],['shanda','work','verb']])
    ],
    table:{heading:'Who is doing it?',columns:['Prefix','Person'],rows:people.map(p=>[p.prefix+'-',p.pronoun])},
    takeaway:'Keep -no-shanda the same and change only the first part. Notice that mu- and va- can also be respectful forms in context.'
  },
  tense:{
    goal:'Distinguish what someone generally does, is doing now, will do, or did.',
    intro:'Start with a verb you already know: kushanda means to work. Listen for the person and the time marker, rather than treating the whole verb as one word.',
    examples:[
      ex('Ndinoshanda','I work / I usually work',[['ndi','I','subject'],['no','general present','tense'],['shanda','work','verb']]),
      ex('Ndiri kushanda','I am working',[['ndi','I','subject'],['ri','am','tense'],['kushanda','working','verb']]),
      ex('Ndichashanda','I will work',[['ndi','I','subject'],['cha','future','tense'],['shanda','work','verb']]),
      ex('Ndakashanda','I worked',[['nda','I (past form)','subject'],['ka','past','tense'],['shanda','work','verb']])
    ],
    table:{heading:'How the person changes',columns:['Now','Past','Person'],rows:people.map(p=>[p.present,p.past+'ka-',p.pronoun])},
    takeaway:'Tiri means we are; kuverenga means to read. Apply the same pattern with other verbs. In the past, -ka- follows a slightly different person marker: ndi- becomes nda-, and ti- becomes ta-. Use -ka- for yesterday or earlier. Shona has another form for things that happened earlier today.'
  },
  questions:{
    goal:'Pick out the question word and the person.',
    intro:'A question word may appear at the end of a Shona word or sentence. Start by identifying who the speaker is asking about.',
    examples:[
      ex('Uripi?','Where are you?',[['u','you','subject'],['ri','are','tense'],['pi','where','object']]),
      ex('Aripi?','Where is he/she?',[['a','he/she','subject'],['ri','is','tense'],['pi','where','object']]),
      ex('Uchaenda rini?','When will you go?',[['u','you','subject'],['cha','future','tense'],['enda','go','verb'],['rini','when','object']])
    ],
    table:{heading:'Words to listen for',columns:['Shona','English'],rows:[['-pi / kupi','where'],['chii','what'],['ani','who'],['rini','when'],['sei','why / how']]},
    takeaway:'When you hear -pi, think where; when you hear rini, think when. The prefix tells you who the question is about.'
  },
  negative:{
    goal:'Recognise when a sentence says something is not true.',
    intro:'In these common general-present negatives, ha- signals negation. With regular verbs such as taura, the final -a becomes -i and the affirmative -no- is absent.',
    examples:[
      ex('Ndinotaura','I speak',[['ndi','I','subject'],['no','general present','tense'],['taura','speak','verb']]),
      ex('Handitauri','I do not speak',[['ha','not','neg'],['ndi','I','subject'],['taur','speak','verb'],['i','negative ending','ending']]),
      ex('Handizivi','I do not know',[['ha','not','neg'],['ndi','I','subject'],['ziv','know','verb'],['i','negative ending','ending']]),
      ex('Hatishandi','We do not work',[['ha','not','neg'],['ti','we','subject'],['shand','work','verb'],['i','negative ending','ending']])
    ],
    table:{heading:'Who does not know?',columns:['Shona','English'],rows:people.map(p=>['ha'+p.prefix+'zivi',p.pronoun+' '+(p.id==='he'?'does':'do')+' not know'])},
    takeaway:'Keep Handizivi and Handinzwisisi (I do not understand) ready for real conversation. Change the person after ha- to change who it is about. Other negative tense patterns differ.'
  },
  clause:{
    goal:'Understand a longer sentence in two manageable chunks.',
    intro:'Kuti can introduce a second thought, much like “that” in English. English often omits “that”, so translate the complete thought naturally, not each word literally.',
    examples:[
      ex('Handizivi','I do not know',[['Handizivi','I do not know','neg']]),
      ex('Handizivi kuti aripi','I do not know where he/she is',[['Handizivi','I do not know','neg'],['kuti','joins thoughts','tense'],['aripi','where he/she is','verb']]),
      ex('Handizivi kuti uripi','I do not know where you are',[['Handizivi','I do not know','neg'],['kuti','joins thoughts','tense'],['uripi','where you are','verb']]),
      ex('Ndinofunga kuti vari kushanda','I think they are working',[['Ndinofunga','I think','subject'],['kuti','joins thoughts','tense'],['vari kushanda','they are working','verb']])
    ],
    table:{heading:'First thoughts to use before kuti',columns:['Shona','English'],rows:[['Ndinoziva','I know'],['Handizivi','I do not know'],['Ndinofunga','I think'],['Handinzwisisi','I do not understand'],['Vakandiudza','They told me']]},
    takeaway:'Pause mentally at kuti. Ask what the first thought means, then who and what the second thought is about.'
  },
  subjunctive:{
    goal:'Express what you want yourself or another person to do.',
    intro:'Ndinoda means I want (not I wanted). To say I want to work, use the infinitive. To ask for someone else to act, use kuti, their subject prefix, and the appropriate wish form.',
    examples:[
      ex('Ndinoda kushanda','I want to work',[['Ndinoda','I want','subject'],['kushanda','to work','verb']]),
      ex('Ndinoda kuti ushande','I want you to work',[['Ndinoda','I want','subject'],['kuti','introduces wish','tense'],['u','you','subject'],['shand','work','verb'],['e','wish ending','ending']]),
      ex('Ndinoda kuti tishande','I want us to work',[['Ndinoda','I want','subject'],['kuti','introduces wish','tense'],['ti','we','subject'],['shand','work','verb'],['e','wish ending','ending']])
    ],
    takeaway:'With these regular verbs, -a changes to -e in the wish construction: kutaura → utaure or titaure. Change the prefix to change who does it.'
  },
  object:{
    goal:'Identify both the person acting and the receiver of the action.',
    intro:'Some Shona verb forms contain two person markers. The first marks the subject; the object marker comes before the verb stem.',
    examples:[
      ex('Ndichakuudza','I will tell you',[['ndi','I','subject'],['cha','will','tense'],['ku','you','object'],['udza','tell','verb']]),
      ex('Ndakakuudza','I told you',[['nda','I (past form)','subject'],['ka','past','tense'],['ku','you','object'],['udza','tell','verb']]),
      ex('Ndakavaudza','I told them',[['nda','I (past form)','subject'],['ka','past','tense'],['va','them','object'],['udza','tell','verb']]),
      ex('Akandiudza','He/she told me',[['a','he/she','subject'],['ka','past','tense'],['ndi','me','object'],['udza','tell','verb']])
    ],
    table:{heading:'Who receives the action?',columns:['Marker','Person'],rows:[['-ndi-','me'],['-ku-','you'],['-mu-','him/her'],['-ti-','us'],['-va-','them']]},
    takeaway:'Do not confuse the subject with the receiver. In these examples ndi-/nda- marks I, while -ku- or -va- marks who is told.'
  },
  noun:{
    goal:'Choose the possessive form that agrees with the noun.',
    intro:'English uses “my” for everything. In Shona the form changes according to the noun group (called a noun class), not the gender of the owner. Learn common pairs as complete phrases.',
    examples:[
      ex('Mwana wangu','My child',[['mwana','child','verb'],['wangu','my','object']]),
      ex('Vana vangu','My children',[['vana','children','verb'],['vangu','my','object']]),
      ex('Bhuku rangu','My book',[['bhuku','book','verb'],['rangu','my','object']])
    ],
    table:{heading:'Whose is it?',columns:['With mwana','With imbwa','English'],rows:[['wangu','yangu','my'],['wako','yako','your'],['wake','yake','his/her'],['wedu','yedu','our'],['wenyu','yenyu','your (plural or respectful)'],['wavo','yavo','their']]},
    takeaway:'The start of the word agrees with the noun, and the end says whose it is. Learn mwana with wangu, and vana with vangu.'
  },
  social:{
    goal:'Keep a conversation going even when you miss something.',
    intro:'You do not have to understand every word to participate. Use these short phrases to ask for help or acknowledge what someone says.',
    examples:[
      ex('Makadii?','How are you?',[['Makadii','respectful greeting','verb']]),
      ex('Mungadzokorora here?','Could you repeat that?',[['Mungadzokorora','could you repeat','verb'],['here','question marker','object']]),
      ex('Ndiri kudzidza chiShona','I am learning Shona',[['Ndiri','I am','subject'],['kudzidza','learning','verb'],['chiShona','Shona','object']])
    ],
    takeaway:'Practise aloud, then use a phrase with a friend. Taura zvishoma nezvishoma (speak slowly) is familiar singular speech; use respectful forms with elders.'
  }
};
export function exerciseHint(q){
  // Give a clue about the relevant pattern, not the full translation.
  if(q.direction==='who')return 'Look at the beginning: '+q.parts[0][0]+'-. Compare that prefix with the person chart.';
  if(q.meta?.pattern==='subject')return 'Look for the person marker and -no- (general present). The action is '+(q.direction==='sn-en'?q.parts.at(-1)[1]:q.parts.at(-1)[0])+'.';
  if(q.meta?.pattern==='tense')return (q.meta.tense==='past'?'Look for or use -ka- for the past, with the past person marker '+q.parts[0][0]+'-.':q.meta.tense==='now'?'Use the “happening now” pattern: the person form of -ri followed by a ku- verb.':'Look for or use -cha- for future.')+' Action: '+(q.direction==='sn-en'?q.parts.at(-1)[1]:q.parts.at(-1)[0])+'.';
  if(q.meta?.pattern==='negative')return 'A negative starts with ha-, then the person, and ends in -i. The action is '+(q.direction==='sn-en'?q.parts[2][1]:'ku'+q.parts[2][0]+'a')+'.';
  if(q.meta?.pattern==='wish')return 'Start with Ndinoda kuti. Identify who should do the action; regular verbs take the wish ending -e.';
  if(q.meta?.pattern==='own')return 'The same person wants and performs the action. Use Ndinoda followed by a ku- verb.';
  if(q.parts.length===1){
    if(q.direction==='en-sn')return 'It is one word, starting with “'+q.answer.slice(0,4)+'…”.';
    return q.parts[0][2]==='neg'?'Look at the beginning: ha- signals a negative, and ndi- marks the person.':q.explain;
  }
  const part=q.parts.find(p=>p[2]==='tense'||p[2]==='object')||q.parts.at(-1);
  return 'Focus on “'+part[0]+'” — '+part[1]+'. Then apply the pattern from the lesson.';
}
