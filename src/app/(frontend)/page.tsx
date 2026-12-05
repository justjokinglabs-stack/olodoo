import { HomeScreen } from '@/client/PlayerDeviceFrame'

// Static, with no catalog: the games load on /play (P2.17).
export default function HomePage() {
  return (
    <div className="showcase-canvas">
      <HomeScreen />
    </div>
  )
}
