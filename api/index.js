// Vercel serverless function for all API routes
import { storage } from './storage.js';
import { fetchDailyLiturgy, isValidLiturgyDate } from './liturgyHandler.js';
import { z } from 'zod';
import { authenticate, owns, signInByUsername } from './requestAuth.js';

// Define schemas directly for Vercel
const insertPrayerSchema = z.object({
  userId: z.string().uuid(),
  section: z.string(),
  completed: z.boolean().optional()
});

const insertIntentionSchema = z.object({
  userId: z.string().uuid(),
  text: z.string(),
  isActive: z.boolean().optional()
});

const insertUserProfileSchema = z.object({
  userId: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  displayName: z.string().optional()
});

const insertCustomPrayerSchema = z.object({
  userId: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  section: z.string(),
  isActive: z.boolean().optional()
});

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { method } = req;
  const url = new URL(req.url, "http://localhost").pathname;
  
  // Debug logging for Vercel
  console.log(`[Vercel API] ${method} ${url}`);
  
  try {
    // Liturgy route
    if (url === '/api/liturgy' && method === 'GET') {
      const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const dateParam = parsedUrl.searchParams.get('date') || new Date().toISOString().split('T')[0];
      res.setHeader('Cache-Control', 'no-store');
      if (!isValidLiturgyDate(dateParam)) return res.status(400).json({ message: 'Data litúrgica inválida.' });
      const liturgy = await fetchDailyLiturgy(dateParam);
      if (!liturgy?.sections.length) return res.status(503).json({ message: 'Não foi possível obter o Próprio desta data. Tente novamente.' });
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
      return res.json(liturgy);
    }

    // Temporary, preview-only one-time seed. Remove immediately after the owner-scoped row is created.
    if (url === '/api/_ops/seed-novena' && (method === 'POST' || method === 'GET')) {
      res.setHeader('Cache-Control', 'private, no-store');
      const seedToken = process.env.ROSARIUM_ONE_TIME_SEED_TOKEN;
      if (!seedToken || req.headers['x-rosarium-seed-token'] !== seedToken) {
        return res.status(404).json({ message: 'Not found' });
      }

      const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (requestUrl.searchParams.get('action') === 'list-usernames') {
        const { data, error } = await storage.ensureSupabase()
          .from('user_profiles')
          .select('username')
          .limit(100);
        if (error) throw error;
        return res.json({ usernames: (data || []).map((profile) => profile.username).filter(Boolean) });
      }

      if (requestUrl.searchParams.get('action') === 'profile-summary') {
        const username = requestUrl.searchParams.get('username');
        if (!['cabrita', 'cabrita_dummy_biblio'].includes(username)) {
          return res.status(400).json({ message: 'Username not allowed' });
        }
        const profile = await storage.getUserProfileByUsername(username);
        return res.json({
          profile: profile ? {
            username: profile.username,
            displayName: profile.display_name || null,
            email: profile.email || null
          } : null
        });
      }
      const ownerUsername = String(process.env.ROSARIUM_NOVENA_OWNER_USERNAME || '').trim().toLowerCase();
      const title = "Novena de Natal (16–24 de dezembro)";
      if (!ownerUsername || !title || !content.includes('PRIMEIRO DIA') ||
          !content.includes('NONO DIA') || !content.includes('CONSAGRAÇÃO AO MENINO JESUS NO NATAL')) {
        return res.status(400).json({ message: 'Invalid seed payload' });
      }

      const profile = await storage.getUserProfileByUsername(ownerUsername);
      const userId = profile?.user_id || profile?.userId;
      if (!userId) return res.status(404).json({ message: 'Owner profile not found' });

      const existing = await storage.getUserCustomPrayers(userId);
      const existingPrayer = existing.find((prayer) => prayer.title === title);
      if (existingPrayer) {
        if (existingPrayer.content !== content || existingPrayer.section !== 'ultima') {
          return res.status(409).json({ message: 'A prayer with this title already exists with different content; no changes made.' });
        }
        return res.status(200).json({ status: 'already_exists', id: existingPrayer.id, section: existingPrayer.section });
      }

      const prayer = await storage.createCustomPrayer({
        userId,
        title,
        content,
        section: 'ultima',
        isActive: true
      });
      return res.status(201).json({
        status: 'created',
        id: prayer.id,
        title: prayer.title,
        section: prayer.section,
        ownerUsername,
        contentLength: prayer.content.length
      });
    }

    res.setHeader('Cache-Control', 'private, no-store');
    if (url === '/api/auth/username-login' && method === 'POST') {
      const session = await signInByUsername(storage, req.body?.username, req.body?.password);
      return session ? res.json(session) : res.status(401).json({message:'Usuário ou senha inválidos.'});
    }
    if (url.startsWith('/api/auth/')) return res.status(404).json({message:'Not found'});
    const authUser = await authenticate(req.headers);
    if (!authUser) return res.status(401).json({message:'Unauthorized'});
    const claimed = method === 'GET' && /^\/api\/(prayers|intentions|custom-prayers)\/[^/]+$/.test(url)
      ? url.split('/').pop() : req.body?.userId;
    if (claimed !== undefined && !owns(authUser, claimed)) return res.status(403).json({message:'Forbidden'});
    // Prayer routes
    if (url.match(/^\/api\/prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const prayers = await storage.getUserPrayers(userId);
      return res.json(prayers);
    }
    
    if (url === '/api/prayers' && method === 'POST') {
      const prayerData = insertPrayerSchema.parse(req.body);
      const prayer = await storage.createPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { completed } = z.object({completed:z.boolean()}).parse(req.body);
      const prayer = await storage.updatePrayerCompleted(id, completed, authUser.id);
      
      if (!prayer) {
        return res.status(404).json({ message: "Prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    // Intention routes
    if (url.match(/^\/api\/intentions\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const intentions = await storage.getUserIntentions(userId);
      return res.json(intentions);
    }
    
    if (url === '/api/intentions' && method === 'POST') {
      const intentionData = insertIntentionSchema.parse(req.body);
      const intention = await storage.createIntention(intentionData);
      return res.json(intention);
    }
    
    if (url.match(/^\/api\/intentions\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteIntention(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Intention not found" });
      }
      
      return res.json({ success: true });
    }
    
    // Custom Prayer routes
    if (url.match(/^\/api\/custom-prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const customPrayers = await storage.getUserCustomPrayers(userId);
      return res.json(customPrayers);
    }
    
    if (url === '/api/custom-prayers' && method === 'POST') {
      const prayerData = insertCustomPrayerSchema.parse(req.body);
      const prayer = await storage.createCustomPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { title, content, section, isActive } = req.body;
      const updates = insertCustomPrayerSchema.omit({ userId: true }).partial().parse({ title, content, section, isActive });
      const userId = authUser.id;
      const prayer = await storage.updateCustomPrayer(id, userId, updates);
      
      if (!prayer) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteCustomPrayer(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json({ message: "Custom prayer deleted successfully" });
    }
    
    // User Profile Routes
    if (url === '/api/user-profiles' && method === 'POST') {
      const profileData = insertUserProfileSchema.parse(req.body);
      if (!owns(authUser, profileData.userId) || authUser.email !== profileData.email) return res.status(403).json({message:'Forbidden'});
      const profile = await storage.createUserProfile(profileData);
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/username\/[^\/]+$/) && method === 'GET') {
      const username = url.split('/').pop();
      const profile = await storage.getUserProfileByUsername(username);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/email\/[^\/]+$/) && method === 'GET') {
      const email = url.split('/').pop();
      const profile = await storage.getUserProfileByEmail(email);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    // Default response for unmatched routes
    console.log(`[Vercel API] Route not found: ${method} ${url}`);
    return res.status(404).json({ message: 'Not Found', url, method });
    
  } catch (error) {
    console.error('API request failed:', error?.code || error?.name || 'unknown');
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}
    }

    res.setHeader('Cache-Control', 'private, no-store');
    if (url === '/api/auth/username-login' && method === 'POST') {
      const session = await signInByUsername(storage, req.body?.username, req.body?.password);
      return session ? res.json(session) : res.status(401).json({message:'Usuário ou senha inválidos.'});
    }
    if (url.startsWith('/api/auth/')) return res.status(404).json({message:'Not found'});
    const authUser = await authenticate(req.headers);
    if (!authUser) return res.status(401).json({message:'Unauthorized'});
    const claimed = method === 'GET' && /^\/api\/(prayers|intentions|custom-prayers)\/[^/]+$/.test(url)
      ? url.split('/').pop() : req.body?.userId;
    if (claimed !== undefined && !owns(authUser, claimed)) return res.status(403).json({message:'Forbidden'});
    // Prayer routes
    if (url.match(/^\/api\/prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const prayers = await storage.getUserPrayers(userId);
      return res.json(prayers);
    }
    
    if (url === '/api/prayers' && method === 'POST') {
      const prayerData = insertPrayerSchema.parse(req.body);
      const prayer = await storage.createPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { completed } = z.object({completed:z.boolean()}).parse(req.body);
      const prayer = await storage.updatePrayerCompleted(id, completed, authUser.id);
      
      if (!prayer) {
        return res.status(404).json({ message: "Prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    // Intention routes
    if (url.match(/^\/api\/intentions\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const intentions = await storage.getUserIntentions(userId);
      return res.json(intentions);
    }
    
    if (url === '/api/intentions' && method === 'POST') {
      const intentionData = insertIntentionSchema.parse(req.body);
      const intention = await storage.createIntention(intentionData);
      return res.json(intention);
    }
    
    if (url.match(/^\/api\/intentions\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteIntention(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Intention not found" });
      }
      
      return res.json({ success: true });
    }
    
    // Custom Prayer routes
    if (url.match(/^\/api\/custom-prayers\/[^\/]+$/) && method === 'GET') {
      const userId = authUser.id;
      const customPrayers = await storage.getUserCustomPrayers(userId);
      return res.json(customPrayers);
    }
    
    if (url === '/api/custom-prayers' && method === 'POST') {
      const prayerData = insertCustomPrayerSchema.parse(req.body);
      const prayer = await storage.createCustomPrayer(prayerData);
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'PATCH') {
      const id = parseInt(url.split('/').pop());
      const { title, content, section, isActive } = req.body;
      const updates = insertCustomPrayerSchema.omit({ userId: true }).partial().parse({ title, content, section, isActive });
      const userId = authUser.id;
      const prayer = await storage.updateCustomPrayer(id, userId, updates);
      
      if (!prayer) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json(prayer);
    }
    
    if (url.match(/^\/api\/custom-prayers\/\d+$/) && method === 'DELETE') {
      const id = parseInt(url.split('/').pop());
      const userId = authUser.id;
      const deleted = await storage.deleteCustomPrayer(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      return res.json({ message: "Custom prayer deleted successfully" });
    }
    
    // User Profile Routes
    if (url === '/api/user-profiles' && method === 'POST') {
      const profileData = insertUserProfileSchema.parse(req.body);
      if (!owns(authUser, profileData.userId) || authUser.email !== profileData.email) return res.status(403).json({message:'Forbidden'});
      const profile = await storage.createUserProfile(profileData);
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/username\/[^\/]+$/) && method === 'GET') {
      const username = url.split('/').pop();
      const profile = await storage.getUserProfileByUsername(username);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    if (url.match(/^\/api\/user-profiles\/email\/[^\/]+$/) && method === 'GET') {
      const email = url.split('/').pop();
      const profile = await storage.getUserProfileByEmail(email);
      
      if (!profile || !owns(authUser, profile.user_id ?? profile.userId)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      return res.json(profile);
    }
    
    // Default response for unmatched routes
    console.log(`[Vercel API] Route not found: ${method} ${url}`);
    return res.status(404).json({ message: 'Not Found', url, method });
    
  } catch (error) {
    console.error('API request failed:', error?.code || error?.name || 'unknown');
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}