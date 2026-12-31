import { CONFIG } from './config.js';

export const AGENCY = {
  name: CONFIG.agencyName,
  tagline: CONFIG.tagline,
  email: CONFIG.email,
  phoneDisplay: CONFIG.phoneDisplay,
  whatsappNumber: CONFIG.whatsappNumber,
  location: CONFIG.location,
  privacyUrl: CONFIG.privacyUrl,
  instagramUrl: CONFIG.instagramUrl,
  facebookUrl: CONFIG.facebookUrl
};

export const TYPEWRITER_ROLES = [
  'Web Development • From ₹149',
  'Video Editing • From ₹99',
  'YouTube Thumbnails • From ₹49',
  'Brand Logo & Identity • From ₹299'
];

export const PRICING_PACKAGES = [
  {
    id: 'VID-01',
    category: 'Video Editing',
    name: 'Trial / Single Short Pack',
    priceInr: '₹99',
    quantity: '1 Video',
    scope: 'Up to 2 minutes',
    details: 'Basic cuts, transitions, background music, text overlay. Ideal for quick reels, shorts, or trial clients.',
    delivery: '24 Hours'
  },
  {
    id: 'VID-02',
    category: 'Video Editing',
    name: 'Starter 3-Video Pack',
    priceInr: '₹200',
    quantity: '3 Videos',
    scope: 'Up to 2 mins / video',
    details: 'Smooth cuts, beat sync, basic color correction, text animations, background audio & SFX, 1080p HD export.',
    delivery: '2 - 3 Days',
    popular: true
  },
  {
    id: 'VID-03',
    category: 'Video Editing',
    name: 'Creator Long-Form Pack',
    priceInr: '₹500',
    quantity: '3 Videos',
    scope: 'Up to 30 mins / video',
    details: 'Full YouTube/vlog/explainer editing, cuts, zooms, B-roll integration, audio cleanup, music, lower thirds, 1080p.',
    delivery: '3 - 5 Days'
  },
  {
    id: 'VID-04',
    category: 'Video Editing',
    name: 'Gaming Montage / VFX Pack',
    priceInr: '₹350',
    quantity: '1 Video',
    scope: 'Up to 3 minutes',
    details: 'Velocity & time-remapping, beat-synced shakes, glow/blur VFX, color grading, custom sound effects for highlights.',
    delivery: '2 - 3 Days'
  },
  {
    id: 'VID-05',
    category: 'Video Editing',
    name: 'Cinema & Film Editing Pack',
    priceInr: '₹1,000',
    quantity: '1 Project',
    scope: 'Up to 4 hours',
    details: 'Full-length movie, doc, or event assembly, multi-scene storytelling, color grading, sound design & mixing, titles/credits.',
    delivery: '7 - 10 Days'
  },
  {
    id: 'WEB-01',
    category: 'Web Development',
    name: 'Single-Page Portfolio Pack',
    priceInr: '₹149',
    quantity: '1 Page',
    scope: 'Frontend + Hosting',
    details: 'High-converting personal portfolio or product landing page with smooth scroll, social links, and free hosting.',
    delivery: '24 - 48 Hours'
  },
  {
    id: 'WEB-02',
    category: 'Web Development',
    name: 'Basic Web Pack',
    priceInr: '₹199',
    quantity: 'Up to 5 Pages',
    scope: 'Frontend + Hosting',
    details: 'Responsive HTML/CSS/JS design, mobile-friendly layout, contact links, free deployment/hosting (Vercel/Netlify).',
    delivery: '2 - 3 Days'
  },
  {
    id: 'WEB-03',
    category: 'Web Development',
    name: 'Pro / VIP Web Pack',
    priceInr: '₹499',
    quantity: 'Up to 15 Pages',
    scope: 'VIP Frontend + Backend',
    details: 'Modern UI, user login/auth, database integration, working contact forms, bonus 1-page portfolio, free hosting.',
    delivery: '4 - 6 Days',
    popular: true
  },
  {
    id: 'WEB-04',
    category: 'Web Development',
    name: 'Ultimate Business Web Pack',
    priceInr: '₹2,999',
    quantity: 'Up to 30 Pages',
    scope: 'Fullstack + Domain + Host',
    details: 'Premium custom UI/UX, full backend & DB, admin dashboard, dedicated portfolio, custom domain & SSL setup.',
    delivery: '7 - 14 Days'
  },
  {
    id: 'DSN-01',
    category: 'Graphic & Thumbnail',
    name: 'Single YouTube Thumbnail',
    priceInr: '₹49',
    quantity: '1 Thumbnail',
    scope: 'HD Custom Thumbnail',
    details: 'High-CTR layout, subject cutout, glow/lighting effects, bold typography, 1280x720 / 1920x1080 resolution.',
    delivery: '12 - 24 Hours'
  },
  {
    id: 'DSN-02',
    category: 'Graphic & Thumbnail',
    name: 'Creator 5-Thumbnail Combo',
    priceInr: '₹199',
    quantity: '5 Thumbnails',
    scope: '5 Custom Thumbnails',
    details: 'Consistent channel branding, custom color grading, click-worthy text & graphics, 2 revisions per thumbnail.',
    delivery: '2 - 3 Days',
    popular: true
  },
  {
    id: 'DSN-03',
    category: 'Graphic & Thumbnail',
    name: 'Brand Logo & Identity Pack',
    priceInr: '₹299',
    quantity: '1 Logo + Social Kit',
    scope: 'Vector Logo + Banner',
    details: 'Custom vector logo design (transparent PNG + high-res JPG), matching YouTube/Instagram profile & banner graphics.',
    delivery: '2 - 4 Days'
  }
];

