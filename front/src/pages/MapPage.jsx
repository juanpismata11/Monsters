import Sidebar from "../components/Sidebar"
import MapView from "../components/MapView"

export default function MapPage({ onLogout }) {
  return (
    <div className="map-page">
      <Sidebar onLogout={onLogout} />
      <div className="map-area">
        <MapView />
      </div>
    </div>
  )
}
