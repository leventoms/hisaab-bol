import express from 'express';
import { fileURLToPath } from 'node:url';
import { fallback } from './llm.js';
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, llm: Boolean(process.env.ANTHROPIC_API_KEY) }));
app.post('/api/parse', async (req,res) => {
  if(typeof req.body?.text!=='string'||!req.body.text.trim()||req.body.text.length>1000)return res.status(400).json({error:'Expected text between 1 and 1000 characters.'});
  res.json({result:await fallback(req.body.text)});
});
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.use((error,_req,res,_next)=>res.status(error.status===413?413:400).json({error:'Invalid request.'}));
const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => console.log('Hisaab Bol listening on port ' + port));
