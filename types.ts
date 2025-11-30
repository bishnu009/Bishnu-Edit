

export enum AppMode {
  UPLOAD = 'UPLOAD',
  EDITOR = 'EDITOR',
  RESULT = 'RESULT'
}

export enum ToolType {
  NONE = 'NONE',
  AI_REMOVE_BG = 'AI_REMOVE_BG',
  AI_GENERATE_BG = 'AI_GENERATE_BG',
  AI_FILTER = 'AI_FILTER',
  SHAPE_CROP = 'SHAPE_CROP',
  PASSPORT_PHOTO = 'PASSPORT_PHOTO',
  ID_PHOTO = 'ID_PHOTO',
  AI_HAIRSTYLE = 'AI_HAIRSTYLE',
  AI_VIDEO_GEN = 'AI_VIDEO_GEN'
}

export interface GeneratedImage {
  url: string;
  blob: Blob;
}

export interface ProcessingState {
  isProcessing: boolean;
  message: string;
}

export const PRESET_BACKGROUNDS = [
  { id: 'office', label: 'Office', icon: '🏢', color: 'from-slate-700 to-slate-900', prompt: 'in a modern professional office setting with soft lighting, bokeh effect' },
  { id: 'beach', label: 'Beach', icon: '🏖️', color: 'from-blue-400 to-teal-400', prompt: 'on a beautiful sandy beach during golden hour sunset with calm ocean in background' },
  { id: 'city', label: 'Neon City', icon: '🌃', color: 'from-purple-600 to-blue-600', prompt: 'in a futuristic neon cyberpunk city street at night, wet pavement reflections' },
  { id: 'studio', label: 'Studio', icon: '📸', color: 'from-zinc-100 to-zinc-300', prompt: 'isolated on a clean, pure white high-key studio background with professional lighting' },
  { id: 'nature', label: 'Forest', icon: '🌲', color: 'from-green-600 to-emerald-800', prompt: 'in a magical lush green forest with sunlight filtering through ancient trees' },
  { id: 'cafe', label: 'Cozy Cafe', icon: '☕', color: 'from-orange-700 to-amber-900', prompt: 'inside a cozy warm coffee shop with blurred background' },
];

export const FILTER_STYLES = [
  { id: 'anime', label: 'Anime', color: 'bg-pink-500', prompt: 'Transform this image into a high quality anime style illustration, vibrant colors, studio ghibli style' },
  { id: 'clay', label: '3D Clay', color: 'bg-orange-500', prompt: 'Transform this image into a cute 3D claymation style, plasticine texture, soft lighting' },
  { id: 'oil', label: 'Oil Paint', color: 'bg-yellow-600', prompt: 'Transform this image into a classic oil painting, visible brush strokes, artistic' },
  { id: 'cyber', label: 'Cyborg', color: 'bg-cyan-500', prompt: 'Transform this image into a futuristic sci-fi style, metallic textures, glowing neon details' },
  { id: 'pixel', label: 'Pixel Art', color: 'bg-indigo-500', prompt: 'Transform this image into 8-bit pixel art style' },
  { id: 'sketch', label: 'Sketch', color: 'bg-zinc-500', prompt: 'Transform this image into a detailed charcoal pencil sketch on paper' },
  { id: 'cartoon', label: 'Cartoon', color: 'bg-red-500', prompt: 'Transform this image into a modern flat 2D vector cartoon style' },
  { id: 'watercolor', label: 'Watercolor', color: 'bg-blue-400', prompt: 'Transform this image into a soft watercolor painting, artistic splashes' },
];

export const HAIR_STYLES = [
  { id: 'long', label: 'Long & Wavy', color: 'bg-amber-700', prompt: 'change the hair to long wavy style' },
  { id: 'short', label: 'Short Crop', color: 'bg-zinc-700', prompt: 'change the hair to a short cropped style' },
  { id: 'blonde', label: 'Blonde', color: 'bg-yellow-300 text-black', prompt: 'change the hair color to blonde' },
  { id: 'red', label: 'Red Hair', color: 'bg-red-700', prompt: 'change the hair color to vibrant red' },
  { id: 'curly', label: 'Curly', color: 'bg-orange-800', prompt: 'change the hair to voluminous curly style' },
  { id: 'bangs', label: 'Bangs', color: 'bg-stone-600', prompt: 'add bangs to the hairstyle' },
  { id: 'bald', label: 'Bald', color: 'bg-stone-300 text-black', prompt: 'remove the hair, make the person bald' },
  { id: 'punk', label: 'Punk', color: 'bg-fuchsia-600', prompt: 'change hair to a colorful punk mohawk style' },
];

