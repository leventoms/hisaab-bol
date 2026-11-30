const work = (employer, hours, promised, paid) => ({intent:'log_day', employer, hours, promised, paid});
const payment = (employer, paid) => ({intent:'payment', employer, paid});
const balance = employer => ({intent:'query_balance', employer});
const correction = fields => ({intent:'correction', ...fields});
const readback = {lastReadback:'log_day'};

// Prompt IDs and expectations are frozen before collection. Category names describe
// the exercise; expected.intent is the action understood by the production parser.
const rows = [
  ['log_day','Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye.',work('Sharma ji',8,650,400)],
  ['log_day','Verma ji ne teen sau diye, chhe ghante kaam kiya, paanch sau pachas milne the.',work('Verma ji',6,550,300)],
  ['payment','Gupta ji ne 500 diye.',payment('Gupta ji',500)],
  ['payment','Yadav ji ne dhai sau diye.',payment('Yadav ji',250)],
  ['query_balance','Sharma ji ka kitna baaki hai?',balance('Sharma ji')],
  ['query_balance','Verma ji ka hisaab batao.',balance('Verma ji')],
  ['query_all','Sabka hisaab.',{intent:'query_all'}],
  ['query_all','Kitna baaki hai?',{intent:'query_all'}],
  ['query_days','Pichle hafte kitne din kaam kiya?',{intent:'query_days'}],
  ['query_days','Is hafte kitne din kaam kiya?',{intent:'query_days'}],
  ['correction','Nahi, 450 diye.',correction({paid:450}),readback],
  ['correction','Nahi, saade chaar ghante.',correction({hours:4.5}),readback],
  ['no_with_number','Galat, 700 milne the.',correction({promised:700}),readback],
  ['no_with_number','Galat, teen sau mile.',correction({paid:300}),readback],
  ['yes_no','Haan, sahi hai.',{intent:'yes'},readback],
  ['yes_no','Nahi.',{intent:'no'},readback],
  ['log_day','Gupta ji ne dedh sau diye, chaar ghante kaam kiya, teen sau milne the.',work('Gupta ji',4,300,150)],
  ['log_day','Aaj saade chaar ghante kaam kiya, dhai sau milne the, Yadav ji ne do sau diye.',work('Yadav ji',4.5,250,200)],
  ['log_day','Khan sahab ne 400 advance diye, saat ghante kaam kiya, 800 milne the.',work('Khan sahab',7,800,400)],
  ['log_day','Contractor Sharma ji ne 500 diye, nau ghante kaam kiya, 750 tay tha.',work('Sharma ji',9,750,500)],
  ['log_day','Do hazaar milne the, das ghante kaam kiya, Verma ji ne ek hazaar diye.',work('Verma ji',10,2000,1000)],
  ['log_day','Aaj 8 ghante kaam kiya, 650 milne the, Gupta ji ke yahan 400 mile.',work('Gupta ji',8,650,400)],
  ['payment','Khan sahab ne chaar sau pachas diye.',payment('Khan sahab',450)],
  ['payment','Verma ji ne 600 diye.',payment('Verma ji',600)],
  ['query_balance','Khan sahab ka kitna baaki hai?',balance('Khan sahab')],
  ['correction','Nahi, paanch sau pachas milne the.',correction({promised:550}),readback],
  ['log_day','Yadav ji ne 350 diye, 550 milne the, maine chhe ghante kaam kiya.',work('Yadav ji',6,550,350)],
  ['log_day','Khan sahab ne dhai sau diye, paanch ghante kaam kiya, chaar sau milne the.',work('Khan sahab',5,400,250)],
  ['log_day','Sharma ji ke yahan saat ghante kaam kiya, chhe sau milne the, paanch sau mile.',work('Sharma ji',7,600,500)],
  ['log_day','Aaj chaar hours kaam kiya, 350 milne the, Verma ji ne 250 diye.',work('Verma ji',4,350,250)]
];
export const prompts = rows.map(([category, line, expected, context=null], i) => ({
  id:'p'+String(i+1).padStart(2,'0'), split:i%2===0?'dev':'holdout', category,line,expected,context
}));
