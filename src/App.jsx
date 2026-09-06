import { ChatWidget } from './components/ChatWidget'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { GitHubStats } from './components/GitHubStats'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { ProjectGrid } from './components/ProjectGrid'
import { Ticker } from './components/Ticker'
import { Toolkit } from './components/Toolkit'

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Ticker />
        <ProjectGrid />
        <GitHubStats />
        <Experience />
        <Toolkit />
        <Contact />
      </main>
      <ChatWidget />
    </>
  )
}
