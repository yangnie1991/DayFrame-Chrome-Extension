# DayFrame - 晨夕画布

> Transform your planning into visual reality - evening reflections become morning motivations

DayFrame is a Chrome extension that helps you bridge the gap between evening planning and morning execution through visual wallpaper generation and habit tracking.

## 🌟 Features

### 🌙 Evening Seal (晚安封印)
- **Task Planning**: Add and prioritize tomorrow's tasks
- **Priority System**: Visual priority indicators (high/medium/low)
- **Evening Reflection**: Reflect on today's accomplishments
- **Morning Intention**: Set your mindset for tomorrow

### 🌅 Morning Wake (晨曦唤醒)
- **Interactive Task Management**: Check off tasks as you complete them
- **Live Progress Tracking**: Real-time completion percentage
- **Dynamic Wallpaper Generation**: Auto-updating task wallpapers
- **Download & Set**: One-click wallpaper download for desktop background

### 🎨 Smart Wallpaper Generation
- **Canvas-based Generation**: High-quality 1920x1080 wallpapers
- **Real-time Updates**: Wallpaper regenerates as you complete tasks
- **Customizable Themes**: Multiple color schemes and layouts
- **Progress Visualization**: Visual progress bars and completion stats

## 🚀 Installation

### Development Setup

1. **Clone and Install Dependencies**
```bash
git clone <your-repo-url>
cd DayFrame-Chrome-Extension
npm install
```

2. **Build the Extension**
```bash
npm run build
```

3. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (top right toggle)
   - Click "Load unpacked" and select the `dist` folder

### Production Build
```bash
npm run build
```

## 🎯 How It Works

### The Evening Ritual (晚上封印)
1. **Open New Tab**: DayFrame automatically detects evening time
2. **Plan Tomorrow**: Add tasks with priority levels
3. **Reflect**: Write about today's experiences
4. **Set Intention**: Define tomorrow's mindset
5. **Seal the Plan**: Lock in your commitment for tomorrow

### The Morning Execution (晨曦唤醒)
1. **Open New Tab**: DayFrame shows your sealed plan
2. **See Your Mission**: Visual wallpaper displays your tasks
3. **Start Executing**: Check off tasks as you complete them
4. **Watch Progress**: Wallpaper updates in real-time
5. **Download & Set**: Save the updated wallpaper as desktop background

## 🏗️ Technical Architecture

### Tech Stack
- **React 18**: Modern UI with hooks
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Vite**: Fast build tool
- **CRXJS**: Chrome extension build plugin

### Key Components
```
src/
├── components/
│   ├── EveningSeal.tsx    # Evening planning interface
│   └── MorningWake.tsx    # Morning execution interface
├── hooks/
│   ├── useStorage.ts      # Chrome Storage API integration
│   └── useCanvas.ts       # Wallpaper generation logic
├── types/
│   └── index.ts           # TypeScript definitions
└── utils/
    └── index.ts           # Helper functions
```

### Data Storage
- **Chrome Storage API**: Local storage for persistence
- **Plan Structure**: Daily plans with tasks, reflections, and intentions
- **App State**: Progress tracking and completion metrics

## 🎨 Wallpaper Generation

The extension uses HTML5 Canvas API to generate custom wallpapers:

- **Dynamic Content**: Tasks, progress, and motivational quotes
- **Responsive Design**: Optimized for 1920x1080 desktop displays
- **Real-time Updates**: Regenerates when tasks are completed
- **High Quality**: PNG format for crisp wallpaper display

## 📱 User Experience Flow

### Time-Based Interface
- **Evening (18:00-23:59)**: Shows planning interface
- **Morning (06:00-11:59)**: Shows execution interface  
- **Afternoon (12:00-17:59)**: Shows current progress

### Smart State Management
- **Plan Persistence**: Plans survive browser restarts
- **Progress Tracking**: Real-time task completion updates
- **Time Detection**: Automatic interface switching

## 🔧 Development

### Available Scripts
```bash
npm run dev          # Development server
npm run build        # Production build
npm run preview      # Preview built extension
npm run build:watch  # Watch mode for development
```

### Extension Structure
```
dist/
├── manifest.json       # Chrome extension manifest
├── app.html           # DayFrame application page
├── popup.html         # Extension popup
└── assets/            # Bundled JS/CSS assets
```

## 🎯 Core Philosophy

**Temporal Self-Continuity**: Bridge the gap between your evening planning self and morning executing self through visual commitment and progress tracking.

**Ritual-Based Productivity**: Transform task management into meaningful evening and morning rituals that create psychological momentum.

**Visual Motivation**: Convert abstract task lists into compelling visual representations that motivate action.

## 📊 Success Metrics

### Validation Targets (30 Days)
- **User Retention**: >30% 7-day retention rate
- **Engagement**: >1000 total installs
- **Effectiveness**: >70% of users complete at least 50% of planned tasks

### Usage Analytics
- Task completion rates
- Evening planning frequency  
- Wallpaper download frequency
- Session duration patterns

## 🗺️ Roadmap

### Phase 1: MVP (Current)
- ✅ Evening planning interface
- ✅ Morning execution interface
- ✅ Wallpaper generation
- ✅ Chrome Storage persistence

### Phase 2: Enhanced Features
- [ ] Multiple theme options
- [ ] Task categorization
- [ ] Weekly/monthly progress views
- [ ] Export/import functionality

### Phase 3: Cross-Platform
- [ ] Mobile companion app
- [ ] Desktop wallpaper automation
- [ ] Cross-device synchronization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Inspired by the psychology of temporal self-continuity
- Built with modern web technologies and Chrome Extension APIs
- Designed for productivity enthusiasts who struggle with planning-execution gaps

---

**Start your journey from evening intention to morning action. Download DayFrame today! 🌙➡️🌅**