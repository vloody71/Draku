import AccountCard from '../components/me/AccountCard'
import Badges from '../components/me/Badges'
import DragonCard from '../components/me/DragonCard'
import Looks from '../components/me/Looks'
import ProfileCard from '../components/me/ProfileCard'
import ResetProgress from '../components/me/ResetProgress'
import SaveFile from '../components/me/SaveFile'
import { useAccount } from '../lib/account'

const LEDE = {
  off: 'Saved in this browser only. Nothing is posted anywhere.',
  loading: 'Saved in this browser.',
  guest: 'Saved in this browser. Sign in to keep it on every device.',
  in: 'Saved in this browser and to your account.',
}

export default function Profile() {
  const acc = useAccount()
  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Profile</p>
          <h1>Your card</h1>
          <p className="muted page__lede">{LEDE[acc.state]}</p>
        </div>
      </header>

      <div className="cols">
        <ProfileCard />
        <DragonCard />
      </div>

      <AccountCard />

      <Badges />

      <Looks />

      <SaveFile />

      <ResetProgress />
    </div>
  )
}
