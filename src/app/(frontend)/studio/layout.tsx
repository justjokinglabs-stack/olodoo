import './studio.css'

// Studio styles load only under /studio, never on the player pages (P2.18).
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children
}