export const PORTFOLIO_ITEMS = [
  {
    id: 'vid_reels_1',
    title: 'Kinetic Fast-Paced Tech Reel',
    category: 'Video Editing',
    subFilter: 'Reels & Shorts',
    metric: 'From ₹99 • VID-01',
    description: 'Punchy 3-second visual hook, kinetic typography, SFX risers, and beat-synced cuts crafted for reels & shorts.',
    youtubeId: null,
    instagramUrl: ' https://www.instagram.com/reel/DcFj3lLxIRo9m0opHc2Zw0ETh0kv_BJt6AbYKI0/?bqrl=N2VwcTI0cnU4c2Vw ', // Paste Instagram Reel URL here (e.g. https://www.instagram.com/reel/CODE/)
    deliverables: ['1080p Vertical Export', 'Beat Sync & SFX', 'Text Animations'],
    turnaround: '24 Hours'
  },
  {
    id: 'vid_yt_1',
    title: 'Documentary Story YouTube Edit',
    category: 'Video Editing',
    subFilter: 'YouTube Long-form',
    metric: '₹500 • VID-03',
    description: 'Full YouTube/vlog/explainer editing with cuts, zooms, B-roll integration, audio cleanup, music, and lower thirds.',
    youtubeId: null,
    instagramUrl: ' https://www.instagram.com/reel/DfeJJ29tK6Be5CNhVK1jBRyqmWrn6tCPG4a3Gs0/?hvrq=end5cjBnYzR5OWN5 ', // Paste Instagram Reel URL here (e.g. https://www.instagram.com/reel/CODE/)
    deliverables: ['Up to 30 mins / video', 'B-Roll & Audio', 'Lower Thirds 1080p'],
    turnaround: '3 - 5 Days'
  },
  {
    id: 'vid_motion_1',
    title: 'Gaming Montage & VFX / Cinema',
    category: 'Video Editing',
    subFilter: 'Motion Graphics',
    metric: '₹350 VFX • ₹1,000 Film',
    description: 'Velocity time-remapping, beat-synced shakes, glow/blur VFX (VID-04), or full 4-hour cinema assembly (VID-05).',
    youtubeId: null,
    instagramUrl: ' https://www.instagram.com/share/JbxihNQXa ', // Paste Instagram Reel URL here (e.g. https://www.instagram.com/reel/CODE/)
    deliverables: ['Velocity & Glow VFX', 'Color Grading', 'Sound Mixing'],
    turnaround: '2 - 10 Days'
  },
  {
    id: 'thumb_tech_1',
    title: 'AI & SaaS High-CTR Thumbnail',
    category: 'Thumbnail Design',
    subFilter: 'Tech & AI',
    metric: '₹49 • DSN-01',
    description: 'High-CTR layout, subject cutout, lighting depth, and bold typography at 1280x720 / 1920x1080.',
    youtubeId: null,
    instagramUrl: null,
    imageUrl: null,
    deliverables: ['HD Export', 'Subject Cutout', 'Mobile Check'],
    turnaround: '12 - 24 Hours'
  },
  {
    id: 'thumb_gaming_1',
    title: 'Creator 5-Thumbnail Combo',
    category: 'Thumbnail Design',
    subFilter: 'Gaming',
    metric: '₹199 • DSN-02',
    description: 'Consistent channel branding across 5 custom thumbnails with custom color grading and 2 revisions each.',
    youtubeId: null,
    instagramUrl: null,
    imageUrl: null,
    deliverables: ['5 Thumbnails', '2 Revisions Each', 'Channel Branding'],
    turnaround: '2 - 3 Days'
  },
  {
    id: 'gfx_logo_1',
    title: 'Brand Logo & Identity Pack',
    category: 'Graphic Design',
    subFilter: 'Logos',
    metric: '₹299 • DSN-03',
    description: 'Custom vector logo (transparent PNG + high-res JPG) paired with YouTube & Instagram profile/banner graphics.',
    youtubeId: null,
    instagramUrl: null,
    imageUrl: ' /assets/satyex-logo.jpg ',
    deliverables: ['PNG + Hi-Res JPG', 'YT & IG Banner', 'Vector Identity'],
    turnaround: '2 - 4 Days'
  },
  {
    id: 'web_client_1',
    title: 'Sandipani Nateran',
    category: 'web development',
    subFilter: 'Business Website', // ya 'Portfolio' / 'Fullstack'
    metric: '₹499 • WEB-03', // jo package match kare
    description: 'Responsive website built with modern UI, fast load speed, and live deployment.',
    youtubeId: null,
    instagramUrl: null,
    imageUrl: '/assets/client-web-1.jpg',
    liveUrl: 'https://sandipani-nateran.vercel.app', // apni live website ka URL
    deliverables: ['Responsive UI', 'Custom Sections', 'Vercel Hosting'],
    turnaround: '2 - 4 Days'
  }
];

