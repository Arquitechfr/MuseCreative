import path from 'path';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

async function startServer() {
  // Chargés après dotenv : ces modules lisent les variables d'environnement.
  const { creerApi } = await import('./server/api');
  const { enProduction, ouvrirFirebase } = await import('./server/depot');
  const { notifications } = await import('./server/paiement');
  const { passerEnRevue } = await import('./server/taches');

  const app = express();
  const PORT = parseInt(process.env.PORT || '9102', 10);
  // Les proxys du serveur sont sur un réseau privé : la première adresse publique est celle de la visiteuse.
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') && req.path !== '/api/health') console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Contrôle de santé de Coolify : ne doit dépendre d'aucun service externe.
  app.get('/api/health', (_req, res) => void res.json({ status: 'ok' }));

  const firebase = ouvrirFirebase();
  // Sans ces réglages, aucun parcours ne fonctionne. On refuse de démarrer : Coolify garde alors l'ancienne version en ligne.
  const manquants = [!firebase && 'FIREBASE_SERVICE_ACCOUNT', !process.env.SCALEWAY_API_KEY && 'SCALEWAY_API_KEY', !process.env.BREVO_API_KEY && 'BREVO_API_KEY'].filter(Boolean);
  if (enProduction && manquants.length) throw new Error(`réglages absents ou illisibles : ${manquants.join(', ')}`);
  if (firebase) app.post('/api/stripe', express.raw({ type: 'application/json' }), notifications(firebase.depot));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, creerApi(firebase));

  if (!enProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(process.cwd(), 'dist');
    app.get(['/server.cjs', '/server.cjs.map'], (_req, res) => void res.status(403).end());
    app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true, fallthrough: false }));
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  // Corps trop gros ou JSON invalide : réponse lisible, sans détail technique.
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const s = Number(err?.status) || 500;
    res.status(s).json({ code: 'refus', error: s === 413 ? 'Ce fichier est trop lourd (8 Mo maximum).' : "La demande n'a pas pu être lue." });
  });

  app.listen(PORT, '0.0.0.0', () => console.log(`Muse Créative, port ${PORT}, ${enProduction ? 'production' : 'développement'}`));

  if (firebase) {
    const revue = () => passerEnRevue(firebase.depot, firebase.auth).catch((e) => console.error('Emails programmés :', e.message));
    setTimeout(revue, 60000);
    setInterval(revue, 15 * 60000);
  }
}

startServer().catch((err) => {
  console.error('Le serveur ne démarre pas :', err);
  process.exit(1);
});
