// Share the production parser so local and Vercel behavior cannot diverge.
export { fetchDailyLiturgy, parseLiturgyHtml, isValidLiturgyDate } from '../../api/liturgyHandler.js';
