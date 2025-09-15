# DayFrame Development Guide

## Quick Start

1. **Install Dependencies**
```bash
npm install
```

2. **Start Development**
```bash
npm run dev           # Start Vite dev server
npm run build:watch   # Build and watch for changes
```

3. **Load Extension in Chrome**
   - Build the project: `npm run build`
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" → select `dist` folder

## Development Workflow

### Making Changes
1. Edit source files in `src/`
2. Run `npm run build:watch` for automatic rebuilding
3. Reload extension in Chrome (click refresh icon)
4. Test new functionality

### Component Development
- **EveningSeal**: Evening planning interface in `src/components/EveningSeal.tsx`
- **MorningWake**: Morning execution interface in `src/components/MorningWake.tsx`
- **App**: Main router in `src/App.tsx`

### Testing Storage
Use Chrome DevTools to inspect stored data:
```javascript
// In extension context (new tab page)
chrome.storage.local.get(null, console.log);

// Clear all data
chrome.storage.local.clear();
```

### Debugging
- Use React DevTools extension
- Check Chrome extension console: `chrome://extensions/` → Details → Errors
- Use `console.log()` in component code

## File Structure

```
src/
├── components/           # React components
│   ├── EveningSeal.tsx  # Evening planning UI
│   └── MorningWake.tsx  # Morning execution UI
├── hooks/               # Custom React hooks
│   ├── useStorage.ts    # Chrome Storage integration
│   └── useCanvas.ts     # Wallpaper generation
├── types/               # TypeScript definitions
│   └── index.ts         # App-wide types
├── utils/               # Helper functions
│   └── index.ts         # Utilities
├── App.tsx             # Main app component
├── main.tsx           # React entry point
└── index.css          # Global styles
```

## Chrome Extension Specifics

### Manifest v3
- Uses Manifest V3 format
- Service workers instead of background pages
- Storage permissions for local data

### Storage API
```typescript
// Save data
await chrome.storage.local.set({ key: value });

// Load data  
const result = await chrome.storage.local.get(['key']);
```

### New Tab Override
Extension replaces Chrome's new tab page with React app.

## Common Issues

### Extension Won't Load
- Check manifest.json syntax
- Ensure dist/ folder exists and has built files
- Look for errors in chrome://extensions/

### Storage Not Persisting
- Verify storage permissions in manifest.json
- Check for async/await issues in storage hooks

### UI Not Updating
- Clear browser cache
- Refresh extension in chrome://extensions/
- Check React component state management

## Build Process

### Development Build
```bash
npm run build:watch
```
- Watches for file changes
- Rebuilds automatically
- Includes source maps

### Production Build
```bash
npm run build
```
- Optimized bundle
- Minified assets
- Ready for Chrome Web Store

## Extension Testing

### Manual Testing
1. Test evening interface (after 6 PM or manually set time)
2. Create a plan with multiple tasks
3. Test morning interface (before noon or manually set time)
4. Complete tasks and verify wallpaper updates
5. Download wallpaper and check quality

### Time-based Testing
Modify `getTimeOfDay()` in `src/utils/index.ts` to test different interfaces:
```typescript
// Force evening interface
export const getTimeOfDay = () => 'evening';

// Force morning interface  
export const getTimeOfDay = () => 'morning';
```

## Performance Tips

- Canvas wallpaper generation is CPU-intensive
- Consider debouncing rapid task completions
- Monitor memory usage with DevTools
- Optimize large task lists (100+ items)

## Chrome Web Store Preparation

1. Create production build: `npm run build`
2. Zip the `dist/` folder
3. Upload to Chrome Web Store Developer Dashboard
4. Fill out store listing with screenshots and descriptions

## Troubleshooting

### Build Errors
- Check TypeScript errors: `npx tsc --noEmit`
- Verify all imports and exports
- Ensure Tailwind classes are valid

### Extension Crashes
- Check background console: chrome://extensions/
- Look for unhandled promise rejections
- Verify Chrome API usage patterns

### Storage Issues
```javascript
// Debug storage in extension console
chrome.storage.local.get(null).then(console.log);
chrome.storage.local.clear();
```

## Contributing

1. Create feature branch from `main`
2. Make changes and test thoroughly
3. Ensure TypeScript compilation passes
4. Test extension loading and core functionality
5. Submit PR with description and testing notes