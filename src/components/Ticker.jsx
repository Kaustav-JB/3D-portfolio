import { profile } from '../content/profile'

export function Ticker() {
  const text = profile.tickerItems.join(' ✦ ') + ' ✦'
  return (
    <div className="ticker">
      <p>
        {text} &nbsp; {text} &nbsp;
      </p>
    </div>
  )
}
