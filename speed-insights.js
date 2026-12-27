// Initialize Vercel Speed Insights
import { injectSpeedInsights } from './node_modules/@vercel/speed-insights/dist/index.mjs';

// Inject Speed Insights with default configuration
injectSpeedInsights({
  debug: false // Set to true for development debugging
});
