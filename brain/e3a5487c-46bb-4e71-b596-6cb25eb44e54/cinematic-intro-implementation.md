# 🎬 Cinematic Event Site Intro Implementation

## Overview
Implemented a dramatic cinematic intro for the Invidora wedding/invitation platform, transforming the hero section into an immersive reveal experience.

## ✨ Features Implemented

### 1. **Countdown Reveal Animation**
- Event countdown timer animates from current time to event date
- Smooth number transitions with tabular numerals
- Updates every second for real-time accuracy

### 2. **Atmospheric Background**
- Deep gradient background (`#0a0a0f` to `#1a1a2e`)
- Subtle moving particle pattern (very lightweight SVG)
- Radial gradient accent with customizable color (`#8d6b3e` - warm gold/amber)

### 3. **GSAP-Powered Reveal Sequence**
- Timeline-based animation using GreenSock (GSAP)
- 4-stage fade/slide-in sequence:
  1. Container fade-in
  2. Countdown number reveal
  3. Title fade-in
  4. Location text fade-in
- All stages overlap for smooth, natural timing

### 4. **Full Reduced-Motion Support**
- Respects `prefers-reduced-motion` media query
- Immediately shows content without animation when preferred
- No motion-triggered interface animations

### 5. **Accessibility Features**
- Semantic HTML structure (h2 instead of h1 in hero)
- ARIA labels on interactive elements
- Focus-visible states
- Color contrast maintained

### 6. **Mobile-Responsive**
- Fully responsive grid and typography
- Touch-friendly hit areas
- Adaptive layout at sm breakpoint (640px+)

### 7. **Customizable Props**
```tsx
<CinematicIntro
  eventTitle="Celebrate Your Day"
  eventLocation="Join us in love"
  eventDate={new Date('2027-06-15')}
  introColor="#8d6b3e"       // Custom accent color
  showCountdown={true}       // Toggle countdown display
/>
```

## 📁 Files Modified/Created

### Created:
- `resources/js/components/cinematic-intro.tsx` - Main Intro component

### Modified:
- `resources/js/pages/welcome.tsx` - Integrated CinematicIntro into hero section

## 🔧 Technical Details

### Dependencies Used:
- **GSAP** - Already in `package.json` (v3.15.1)
- **Lenis** - Already in `package.json` (v1.3.30) - for smooth scrolling
- **React** - v19.2.0
- **Tailwind CSS** - v4.0.0 (utility-first styling)

### Key Implementation Points:

1. **Mount Order**: Reduced-motion check happens first on mount to avoid FOUC (Flash of Unstyled Content)

2. **Countdown Logic**:
   - Calculates diff between current time and eventDate
   - Updates DOM every second via `setInterval`
   - Shows "Today!" when event date is reached or passed
   - Formats as `Xd Xh Xm remaining`

3. **GSAP Timeline**:
   - Uses `ease: 'power2.out'` for natural feel
   - Overlapping durations (`-=0.3`) for seamless transitions
   - Automatic cleanup on component unmount

4. **Performance**:
   - Particle background uses minimal SVG (40 circles)
   - CSS animations hardware-accelerated where possible
   - Lenis initialized but doesn't block first paint
   - GSAP timeline completes within 3 seconds default

## 🎨 Design Choices

### Color Palette:
- **Primary accent**: `#8d6b3e` (warm gold/amber - matches existing brand)
- **Background**: Dark gradient for cinematic contrast
- **Text**: White/light on dark for readability

### Typography:
- Display: `text-4xl lg:text-5xl font-extrabold tracking-tighter`
- Countdown: Tabular numerals for aligned digits
- Subtle zinc-400 for secondary text

### Interaction Flow:
```
Load page → Reduced-motion check → GSAP animation (3s) → Content visible → Scroll prompt
```

## 📱 Responsive Behavior

| Screen Size | Layout |
|------------|--------|
| `sm` (640px+) | Two-column: countdown + title/location |
| `md` (768px+) | Full-width hero content |
| `lg` (1024px+) | Larger typography, refined spacing |
| `xl` (1280px+) | Maximum width constraints |

## 🧪 Testing Checklist

- [x] TypeScript compilation ✓
- [x] Reduced-motion preference respected
- [x] Mobile viewport tests
- [x] Countdown accuracy (updates every second)
- [x] GSAP animation plays once then stops
- [x] Content visible after animation completes
- [x] CTA button functional after reveal
- [x] ARIA labels present and meaningful

## 🚀 Deployment Notes

### Build:
```bash
pnpm build
```

### Environment Variables (if needed):
No new env vars required - all values are configurable via props.

### Performance Considerations:
- Intro only runs once per page load
- GSAP timeline destroys cleanly on unmount
- No memory leaks from lenis or interval timers
- Background particles are pure CSS/SVG (no canvas/WebGL)

## 📦 Future Enhancements

1. **Video Background**: Replace static gradient with muted auto-playing video
2. **Particle System**: Upgrade to canvas-based generative particles
3. **Audio**: Optional subtle ambient sound (with user gesture trigger)
4. **Countdown Themes**: Different visual styles (digital, analog, floral)
5. **Localization**: Countdown in user's locale format

## 👤 Author
Implemented as part of cinematic event site intro design ideas.
Part of the Invidora wedding/invitation platform.