export const PASSPORT_STANDARDS = [
  { id: 'np', label: 'Nepal', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'pt', label: 'Portugal', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'us', label: 'USA (2x2")', ratio: 1, description: '51 x 51 mm' },
  { id: 'uk', label: 'UK / EU', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'in', label: 'India', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'jp', label: 'Japan', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'cn', label: 'China', ratio: 33/48, description: '33 x 48 mm' },
  { id: 'ca', label: 'Canada', ratio: 50/70, description: '50 x 70 mm' },
  { id: 'au', label: 'Australia', ratio: 35/45, description: '35 x 45 mm' },
];

export const ID_PHOTO_SIZES = [
  { id: 'std_3040', label: 'Student ID', ratio: 30/40, description: '30 x 40 mm' },
  { id: 'std_3545', label: 'Standard ID', ratio: 35/45, description: '35 x 45 mm' },
  { id: 'std_2x2', label: 'Square ID', ratio: 1, description: '2 x 2 inch' },
  { id: 'std_4060', label: 'Large ID', ratio: 40/60, description: '40 x 60 mm' },
  { id: 'std_2025', label: 'Small ID', ratio: 20/25, description: '20 x 25 mm' },
  { id: 'std_5050', label: 'Visa/Permit', ratio: 1, description: '50 x 50 mm' },
];

export const ID_PHOTO_COLORS = [
  { id: 'white', label: 'White', hex: '#FFFFFF', prompt: 'solid white' },
  { id: 'blue', label: 'Blue', hex: '#0000FF', prompt: 'solid royal blue' },
  { id: 'lblue', label: 'Light Blue', hex: '#ADD8E6', prompt: 'solid light blue' },
  { id: 'red', label: 'Red', hex: '#FF0000', prompt: 'solid red' },
  { id: 'grey', label: 'Grey', hex: '#808080', prompt: 'solid grey' },
  { id: 'lgrey', label: 'Light Grey', hex: '#D3D3D3', prompt: 'solid light grey' },
  { id: 'green', label: 'Green', hex: '#008000', prompt: 'solid green' },
  { id: 'pink', label: 'Pink', hex: '#FFC0CB', prompt: 'solid pink' },
  { id: 'yellow', label: 'Yellow', hex: '#FFFF00', prompt: 'solid yellow' },
  { id: 'black', label: 'Black', hex: '#000000', prompt: 'solid black' },
];

export const OUTFIT_STYLES = [
  { id: 'suit_black', label: 'Black Suit', prompt: 'wearing a professional black business suit and white shirt' },
  { id: 'suit_blue', label: 'Blue Suit', prompt: 'wearing a professional dark blue business suit' },
  { id: 'shirt_white', label: 'White Shirt', prompt: 'wearing a crisp white formal shirt' },
  { id: 'formal_female', label: 'Formal Blazer', prompt: 'wearing a professional formal blazer for women' },
  { id: 'turtleneck', label: 'Turtleneck', prompt: 'wearing a smart black turtleneck' },
  { id: 'casual', label: 'Smart Casual', prompt: 'wearing smart casual business attire' },
];

export const CORRECTION_OPTIONS = [
  { id: 'enhance', label: 'AI Enhance', prompt: 'Enhance clarity, fix lighting balance, and sharpen details for a professional ID photo look.' },
  { id: 'retouch', label: 'Skin Retouch', prompt: 'Retouch skin texture, remove blemishes, and smooth skin tone while keeping natural look.' },
  { id: 'lighting', label: 'Fix Lighting', prompt: 'Correct shadow and lighting, ensure even facial illumination for ID photo.' },
];