export const LOGO_PRESETS = [
  'Minimal monochrome architectural geometric crest on matte obsidian background with soft cloud-silver rim lighting',
  'Sleek metallic silver orbital monogram floating in mist grey studio shadow',
  'Bold minimal black & frosted-cloud emblem for a modern digital agency',
  'Clean futuristic wave symbol with brushed chrome texture on dark charcoal'
];

export const REEL_VIBES = [
  'High-Energy Fast Hook',
  'Storytelling & Curiosity',
  'Bold Contrarian Take',
  'Tutorial / Step-by-Step'
];

export const CHAT_QUICK_REPLIES = [
  'Web Development Pricing',
  'Video Editing Packages',
  'Thumbnail Rates (₹49)',
  'Brand Logo Pack (₹299)'
];

export function localSatyexBotFallback(input) {
  const q = String(input || '').toLowerCase();
  if (q.includes('fullstack') || q.includes('web-04') || q.includes('ultimate') || q.includes('2999') || q.includes('2,999')) {
    return {
      reply: 'WEB-04 Ultimate Business Web Pack (₹2,999) covers up to 30 pages with full backend, database, admin dashboard, custom domain & SSL setup. Typical delivery time is 7–14 days.'
    };
  }
  if (q.includes('delivery') || q.includes('time') || q.includes('long') || q.includes('days') || q.includes('hours') || q.includes('turnaround')) {
    return {
      reply: 'Typical delivery times: Thumbnails 12–24h (5-Combo 2–3d), Trial Short 24h, Video 3-Pack / Gaming VFX 2–3d, Long-Form 3–5d, Film 7–10d, Portfolio Web 24–48h, 5-Page Web 2–3d, VIP Web 4–6d, and Fullstack Web 7–14d.'
    };
  }
  if (q.includes('web') || q.includes('site') || q.includes('portfolio')) {
    return {
      reply: 'Web Development starts at ₹149 (WEB-01 Portfolio, 24–48h), ₹199 (WEB-02 up to 5 pages, 2–3d), ₹499 (WEB-03 VIP w/ login & DB, 4–6d), and ₹2,999 (WEB-04 Fullstack w/ admin & domain/SSL, 7–14d).'
    };
  }
  if (q.includes('reel') || q.includes('video') || q.includes('edit') || q.includes('montage')) {
    return {
      reply: 'Video Editing starts at ₹99 (VID-01 Trial Short, 24h), ₹200 (VID-02 Starter 3-Video Pack, 2–3d), ₹350 (VID-04 Gaming VFX, 2–3d), ₹500 (VID-03 3 Long-Form, 3–5d), and ₹1,000 (VID-05 Film up to 4h, 7–10d).'
    };
  }
  if (q.includes('thumb') || q.includes('ctr') || q.includes('49')) {
    return {
      reply: 'YouTube Thumbnails start at ₹49 (DSN-01 Single HD, 12–24h) or ₹199 for the DSN-02 5-Thumbnail Combo (2 revisions each, 2–3d).'
    };
  }
  if (q.includes('logo') || q.includes('brand') || q.includes('299')) {
    return {
      reply: 'Try our free AI Logo Studio right on this site, or book DSN-03 Brand Logo & Identity Pack for ₹299 (logo + YT/IG banners in 2–4 days).'
    };
  }
  if (q.includes('contact') || q.includes('whatsapp') || q.includes('phone') || q.includes('call') || q.includes('email')) {
    return {
      reply: 'Reach SatyexStudio directly on WhatsApp/call at +91 9424482069 or email satyexstudio@gmail.com (Nateran, Vidisha, MP).'
    };
  }
  return {
    reply: 'SatyexStudio has 12 packages starting at ₹49 (Thumbnails ₹49+, Video Editing ₹99+, Web Dev ₹149+). Sign in to place an order or chat on WhatsApp (+91 9424482069)!'
  };
}
