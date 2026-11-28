import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPrayerSchema, insertIntentionSchema, insertUserProfileSchema, insertCustomPrayerSchema } from "@shared/schema";
import { fetchDailyLiturgy, isValidLiturgyDate } from "./lib/liturgyParser";
import { z } from "zod";
import { authenticate, owns, signInByUsername } from "../api/requestAuth.js";

export async function registerRoutes(app: Express): Promise<Server> {
  // Liturgy of the Day (Missale Romanum 1962 / Irmandade do Carmo)
  app.get("/api/liturgy", async (req, res) => {
    try {
      const dateParam = (req.query.date as string) || new Date().toISOString().split('T')[0];
      res.setHeader('Cache-Control', 'no-store');
      if (!isValidLiturgyDate(dateParam)) return res.status(400).json({ message: 'Data litúrgica inválida.' });
      const data = await fetchDailyLiturgy(dateParam);
      if (!data?.sections.length) return res.status(503).json({ message: 'Não foi possível obter o Próprio desta data. Tente novamente.' });
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
      res.json(data);
    } catch (error) {
      console.error("Failed to fetch daily liturgy:", error);
      res.status(500).json({ message: "Failed to fetch daily liturgy" });
    }
  });
  app.post("/api/auth/username-login", async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    try {
      const session = await signInByUsername(storage, req.body?.username, req.body?.password);
      return session ? res.json(session) : res.status(401).json({message:"Usuário ou senha inválidos."});
    } catch { return res.status(503).json({message:"Login indisponível."}); }
  });
  app.use("/api", async (req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    try {
      const user = await authenticate(req.headers);
      if (!user) return res.status(401).json({message:"Unauthorized"});
      const claimed = req.method === "GET" && /^\/(prayers|intentions|custom-prayers)\/[^/]+$/.test(req.path)
        ? req.path.split("/").pop() : req.body?.userId;
      if (claimed !== undefined && !owns(user, claimed)) return res.status(403).json({message:"Forbidden"});
      res.locals.authUser = user;
      next();
    } catch { return res.status(503).json({message:"Authentication unavailable"}); }
  });
  // Prayer routes
  app.get("/api/prayers/:userId", async (req, res) => {
    try {
      const userId = res.locals.authUser.id;
      const prayers = await storage.getUserPrayers(userId);
      res.json(prayers);
    } catch (error) {
      res.status(400).json({ message: "Failed to fetch prayers" });
    }
  });

  app.post("/api/prayers", async (req, res) => {
    try {
      const prayerData = insertPrayerSchema.parse(req.body);
      const prayer = await storage.createPrayer(prayerData);
      res.json(prayer);
    } catch (error) {
      res.status(400).json({ message: "Invalid prayer data" });
    }
  });

  app.patch("/api/prayers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { completed } = z.object({completed:z.boolean()}).parse(req.body);
      const prayer = await storage.updatePrayerCompleted(id, completed, res.locals.authUser.id);
      
      if (!prayer) {
        return res.status(404).json({ message: "Prayer not found" });
      }
      
      res.json(prayer);
    } catch (error) {
      res.status(400).json({ message: "Failed to update prayer" });
    }
  });

  // Intention routes
  app.get("/api/intentions/:userId", async (req, res) => {
    try {
      const userId = res.locals.authUser.id;
      const intentions = await storage.getUserIntentions(userId);
      res.json(intentions);
    } catch (error) {
      res.status(400).json({ message: "Failed to fetch intentions" });
    }
  });

  app.post("/api/intentions", async (req, res) => {
    try {
      const intentionData = insertIntentionSchema.parse(req.body);
      const intention = await storage.createIntention(intentionData);
      res.json(intention);
    } catch (error) {
      res.status(400).json({ message: "Invalid intention data" });
    }
  });

  app.delete("/api/intentions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = res.locals.authUser.id;
      const deleted = await storage.deleteIntention(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Intention not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ message: "Failed to delete intention" });
    }
  });

  // Custom Prayer routes
  app.get("/api/custom-prayers/:userId", async (req, res) => {
    try {
      const userId = req.params.userId;
      const customPrayers = await storage.getUserCustomPrayers(userId);
      res.json(customPrayers);
    } catch (error) {
      res.status(400).json({ message: "Failed to fetch custom prayers" });
    }
  });

  app.post("/api/custom-prayers", async (req, res) => {
    try {
      const prayerData = insertCustomPrayerSchema.parse(req.body);
      const prayer = await storage.createCustomPrayer(prayerData);
      res.json(prayer);
    } catch (error) {
      res.status(400).json({ message: "Invalid custom prayer data" });
    }
  });

  app.patch("/api/custom-prayers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { title, content, section, isActive } = req.body;
      const updates = insertCustomPrayerSchema.omit({ userId: true }).partial().parse({ title, content, section, isActive });
      const userId = res.locals.authUser.id;
      const prayer = await storage.updateCustomPrayer(id, userId, updates);
      
      if (!prayer) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      res.json(prayer);
    } catch (error) {
      res.status(400).json({ message: "Failed to update custom prayer" });
    }
  });

  app.delete("/api/custom-prayers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = res.locals.authUser.id;
      const deleted = await storage.deleteCustomPrayer(id, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Custom prayer not found" });
      }
      
      res.json({ message: "Custom prayer deleted successfully" });
    } catch (error) {
      res.status(400).json({ message: "Failed to delete custom prayer" });
    }
  });

  // User Profile Routes
  app.post("/api/user-profiles", async (req, res) => {
    try {

      const profileData = insertUserProfileSchema.parse(req.body);

      if (!owns(res.locals.authUser, profileData.userId) || res.locals.authUser.email !== profileData.email) return res.status(403).json({message:"Forbidden"});
      const profile = await storage.createUserProfile(profileData);
      res.json(profile);
    } catch (error) {
      console.error("Profile creation failed");
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid profile data", errors: error.errors });
      } else {
        res.status(400).json({ message: "Invalid profile data" });
      }
    }
  });

  app.get("/api/user-profiles/username/:username", async (req, res) => {
    try {
      const username = req.params.username;
      const profile = await storage.getUserProfileByUsername(username);
      
      if (!profile || !owns(res.locals.authUser, profile.userId ?? (profile as unknown as { user_id?: string }).user_id)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      res.status(400).json({ message: "Failed to fetch profile" });
    }
  });

  app.get("/api/user-profiles/email/:email", async (req, res) => {
    try {
      const email = req.params.email;
      const profile = await storage.getUserProfileByEmail(email);
      
      if (!profile || !owns(res.locals.authUser, profile.userId ?? (profile as unknown as { user_id?: string }).user_id)) {
        return res.status(404).json({ message: "Profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      res.status(400).json({ message: "Failed to fetch profile" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
