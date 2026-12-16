import Badges from '../components/me/Badges'
import DragonCard from '../components/me/DragonCard'
import ProfileCard from '../components/me/ProfileCard'
import ResetProgress from '../components/me/ResetProgress'
import SaveFile from '../components/me/SaveFile'

export default function Profile() {
  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Profile</p>
          <h1>Your card</h1>
          <p className="muted page__lede">Saved in this browser only. Nothing is posted anywhere.</p>
        </div>
      </header>

      <div className="cols">
        <ProfileCard />
        <DragonCard />
      </div>

      <Badges />

      <SaveFile />

      <ResetProgress />
    </div>
  )
}
