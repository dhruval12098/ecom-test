import { readOr, send } from "./client";

export const getHeroSlides = () => readOr([], "/api/hero-slides");
export const getTrends = () => readOr([], "/api/trends");
export const getAboutStory = () => readOr(null, "/api/about-story");
export const getFounders = () => readOr([], "/api/founders");
export const getLeadership = () => readOr([], "/api/leadership");
export const getHomepageSection = (key: string) => readOr([], `/api/homepage-sections?section=${encodeURIComponent(key)}`);
export const getHomepageSectionDefs = () => readOr([], "/api/homepage-section-defs?include_inactive=0");
export const getContactInfo = () => readOr(null, "/api/contact/info");
export const getFaqs = () => readOr([], "/api/faqs?published=true");
export const getDoc = (slug: string) => readOr(null, `/api/docs/${encodeURIComponent(slug)}`);
export const getSettings = () => readOr(null, "/api/settings", 30);

const NO_REVIEWS = { reviews: [], summary: { count: 0, avg_rating: 0, by_stars: {} } };
export const getPublicReviews = ({ limit = 20, offset = 0 } = {}) =>
  readOr(NO_REVIEWS, `/api/product-reviews/public?limit=${limit}&offset=${offset}`);
export const getProductReviews = (productId: number | string, { limit = 50, offset = 0 } = {}) =>
  readOr(NO_REVIEWS, `/api/product-reviews?productId=${encodeURIComponent(productId)}&published=true&limit=${limit}&offset=${offset}`);

export const submitContactMessage = async (message: object) => (await send("POST", "/api/contact/messages", message)).data;
/** Joins the newsletter. A personal welcome code comes by email when the offer runs. */
export const joinNewsletter = (email: string) => send("POST", "/api/newsletter", { email }, {});
export const leaveNewsletter = (token: string) => send("POST", "/api/newsletter/leave", { token }, {});
export const createSupportTicket = async (ticket: object) => (await send("POST", "/api/support/tickets", ticket)).data;
